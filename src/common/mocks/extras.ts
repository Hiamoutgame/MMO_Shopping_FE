import { find, now, page, resource, stamp, uid, type Request, type Row } from './core.ts';
import { customer, products } from './seed.ts';

const access = { id: 'partner-1', accountId: customer.id, account: customer, enabled: true,
  allowedScopes: ['products:read', 'inventory:read', 'orders:read', 'orders:write'], ipWhitelist: [],
  rateLimitPerMinute: 60, maxActiveKeys: 5, activeKeyCount: 0, grantedAt: now(), revokedAt: null, ...stamp() };
const keys: Row[] = [];

function partner({ path, method, body, query }: Request) {
  const [, , group, id, action] = path.split('/');
  if (path === '/partner/docs') return { openapi: '3.0.0', info: { title: 'Demo API', version: '1' },
    paths: { '/products': { get: { summary: 'Danh sách sản phẩm' } } } };
  access.activeKeyCount = keys.filter(k => k.isActive).length;
  if (action === 'access' || id === 'access' || id === 'ip-whitelist') {
    Object.assign(access, body);
    return { access };
  }
  if (id === 'report') return { totalOrders: 0, grossAmount: '0', refundedAmount: '0', netAmount: '0', currency: 'VND', byPartner: [] };
  if (id === 'orders' || id === 'logs') return page([], query);
  if (group === 'partners' && !id) return page([access], query);
  if (method === 'GET') return page(keys, query);
  const keyId = group === 'partners' ? action : id;
  const old = keyId && find(keys, keyId);
  if (old) {
    Object.assign(old, { isActive: false, status: 'REVOKED', revokedAt: now() });
    if (action !== 'rotate') return { key: old, keyId, revoked: true };
  }
  const key = { ...old || {}, ...body, id: uid(), accountId: customer.id, account: customer,
    keyPrefix: 'mock', effectiveScopes: body.scopes ?? access.allowedScopes, isActive: true,
    status: 'ACTIVE', revokedAt: null, createdAt: now() };
  keys.unshift(key);
  return { key, revokedKeyId: keyId, apiKey: 'mock_' + uid() };
}

const campaigns: Row[] = [{ id: 'campaign-1', productId: 'product-0', name: 'Lượt xem video', slug: 'luot-xem',
  description: 'Chiến dịch mẫu', imageUrl: null, buffType: 'VIEW', platform: 'TIKTOK', startTime: now(-86400000),
  endTime: now(2592000000), status: 'ACTIVE', inputType: 'QUANTITY', minQuantity: 100, maxQuantity: 10000,
  maxQuantityPerOrder: 10000, externalServiceId: 1, externalMinQuantity: 100, pricePerThousand: '10000', productName: 'Lượt xem' }];
const requests: Row[] = [];
const settings = { usdToVnd: 25000, commissionPercent: 10 };

