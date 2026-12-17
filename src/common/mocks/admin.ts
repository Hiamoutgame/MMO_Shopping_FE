import { fail, find, now, page, resource, stamp, uid, type Request, type Row } from './core.ts';
import { accounts, categories, customer, deposits, endpoints, inventory, products, roles, transactions, vouchers, wallet } from './seed.ts';
import { adjust, orders, refreshStock } from './shop.ts';
import type { InventoryImportPreviewRequest } from '../models/admin';

const presets: Row[] = [{
  id: 'preset-1', name: 'Email và mật khẩu', fileType: 'TXT', sourceName: null,
  config: {
    delimiter: '|', hasHeader: false, columnMappings: [
      { columnIndex: 0, group: 'payload', fieldKey: 'email' }, { columnIndex: 1, group: 'payload', fieldKey: 'password' },
    ]
  }, ...stamp()
}];
const events: Row[] = [{
  id: 'evt-1', provider: 'SEPAY', providerEventId: 'demo', source: 'WEBHOOK',
  status: 'NEEDS_REVIEW', reason: 'Thiếu nội dung chuyển khoản', amount: '50000', transferType: 'in',
  deliveryCount: 1, lastReceivedAt: now(), transactionDate: now(), createdAt: now(), rawPayload: {}
}];

function bulk(data: InventoryImportPreviewRequest, preview: boolean) {
  const { rows, productVariantId, columnMappings } = data;
  const expectedColumnCount = data.expectedColumnCount ?? rows[0]?.length;
  const payloadKeys = columnMappings.filter(c => c.group === 'payload').map(c => String(c.fieldKey));
  const previewRows = rows.map((row, index) => {
    const valid = row.length === expectedColumnCount;
    const cost = columnMappings.find(c => c.group === 'costPrice');
    return {
      rowIndex: index + 1, valid, columnCount: row.length, payloadKeys,
      payloadMasked: Object.fromEntries(payloadKeys.map(key => [key, '***'])),
      publicMetadata: Object.fromEntries(columnMappings.filter(c => c.group === 'publicMetadata')
        .map(c => [String(c.fieldKey), row[c.columnIndex]])),
      costPrice: cost ? row[cost.columnIndex] : data.defaultCostPrice ?? null,
      errors: valid ? [] : ['Sai số cột']
    };
  });
  const errorRows = previewRows.filter(r => !r.valid);
  const canImport = !errorRows.length && rows.length > 0;
  if (preview) return {
    totalRows: rows.length, validCount: rows.length - errorRows.length,
    errorCount: errorRows.length, expectedColumnCount, canImport, previewRows, errorRows
  };
  if (!canImport) fail('Kiểm tra dữ liệu nhập kho.');
  const items = previewRows.map(r => ({
    id: uid(), productVariantId, costPrice: r.costPrice,
    publicMetadata: r.publicMetadata, status: 'AVAILABLE' as const, encryptionKeyVersion: 1,
    reservedUntil: null, soldAt: null, orderItemId: null, metadata: null, ...stamp()
  }));
  inventory.unshift(...items);
  refreshStock();
  return { items, importedCount: items.length, productVariantId };
}

function reports(req: Request) {
  const paid = orders.filter(o => o.paymentStatus === 'PAID');
  const gross = String(paid.reduce((sum, o) => sum + Number(o.totalAmount), 0));
  const snapshot = { total: inventory.length, byStatus: { AVAILABLE: inventory.filter(i => i.status === 'AVAILABLE').length } };
  const metrics = {
    revenue: { gross, refunded: '0', net: gross, currency: 'VND' },
    users: { total: accounts.length, new: 1 }, orders: { total: orders.length, paid: paid.length, byStatus: { COMPLETED: paid.length } },
    productViews: { total: 120, authenticated: 80, anonymous: 40 }, supportCodeRequests: { total: 0, byStatus: {} },
  };
  const current = { ...metrics, inventory: snapshot, orders: { pending: orders.length - paid.length, processing: 0 } };
  const period = { from: now(-2592000000), to: now(), timezone: 'Asia/Ho_Chi_Minh', ...req.query };
  return req.path.includes('dashboard') ? { overview: { last24Hours: metrics, last30Days: metrics, current } }
    : { summaryReport: { ...metrics, inventory: snapshot, period } };
}

