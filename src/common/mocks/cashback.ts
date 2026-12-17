import { now, page, resource, uid, type Request, type Row } from './core.ts';
import { customer } from './seed.ts';

let connected = true;
const orders: Row[] = [{ id: 'cb-1', orderId: 'cb-1', productName: 'Tai nghe Bluetooth',
  platform: 'shopee', originalPrice: '250000', cashbackAmount: '12500', status: 'approved', createdAt: now() }];
const banks: Row[] = [{ id: 'bank-1', paymentMethod: 'bank', bankName: 'Vietcombank',
  accountNumber: '000000', accountName: 'DEMO', isDefault: true }];
const withdrawals: Row[] = [{ id: 'withdraw-1', amount: '50000', status: 'pending', createdAt: now(), paymentMethod: 'bank' }];

export function cashback(req: Request) {
  const { path, method, query, body } = req;
  const [, , group, id, action] = path.split('/');
  switch (group) {
    case 'config': return {
      cashback: { shopeeEnabled: true, shopeeRate: 5, tiktokEnabled: true, tiktokRate: 4, lazadaEnabled: true, lazadaRate: 3 },
      withdraw: { enabled: true, minAmount: '50000', feeType: 'fixed', feeValue: '0', otpRequired: false,
        bankEnabled: true, walletEnabled: true, allowedBanks: ['Vietcombank', 'MB'], allowedWallets: ['MoMo'] },
    };
    case 'connection':
      if (method !== 'GET') connected = method !== 'DELETE';
      return connected ? { status: 'CONNECTED', providerEmail: customer.email, providerUserId: customer.id, connectedAt: now() }
        : { status: 'DISCONNECTED' };
    case 'account': return { ...customer, balance: '125000', wallet: { balance: '125000', currency: 'VND' }, stats: { ordersApproved: 1 } };
    case 'link': return { transId: uid(), affiliateUrl: 'https://example.invalid/demo', cashbackAmount: '12500' };
    case 'orders': return resource(orders, id, req);
    case 'withdrawals':
      if (id === 'otp') return {};
      if (method === 'POST') body.status = 'pending';
      return resource(withdrawals, id, req);
    case 'payment-accounts':
      if (action === 'default' || body.isDefault) banks.forEach(b => { b.isDefault = b.id === id; });
      return resource(banks, id, req);
    case 'balance-logs': return page([{ id: 'log-1', type: 'cashback', amountChange: '12500',
      amountAfter: '125000', isCredit: true, description: 'Hoàn tiền Shopee', createdAt: now() }], query);
    case 'referrals': return { referralCode: 'DEMO', referralLink: 'https://example.invalid/demo',
      stats: { f1Count: 1, f2Count: 0, totalCommission: '5000' }, f1Members: [customer], f2Members: [], commissions: page([], query) };
  }
}
