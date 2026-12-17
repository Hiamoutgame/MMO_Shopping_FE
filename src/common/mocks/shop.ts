import { fail, find, now, page, uid, type Request, type Row } from './core.ts';
import { products, inventory, wallet, vouchers, transactions, customer, deposits } from './seed.ts';

const cart = new Map<string, number>();
const favorites = new Set([products[1].id]);
export const orders: Row[] = [{
  id: 'order-1', accountId: customer.id, email: customer.email, orderNumber: 'DEMO001',
  status: 'COMPLETED', paymentStatus: 'PAID', paymentMethod: 'WALLET', currency: 'VND',
  subtotal: '49000', discountAmount: '0', totalAmount: '49000', refundedAmount: '0',
  placedAt: now(), paidAt: now(), deliveredAt: now(), voucherId: null,
  items: [{ id: 'item-1', productVariantId: products[0].variants[0].id, productName: products[0].name,
    variantName: '1 tháng', sku: 'DEMO-0-1', unitPrice: '49000', quantity: 1, totalAmount: '49000',
    warrantyExpiresAt: now(2592000000), deliveryPayload: [{ email: 'demo@example.com', password: 'demo-only' }] }],
}];

export function refreshStock() {
  for (const product of products) for (const variant of product.variants) {
    variant.availableQuantity = inventory.filter(i => i.productVariantId === variant.id && i.status === 'AVAILABLE').length;
  }
}

function catalog() {
  return products.filter(p => p.status === 'ACTIVE').map(product => {
    const variants = product.variants.filter(v => v.status === 'ACTIVE');
    return { ...product, variants,
      minPrice: variants.length ? String(Math.min(...variants.map(v => Number(v.price)))) : null,
      totalAvailable: variants.reduce((sum, v) => sum + v.availableQuantity, 0) };
  });
}

function line(id: string, quantity: number) {
  const product = catalog().find(p => p.variants.some(v => v.id === id)) ?? fail('Gói không còn bán.');
  const variant = find(product.variants, id);
  const availableQuantity = variant.availableQuantity;
  return { id, productVariantId: id, quantity, availableQuantity, isAvailable: quantity <= availableQuantity,
    variant: { ...variant, product: { id: product.id, name: product.name, slug: product.slug, imageUrl: product.imageUrls?.[0] ?? null } } };
}

export function adjust(amount: number, purpose: string, orderId: string | null = null, paymentTransactionId: string | null = null) {
  const balanceBefore = wallet.balance;
  if (Number(balanceBefore) + amount < 0 || !Number.isFinite(amount)) fail('Số dư không đủ hoặc số tiền không hợp lệ.');
  wallet.balance = String(Number(balanceBefore) + amount);
  wallet.updatedAt = now();
  const walletTransaction = { id: uid(), walletId: wallet.id, accountId: wallet.accountId,
    amount: String(Math.abs(amount)), type: amount < 0 ? 'DEBIT' : 'CREDIT', purpose, orderId,
    paymentTransactionId, balanceBefore, balanceAfter: wallet.balance, status: 'SUCCEEDED',
    createdAt: now(), description: 'Giao dịch mẫu' };
  transactions.unshift(walletTransaction);
  return { walletTransaction };
}

const bank = { bankCode: 'DEMO', accountNumber: '000000', accountHolder: 'MOCK - KHONG CHUYEN TIEN' };
const qr = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" fill="white"/><text x="80" y="83" text-anchor="middle">DEMO QR</text></svg>');

