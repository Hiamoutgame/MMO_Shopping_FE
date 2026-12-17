import test from 'node:test';
import { mapProductDto } from '../src/common/mapping/catalog.ts';
import assert from 'node:assert/strict';
import { mockRequest } from '../src/common/mocks/index.ts';
import { API_PATHS as api } from '../src/common/const/apiPath.ts';
import { mapAuthAccountToUser, mapMeToUser } from '../src/common/mapping/identity.ts';

const call = (path, method = 'GET', body = {}, query = {}, token = null) =>
  mockRequest({ path, method, body, query }, token);

test('identity restores both roles', () => {
  for (const role of ['user', 'admin']) {
    const email = role + '@example.com';
    const login = call(api.AUTH.LOGIN, 'POST', { email });
    assert.equal(mapAuthAccountToUser(login.account).role, role);
    assert.equal(mapMeToUser(call(api.AUTH.ME, 'GET', {}, {}, login.tokens.accessToken)).role, role);
  }
});

test('catalog, inventory, shopping, commerce and wallet agree after checkout', () => {
  const product = call(api.PRODUCTS.LIST, 'GET', {}, { pageSize: 1 }).items[0];
  const variant = product.variants[0];
  const balance = Number(call(api.WALLET.GET).wallet.balance);
  const input = { productVariantId: variant.id, quantity: 1 };
  call(api.CART.ADD_ITEM, 'POST', input);
  assert.throws(() => call(api.CART.UPDATE_ITEM(variant.id), 'PATCH', { quantity: 1000 }));
  assert.equal(call(api.CART.GET).cart.items.length, 1);
  assert.throws(() => call(api.VOUCHERS.VALIDATE, 'POST', { code: 'INVALID' }));
  const { voucher } = call(api.VOUCHERS.VALIDATE, 'POST', { code: 'DEMO10' });
  assert.equal(Number(voucher.totalAmount), Number(variant.price) * 0.9);
  const { order } = call(api.CHECKOUT.CREATE, 'POST', { voucherCode: voucher.code });
  assert.equal(call(api.ORDERS.DETAIL(order.id)).order.paymentStatus, 'PAID');
  assert.equal(call(api.CART.GET).cart.items.length, 0);
  assert.equal(Number(call(api.WALLET.GET).wallet.balance), balance - Number(voucher.totalAmount));
  assert.equal(call(api.PRODUCTS.DETAIL(product.id)).product.totalAvailable, product.totalAvailable - 1);
  const payload = { productVariantId: variant.id, rows: [['example']], columnMappings: [], expectedColumnCount: 1 };
  assert.equal(call(api.ADMIN.INVENTORY_IMPORT_PREVIEW, 'POST', payload).validCount, 1);
  assert.equal(call(api.ADMIN.INVENTORY_IMPORT, 'POST', payload).importedCount, 1);
  assert.equal(call(api.PRODUCTS.DETAIL(product.id)).product.totalAvailable, product.totalAvailable);
  assert.equal(call(api.ADMIN.ORDERS).items[0].id, order.id);
});

test('support messages, warranty and administration', () => {
  const { ticket } = call(api.TICKETS.CREATE, 'POST', { subject: 'Test', message: 'Hello' });
  call(api.ADMIN.TICKET_REPLY(ticket.id), 'POST', { body: 'Hi' });
  const { messages } = call(api.TICKETS.MESSAGES(ticket.id), 'GET', {}, { afterId: ticket.messages[0].id });
  assert.equal(messages.length, 1);
  assert.equal(messages[0].senderType, 'ADMIN');
  const { warrantyClaim } = call(api.WARRANTIES.CREATE, 'POST', { orderItemId: 'item-1', reason: 'OTHER' });
  call(api.ADMIN.CLAIM_DETAIL(warrantyClaim.id), 'PATCH', { status: 'APPROVED' });
  assert.equal(call(api.WARRANTIES.DETAIL(warrantyClaim.id)).warrantyClaim.status, 'APPROVED');
  const endpoint = call(api.ADMIN.INTEGRATIONS).items[0];
  assert.equal(call(api.ADMIN.INTEGRATION_TEST(endpoint.id), 'POST').testResult.ok, true);
  assert.equal(call(api.ADMIN.DASHBOARD_OVERVIEW).overview.last24Hours.orders.total, call(api.ADMIN.ORDERS).total);
  assert.ok(call(api.ADMIN.AUDIT_LOGS).items.length);
});

