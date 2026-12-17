import { now, stamp, type Row } from './core.ts';
import type { AdminProductDto, AdminCategoryDto, AdminInventoryItemDto } from '../models/admin';

export const roles = ['user', 'admin'].map(id => ({
  id, name: id === 'admin' ? 'Quản trị viên' : 'Khách hàng', code: id.toUpperCase(), description: null,
}));
export const accounts = roles.map(role => ({
  id: role.id, name: role.name, email: role.id + '@example.com', role, status: 'ACTIVE',
  phone: null, lastLoginAt: now(), ...stamp(),
}));
export const customer = accounts[0];
export const categories: AdminCategoryDto[] = ['Giải trí', 'Làm việc', 'Thiết kế', 'Học tập', 'Sản phẩm TikTok'].map((name, i) => ({
  id: 'cat-' + i, name, slug: ['giai-tri', 'lam-viec', 'thiet-ke', 'hoc-tap', 'san-pham-tiktok'][i],
  status: 'ACTIVE', description: null, parentId: null, ...stamp(),
}));

function cover(index: number) {
  const color = ['#d52c48', '#327ee6', '#16b9ab', '#65a30d', '#16a34a', '#497ada', '#993fee', '#777', '#0891b2', '#16745c', '#a45326'][index];
  const title = ['Netflix', 'Microsoft', 'Canva', 'Duolingo', 'Spotify', 'Google', 'Adobe', '', 'TikTok', 'Khám phá', 'Ẩm thực'][index];
  if (!title) return [];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360">
    <defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#070d1f"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#bg)"/>
    <g fill="none" stroke="white" stroke-width="32" opacity=".08">
      <circle cx="420" cy="20" r="132"/><circle cx="40" cy="380" r="170"/>
    </g>
    <text x="240" y="196" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="56" fill="white">${title}</text>
  </svg>`;
  return ['data:image/svg+xml,' + encodeURIComponent(svg)];
}

export const products: AdminProductDto[] = [
  'Netflix Premium', 'Microsoft 365', 'Canva Pro', 'Duolingo Plus',
  'Spotify Premium', 'Google One', 'Adobe Creative Cloud', 'Coursera Plus', 'TikTok · Kênh du lịch',
].map((name, i) => {
  const tiktok = name.startsWith('TikTok');
  const category = categories[tiktok ? 4 : i % 4];
  const id = 'product-' + i;
  return {
    id, name, slug: tiktok ? 'tiktok-du-lich' : name.toLowerCase().replaceAll(' ', '-'), status: 'ACTIVE',
    description: tiktok ? 'Kênh video du lịch Việt Nam, nội dung khám phá và ẩm thực địa phương.' : 'Gói ' + name + ' dành cho cá nhân. Giao tự động sau khi thanh toán.',
    imageUrls: tiktok ? [...cover(i), ...cover(9), ...cover(10)] : cover(i), categories: [category], primaryCategory: category,
    ...(tiktok ? {
      tags: ['Shop: Mở', 'LIVE: Khả dụng'],
      maskedUsername: '@dulich***',
      verifiedBadge: true,
      followerCount: 38600,
      likeCount: 2000000,
    } : {
      tags: ['Giao tự động'],
      followerCount: 1200 + i * 3500,
      likeCount: 45000 + i * 120000,
    }),
    ...stamp(),
    variants: [1, 3].map(months => ({
      id: id + '-' + months, sku: 'DEMO-' + i + '-' + months, name: tiktok ? (months === 1 ? '1.000+ người theo dõi' : '3.000+ người theo dõi') : months + ' tháng',
      price: String((49000 + i * 5000) * months), currency: 'VND', status: 'ACTIVE',
      fulfillmentType: 'AUTO', warrantyDays: 30, availableQuantity: i === 7 ? 0 : 5,
    })),
  };
});

export const inventory: AdminInventoryItemDto[] = products.flatMap(p => p.variants.flatMap(v =>
  Array.from({ length: v.availableQuantity }, (_, i) => ({
    id: v.id + '-stock-' + i, productVariantId: v.id, status: 'AVAILABLE' as const,
    orderItemId: null, reservedUntil: null, soldAt: null,
    publicMetadata: p.slug === 'tiktok-du-lich'
      ? { followerCount: (v.id.endsWith('-1') ? 1000 : 3000) + i * 20, videoCount: 40 + i, niche: 'Du lịch' }
      : {},
    metadata: null, costPrice: '25000', encryptionKeyVersion: 1, ...stamp(),
  })),
));

export const vouchers: Row[] = [{
  id: 'voucher-1', code: 'DEMO10', name: 'Giảm 10%', discountType: 'PERCENTAGE',
  discountValue: '10', minimumOrderAmount: '0', maximumDiscountAmount: null,
  usageLimit: 100, perAccountLimit: 10, usedCount: 0, startsAt: now(-86400000),
  endsAt: now(30 * 86400000), isActive: true, ...stamp(),
}];

export const wallet = { id: 'wallet-1', accountId: customer.id, balance: '500000', currency: 'VND', updatedAt: now() };
export const transactions: Row[] = [{
  id: 'tx-1', walletId: wallet.id, accountId: customer.id, type: 'CREDIT', purpose: 'DEPOSIT',
  orderId: null, paymentTransactionId: 'deposit-1', amount: wallet.balance,
  balanceBefore: '0', balanceAfter: wallet.balance, description: 'Nạp tiền mẫu', status: 'SUCCEEDED', createdAt: now(),
}];
export const deposits: Row[] = [{
  id: 'deposit-1', accountId: customer.id, provider: 'SEPAY', paymentCode: 'DEMO001',
  merchantReference: 'DEMO001', providerTransactionId: 'demo', type: 'DEPOSIT',
  amount: wallet.balance, requestedAmount: wallet.balance, currency: 'VND', status: 'SUCCEEDED',
  isExpired: false, expiresAt: null, completedAt: now(), createdAt: now(), instructions: null, metadata: null,
}];
export const tickets = [{
  id: 'ticket-1', accountId: customer.id, subject: 'Hướng dẫn kích hoạt gói', status: 'OPEN',
  account: { ...customer, displayName: customer.name }, lastMessageAt: now(), metadata: null, ...stamp(),
  messages: [{
    id: 'msg-1', ticketId: 'ticket-1', senderAccountId: customer.id, senderType: 'USER',
    body: 'Mình xem thông tin đăng nhập ở đâu?', attachments: null, createdAt: now()
  }],
}];
export const claims: Row[] = [{
  id: 'claim-1', accountId: customer.id, orderItemId: 'item-1', status: 'REQUESTED',
  originalInventoryItemId: 'sold-1', replacementInventoryItemId: null,
  reason: 'CANNOT_LOGIN', adminNote: null, resolvedAt: null, ...stamp(),
}];
export const endpoints: Row[] = [{
  id: 'endpoint-1', name: 'Nhà cung cấp mẫu', code: 'DEMO', baseUrl: 'https://example.invalid',
  submitPath: '/orders', callbackPath: null, authType: 'NONE', credentialsConfigured: false,
  secretKeyVersion: 1, timeoutMs: 5000, priority: 1, active: true, metadata: null, ...stamp(),
}];