export function admin(req: Request) {
  const { path, method, body, query } = req;
  const [, , group, id, action] = path.split('/');
  const create = method === 'POST' && !id;
  const defaults = (values: object) => create ? { ...req, body: { ...values, ...body } } : req;
  switch (group) {
    case 'dashboard':
    case 'reports': return reports(req);
    case 'audit-logs':
    case 'activity-logs': return page([{
      id: 'log-1', actor: accounts[1], accountId: customer.id,
      action: group === 'audit-logs' ? 'PRODUCT_CREATE' : 'LOGIN', entityType: 'product',
      entityId: 'product-0', metadata: {}, userAgent: 'Demo', ipAddress: '127.0.0.1', createdAt: now()
    }], query);
    case 'roles': return { roles };
    case 'accounts': {
      if (action === 'revoke-sessions') return { revokedCount: 1 };
      if (action === 'balance-adjustments') return adjust(Number(body.amount) * (body.direction === 'DEBIT' ? -1 : 1), 'ADJUSTMENT');
      if (body.roleCode || create) body.role = roles.find(r => r.code === body.roleCode) ?? roles[0];
      if ('displayName' in body) body.name = body.displayName;
      delete body.password;
      return resource(accounts, id, defaults({ status: 'ACTIVE', phone: null, lastLoginAt: null }), 'account');
    }
    case 'categories': return resource(categories, id, req, 'category');
    case 'products': {
      if (action === 'variants') {
        const variant = { id: uid(), currency: 'VND', status: 'ACTIVE' as const, availableQuantity: 0, sku: String(body.sku), name: String(body.name), price: String(body.price), warrantyDays: null, fulfillmentType: 'AUTO' as const, ...body };
        find(products, id).variants.push(variant);
        return { variant };
      }
      if (Array.isArray(body.categoryIds)) {
        const ids = body.categoryIds;
        const selected = categories.filter(c => ids.includes(c.id));
        body.categories = selected;
        body.primaryCategory = selected.find(c => c.id === body.primaryCategoryId) ?? selected[0] ?? null;
      }
      return resource(products, id, defaults({
        variants: [], categories: [], imageUrls: [],
        slug: uid(), primaryCategory: null, status: 'ACTIVE', description: null
      }), 'product');
    }
    case 'variants': {
      const product = products.find(p => p.variants.some(v => v.id === id)) ?? fail('Không có sản phẩm.');
      return resource(product.variants, id, req, 'variant');
    }
    case 'inventory': return resource(presets, action, req, 'preset');
    case 'inventory-items': {
      if (id === 'import') return bulk(body as unknown as InventoryImportPreviewRequest, action === 'preview');
      delete body.payload;
      const result = resource(inventory, id, defaults({
        publicMetadata: {}, metadata: null,
        encryptionKeyVersion: 1, status: 'AVAILABLE'
      }), method === 'GET' ? undefined : 'inventoryItem');
      if (method !== 'GET') refreshStock();
      return result;
    }
    case 'orders': {
      if (action === 'refund') {
        const order = find(orders, id);
        if (order.paymentStatus !== 'PAID') fail('Đơn hàng chưa thanh toán hoặc đã hoàn.');
        adjust(Number(order.totalAmount), 'REFUND', id);
        Object.assign(order, { status: 'REFUNDED', paymentStatus: 'REFUNDED', refundedAmount: order.totalAmount });
        return { order };
      }
      return resource(orders, id, req, 'order');
    }
    case 'vouchers': return resource(vouchers, id, defaults({ usedCount: 0, isActive: true, perAccountLimit: 1 }), 'voucher');
    case 'payment-transactions': return resource(deposits, id, req, 'paymentTransaction');
    case 'wallet-ledgers': return page(transactions, query);
    case 'wallet': return adjust(Number(body.amount), 'ADJUSTMENT');
    case 'payment-webhook-events':
      if (action === 'resolve') {
        const event = find(events, id);
        if (body.action === 'CREDIT' && event.status === 'NEEDS_REVIEW') adjust(Number(event.amount), 'DEPOSIT');
        Object.assign(event, { status: 'RESOLVED', note: body.note, processedAt: now() });
        return { event };
      }
      return resource(events, id, req, 'event');
    case 'payments': return { fetched: 1, candidates: 1, newlyProcessed: 0, needsReview: 0, alreadyRecorded: 1 };
    case 'wallets': return {
      ok: true, walletsChecked: 1, totalBalance: wallet.balance,
      eventsNeedingReview: events.filter(e => e.status === 'NEEDS_REVIEW').length,
      walletMismatches: [], paymentIssues: [], orphanLedgers: [], eventsWithoutLedger: []
    };
    case 'integration-endpoints':
      if (action === 'test') return { testResult: { id, ok: true, statusCode: 200, latencyMs: 45 } };
      if (action === 'rotate-credentials') {
        const integrationEndpoint = find(endpoints, id);
        integrationEndpoint.secretKeyVersion = Number(integrationEndpoint.secretKeyVersion) + 1;
        integrationEndpoint.credentialsConfigured = true;
        return { integrationEndpoint };
      }
      if (body.credentials) body.credentialsConfigured = true;
      delete body.credentials;
      return resource(endpoints, id, defaults({ secretKeyVersion: 1, credentialsConfigured: false, active: true }), 'integrationEndpoint');
  }
}