test('cashback reconnect, partner and campaign screens, missing route', () => {
  call(api.CASHBACK.CONNECTION, 'DELETE');
  assert.equal(call(api.CASHBACK.CONNECTION).status, 'DISCONNECTED');
  assert.equal(call(api.CASHBACK.LOGIN, 'POST').status, 'CONNECTED');
  assert.ok(call(api.CASHBACK.ORDERS).items[0].cashbackAmount);
  assert.ok(call(api.ME_PARTNER.ACCESS).access.enabled);
  assert.ok(call(api.CAMPAIGNS.ACTIVE).length);
  assert.throws(() => call('/unknown'), { status: 404 });
});

test('QR and deposit polling settle once', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const variant = call(api.PRODUCTS.LIST).items[0].variants[0];
  call(api.CART.ADD_ITEM, 'POST', { productVariantId: variant.id, quantity: 1 });
  const { orderId } = call(api.CHECKOUT.DIRECT, 'POST');
  const { deposit } = call(api.WALLET.DEPOSITS, 'POST', { amount: '20000' });
  const initial = Number(call(api.WALLET.GET).wallet.balance);
  assert.equal(call(api.ORDERS.PAYMENT_STATUS(orderId)).paymentStatus, 'PENDING');
  t.mock.timers.tick(6000);
  assert.equal(call(api.ORDERS.PAYMENT_STATUS(orderId)).paymentStatus, 'PAID');
  for (let i = 0; i < 2; i++) assert.equal(call(api.WALLET.DEPOSIT_DETAIL(deposit.id)).deposit.status, 'SUCCEEDED');
  assert.equal(Number(call(api.WALLET.GET).wallet.balance), initial + 20000);
});

test('inventory gallery, cover and description reach both public views', async () => {
  const sample = call(api.ADMIN.PRODUCTS).items.find(p => p.slug === 'tiktok-du-lich');
  const form = new FormData();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
  form.append('file', new File([png], 'cover.png', { type: 'image/png' }));
  const { url } = call(api.ADMIN.PRODUCT_IMAGES, 'POST', form);
  form.set('file', new File([png], 'detail.png', { type: 'image/png' }));
  const { url: second } = call(api.ADMIN.PRODUCT_IMAGES, 'POST', form);
  try {
    assert.deepEqual(Buffer.from(await (await fetch(url)).arrayBuffer()), png);
    const changes = { imageUrls: [second, ...sample.imageUrls, url], description: 'Du lịch miền Tây' };
    const { product } = call(api.ADMIN.PRODUCT_DETAIL(sample.id), 'PATCH', changes);
    assert.equal(product.id, sample.id);
    const list = call(api.PRODUCTS.LIST).items.find(p => p.id === sample.id);
    const detail = call(api.PRODUCTS.DETAIL(sample.id)).product;
    for (const view of [list, detail]) {
      assert.deepEqual(view.imageUrls, changes.imageUrls);
      assert.equal(mapProductDto(view).description, changes.description);
      assert.equal(mapProductDto(view).imageUrl, second);
      assert.deepEqual(mapProductDto(view).imageUrls, changes.imageUrls);
      assert.deepEqual(view.variants, sample.variants);
      assert.equal('payload' in view, false);
    }
    for (const imageUrls of [[url, second], [second], []]) {
      call(api.ADMIN.PRODUCT_DETAIL(sample.id), 'PATCH', { imageUrls });
      const view = mapProductDto(call(api.PRODUCTS.DETAIL(sample.id)).product);
      assert.deepEqual(view.imageUrls, imageUrls);
      assert.equal(view.imageUrl, imageUrls[0]);
    }
  } finally {
    URL.revokeObjectURL(second);
    call(api.ADMIN.PRODUCT_DETAIL(sample.id), 'PATCH', { imageUrls: sample.imageUrls, description: sample.description });
    URL.revokeObjectURL(url);
  }
});

test('rejects unsupported or oversized product images', () => {
  const data = new FormData();
  data.set('file', new File(['text'], 'test.txt', { type: 'text/plain' }));
  assert.throws(() => call(api.ADMIN.PRODUCT_IMAGES, 'POST', data), { status: 415 });
  data.set('file', new File([new Uint8Array(5242881)], 'test.png', { type: 'image/png' }));
  assert.throws(() => call(api.ADMIN.PRODUCT_IMAGES, 'POST', data), { status: 413 });
});