function campaign(req: Request) {
  const { path, body, method } = req;
  const [, , id, action, operation] = path.replace(/^\/(admin|buff-tuong-tac)\//, '/').split('/');
  if (path === '/pricing/calculate') {
    const price = String(Number(body.quantity) * 10);
    return { basePrice: price, finalPrice: price, totalDiscount: '0', discountPercentage: '0' };
  }
  if (id === 'provider-services') return [{ serviceId: 1, name: 'Lượt xem', category: 'Video', platform: 'TIKTOK',
    type: 'Default', rate: '0.36', min: 100, max: 10000 }];
  if (id === 'pricing-settings') return method === 'GET' ? settings : { settings: Object.assign(settings, body), updated: campaigns.length, unavailable: [] };
  if (id === 'active') return campaigns.filter(c => c.status === 'ACTIVE');
  if (id === 'requests') {
    if (action === 'me') return requests;
    const row = find(requests, action);
    const status = operation === 'cancel' ? 'CANCELLED' : body.status;
    return Object.assign(row, body, { status });
  }
  if (action === 'participants') return requests.filter(r => r.campaignId === id);
  if (action === 'requests') {
    const row = { id: uid(), campaignId: id, campaign: find(campaigns, id), account: customer, accountId: customer.id,
      targetMasked: 'demo***', requestedQuantity: body.requestedQuantity ?? (body.comments as string[])?.length,
      completedQuantity: 0, failedQuantity: 0, status: 'PENDING', unitPrice: '10', currency: 'VND', joinedAt: now(), statusHistory: [] };
    requests.unshift(row);
    return row;
  }
  if (action) body.status = ({ activate: 'ACTIVE', pause: 'PAUSED', end: 'ENDED', close: 'CLOSED' } as Record<string, string>)[action];
  if (method === 'POST' && !id) Object.assign(body, { status: 'DRAFT', productId: uid(), slug: uid(),
    startTime: now(), endTime: now(2592000000), minQuantity: 100, maxQuantity: body.maxQuantityPerOrder,
    pricePerThousand: '10000', inputType: 'QUANTITY' });
  const result = resource(campaigns, id, req, undefined, true);
  return method === 'DELETE' ? { id } : result;
}

const batches: Row[] = [{ id: 'batch-1', productId: 'product-0', batchNumber: 'DEMO', quantity: 5,
  costPerUnit: '25000', totalCost: '125000', supplier: 'Demo', purchaseDate: now(), notes: null }];
const tiers: Row[] = [{ id: 'tier-1', productId: 'product-0', quantityFrom: 1, quantityTo: null, costPerUnit: '25000', isActive: true }];
const profits: Row[] = [{ id: 'profit-1', orderId: 'order-1', productId: 'product-0', quantity: 1,
  revenue: '49000', cost: '25000', profit: '24000', profitMargin: '48.98', recordedAt: now() }];
const scopes = new Map<string, string[]>();

export function extras(req: Request) {
  const { path, method, body, query } = req;
  const [, group, id, action] = path.split('/');
  if (path.includes('/campaigns') || group === 'pricing') return campaign(req);
  if (group === 'me' || group === 'partner' || id === 'partners') return partner(req);
  if (group === 'coupons') {
    if (id === 'usage') return [];
    if (action === 'stats') return { totalUsage: 0, uniqueUsers: 0, totalDiscount: '0', averageDiscount: '0' };
    if (method === 'PATCH') {
      scopes.set(id, body.productIds as string[]);
      return { updated: true };
    }
    return products.filter(p => scopes.get(id)?.includes(p.id)).map(product => ({
      id: product.id, voucherId: id, productId: product.id, product,
    }));
  }
  if (group === 'purchase' || group === 'analytics') {
    if (id === 'products') return { averageCost: '25000' };
    if (id === 'cost-calculations') return { cost: String(Number(query.quantity) * 25000) };
    if (id === 'profit-summary') {
      const total = (field: string) => profits.reduce((sum, p) => sum + Number(p[field]), 0);
      return { totalRevenue: String(total('revenue')), totalCost: String(total('cost')), totalProfit: String(total('profit')),
        averageMargin: (total('profitMargin') / profits.length).toFixed(2), recordCount: profits.length };
    }
    const rows = id === 'batches' ? batches : id === 'cost-tiers' ? tiers : profits;
    if (method === 'GET' && !action) return rows.filter(row => !query.productId || row.productId === query.productId);
    if (id === 'profit-records' && method === 'POST') {
      const profit = Number(body.revenue) - Number(body.cost);
      Object.assign(body, { profit: String(profit), profitMargin: (profit * 100 / Number(body.revenue)).toFixed(2), recordedAt: now() });
    }
    if (id === 'batches' && ['PATCH', 'POST'].includes(method)) {
      const data = { ...(action ? find(rows, action) : {}), ...body };
      body.totalCost = String(Number(data.quantity) * Number(data.costPerUnit));
    }
    return resource(rows, action, req, undefined, true);
  }
}