function checkout({ path, body }: Request) {
  const lines = Array.from(cart, ([id, quantity]) => line(id, quantity));
  if (!lines.length || lines.some(l => !l.isAvailable)) fail('Kiểm tra lại giỏ hàng.');
  const sum = lines.reduce((n, l) => n + Number(l.variant.price) * l.quantity, 0);
  const code = String(body.voucherCode ?? body.code ?? '').toUpperCase();
  const coupon = vouchers.find(v => v.code === code && v.isActive);
  if (code && (!coupon || sum < Number(coupon.minimumOrderAmount))) fail('Mã giảm giá không hợp lệ.');
  const value = Number(coupon?.discountValue ?? 0);
  const discount = Math.min(sum, Number(coupon?.maximumDiscountAmount ?? sum),
    coupon?.discountType === 'PERCENTAGE' ? Math.round(sum * value / 100) : value);
  const totals = { subtotal: String(sum), discountAmount: String(discount), totalAmount: String(sum - discount) };
  if (path === '/vouchers/validate') return { voucher: { code, ...totals } };
  const direct = path === '/checkout/direct';
  const id = uid();
  if (!direct) adjust(discount - sum, 'ORDER_PAYMENT', id);
  const items = lines.map(l => {
    const itemId = uid();
    const stock = inventory.filter(i => i.productVariantId === l.id && i.status === 'AVAILABLE').slice(0, l.quantity);
    stock.forEach(i => Object.assign(i, { status: 'SOLD', soldAt: now(), orderItemId: itemId }));
    return { id: itemId, productVariantId: l.id, productName: l.variant.product.name,
      variantName: l.variant.name, sku: l.variant.sku, unitPrice: l.variant.price, quantity: l.quantity,
      totalAmount: String(Number(l.variant.price) * l.quantity), warrantyExpiresAt: now(2592000000),
      deliveryPayload: stock.map(i => ({ inventoryItemId: i.id, email: 'demo@example.com', password: 'demo-only' })) };
  });
  refreshStock();
  cart.clear();
  if (coupon) coupon.usedCount = Number(coupon.usedCount) + 1;
  const orderNumber = 'DEMO' + (orders.length + 1);
  const order = { id, orderNumber, items, ...totals, currency: 'VND', accountId: customer.id,
    email: body.email ?? customer.email, voucherId: coupon?.id ?? null, refundedAmount: '0',
    placedAt: now(), paymentMethod: direct ? 'SEPAY_DIRECT' : 'WALLET',
    paymentStatus: direct ? 'PENDING' : 'PAID', status: direct ? 'PENDING' : 'COMPLETED' };
  orders.unshift(order);
  return direct ? { orderId: id, orderNumber, totalAmount: totals.totalAmount, currency: 'VND',
    expiresAt: now(900000), paymentCode: orderNumber, qrUrl: qr, pollUrl: '/orders/' + id + '/payment-status',
    bankAccount: { ...bank, transferContent: orderNumber } } : { order };
}

export function shop(req: Request) {
  const { path, method, query, body } = req;
  const [, group, id, action] = path.split('/');
  switch (group) {
    case 'products': {
      const list = catalog();
      if (id) return { product: find(list, id) };
      return page(list.filter(p => (!query.categoryId || p.categories.some(c => c.id === query.categoryId))
        && (!query.minPrice || Number(p.minPrice) >= Number(query.minPrice))
        && (!query.maxPrice || Number(p.minPrice) <= Number(query.maxPrice))
        && (!query.inStock || p.totalAvailable > 0)), query);
    }
    case 'product-views': return { productView: { id: uid() } };
    case 'favorites':
      if (method === 'DELETE') favorites.delete(id);
      if (method === 'POST') favorites.add(id);
      return page(catalog().filter(p => favorites.has(p.id)).map(product => ({ product, productId: product.id, createdAt: now() })), query);
    case 'cart': {
      const key = action ?? String(body.productVariantId);
      if (method === 'DELETE') return { deleted: cart.delete(key) };
      if (method !== 'GET') {
        const qty = Number(body.quantity) + (method === 'POST' ? cart.get(key) ?? 0 : 0);
        if (!Number.isInteger(qty) || qty < 1 || !line(key, qty).isAvailable) fail('Số lượng không hợp lệ.');
        cart.set(key, qty);
      }
      return { cart: { id: 'cart', items: Array.from(cart, ([k, n]) => line(k, n)) } };
    }
    case 'vouchers':
    case 'checkout': return checkout(req);
    case 'orders': {
      if (!id) return page(orders, query);
      const order = find(orders, id);
      if (!action) return { order };
      if (order.paymentStatus === 'PENDING' && Date.now() - Date.parse(String(order.placedAt)) > 5000)
        Object.assign(order, { paymentStatus: 'PAID', status: 'COMPLETED', paidAt: now() });
      return { orderId: id, paymentStatus: order.paymentStatus, orderStatus: order.status, paidAt: order.paidAt };
    }
    case 'wallet': return { wallet };
    case 'wallet-transactions': return page(transactions, query);
    case 'deposits': {
      if (id === 'config') return { enabled: true, minAmount: '10000', maxAmount: '10000000', expiresMinutes: 15, currency: 'VND' };
      if (method === 'POST') {
        const paymentCode = 'DEMO' + uid().slice(0, 6);
        const deposit = { ...deposits[0], id: uid(), paymentCode, merchantReference: paymentCode,
          amount: body.amount, requestedAmount: body.amount, status: 'PENDING', createdAt: now(),
          completedAt: null, expiresAt: now(900000),
          instructions: { ...bank, amount: body.amount, transferContent: paymentCode, qrImageUrl: qr } };
        deposits.unshift(deposit);
        return { deposit };
      }
      if (!id) return page(deposits, query);
      const deposit = find(deposits, id);
      if (deposit.status === 'PENDING' && Date.now() - Date.parse(String(deposit.createdAt)) > 5000) {
        adjust(Number(deposit.amount), 'DEPOSIT', null, id);
        Object.assign(deposit, { status: 'SUCCEEDED', completedAt: now() });
      }
      return { deposit };
    }
  }
}
