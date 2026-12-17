import { useEffect, useState } from 'react';
import { adminFinanceApi } from '../../common/apis/adminApi';
import type {
  AdminLedger,
  AdminPaymentTransactionDto,
  AdminWalletLedgerDto,
  PaymentTransactionStatus,
} from '../../common/models/admin';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { transactionStatusTone } from '../../common/libs/adminStatus';
import {
  DEPOSIT_STATUS_LABELS,
  labelOf,
  PAYMENT_TRANSACTION_TYPE_LABELS,
  WALLET_PURPOSE_LABELS,
  WALLET_TRANSACTION_TYPE_LABELS,
} from '../../common/libs/labels';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { Pagination } from '../../components/Pagination/Pagination';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminDetailGrid, AdminField, AdminSelectField } from '../../components/AdminForm/AdminForm';
import { Button } from '../../components/Button/Button';
import { ShortId } from '../../components/ShortId/ShortId';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';
import { AdminPaymentEventsPanel } from './AdminPaymentEventsPanel';
import { AdminReconciliationPanel } from './AdminReconciliationPanel';

type FinanceTab = 'payments' | 'ledgers' | 'events' | 'reconcile';
const TAB_LABELS: Record<FinanceTab, string> = {
  payments: 'Giao dịch nạp',
  ledgers: 'Biến động ví',
  events: 'Giao dịch ngân hàng',
  reconcile: 'Đối soát',
};

const PAGE_SIZE = 20;
const PAYMENT_STATUSES: PaymentTransactionStatus[] = ['PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED'];

export default function AdminFinancePage() {
  const [tab, setTab] = useState<FinanceTab>('payments');
  const [payments, setPayments] = useState<AdminPaymentTransactionDto[]>([]);
  const [ledgers, setLedgers] = useState<AdminWalletLedgerDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [accountFilter, setAccountFilter] = useState('');
  const [appliedAccountFilter, setAppliedAccountFilter] = useState('');
  const [purposeFilter, setPurposeFilter] = useState('');
  const [appliedPurposeFilter, setAppliedPurposeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentTransactionStatus | ''>('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentTransactionDto | null>(null);
  const [paymentDetailError, setPaymentDetailError] = useState<string | null>(null);

  // Tự cộng ví admin
  const [creditOpen, setCreditOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState('');
  const [creditIdempotencyKey, setCreditIdempotencyKey] = useState('');
  const [creditConfirm, setCreditConfirm] = useState(false);
  const [creditSaving, setCreditSaving] = useState(false);
  const [creditError, setCreditError] = useState<string | null>(null);
  const [creditResult, setCreditResult] = useState<AdminLedger | null>(null);

  useEffect(() => {
    if (tab !== 'payments' && tab !== 'ledgers') return;
    let cancelled = false;
    const commonQuery = {
      page,
      pageSize: PAGE_SIZE,
      accountId: appliedAccountFilter || undefined,
    };
    const req =
      tab === 'payments'
        ? adminFinanceApi.paymentTransactions({ ...commonQuery, status: statusFilter || undefined })
        : adminFinanceApi.walletLedgers({
            ...commonQuery,
            purpose: appliedPurposeFilter || undefined,
          });

    req
      .then((res) => {
        if (cancelled) return;
        if (tab === 'payments') setPayments(res.items as AdminPaymentTransactionDto[]);
        else setLedgers(res.items as AdminWalletLedgerDto[]);
        setTotalPages(res.totalPages);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải dữ liệu tài chính.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appliedAccountFilter, appliedPurposeFilter, page, reloadKey, setError, setLoading, statusFilter, tab]);

  const switchTab = (next: FinanceTab) => {
    if (next === tab) return;
    beginRequest();
    setTab(next);
    setPage(1);
  };

  const applyFilters = () => {
    beginRequest();
    setPage(1);
    setAppliedAccountFilter(accountFilter.trim());
    setAppliedPurposeFilter(purposeFilter.trim());
    reload();
  };

  const openCreditOwnWallet = () => {
    setCreditOpen(true);
    setCreditAmount('');
    setCreditIdempotencyKey(crypto.randomUUID());
    setCreditConfirm(false);
    setCreditError(null);
    setCreditResult(null);
  };

  const creditValid = /^[1-9]\d{0,12}$/.test(creditAmount.trim());

  const submitOwnCredit = async () => {
    if (!creditValid) return;
    setCreditSaving(true);
    setCreditError(null);
    try {
      const res = await adminFinanceApi.creditOwnWallet(
        { amount: creditAmount.trim() },
        creditIdempotencyKey,
      );
      setCreditResult(res.walletTransaction);
      setCreditConfirm(false);
      if (tab === 'ledgers') reload();
    } catch (err) {
      setCreditError(getAdminErrorMessage(err, 'Không thể tự cộng tiền vào ví Admin.'));
    } finally {
      setCreditSaving(false);
    }
  };

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  const openPayment = async (payment: AdminPaymentTransactionDto) => {
    setSelectedPayment(payment);
    setPaymentDetailError(null);
    try {
      const res = await adminFinanceApi.paymentTransaction(payment.id);
      setSelectedPayment(res.paymentTransaction);
    } catch (err) {
      setPaymentDetailError(getAdminErrorMessage(err, 'Không thể tải chi tiết giao dịch nạp.'));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Tài chính</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Nạp tiền SePay, biến động ví, giao dịch ngân hàng cần xử lý và đối soát số dư.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={openCreditOwnWallet}>
            Tự cộng ví Admin
          </Button>
          <div className="flex gap-1 rounded-[10px] border border-white/10 bg-[#0B1020] p-1">
            {(Object.keys(TAB_LABELS) as FinanceTab[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => switchTab(key)}
                className={
                  tab === key
                    ? 'rounded-[8px] bg-[#162033CC] px-3 py-1.5 text-[12px] font-bold text-white'
                    : 'rounded-[8px] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8]'
                }
              >
                {TAB_LABELS[key]}
              </button>
            ))}
          </div>
        </div>
      </header>

      {tab === 'events' && <AdminPaymentEventsPanel />}
      {tab === 'reconcile' && <AdminReconciliationPanel />}

      {(tab === 'payments' || tab === 'ledgers') && (
        <>
          <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-3">
            <AdminField
              label="ID tài khoản"
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />
            {tab === 'payments' ? (
              <AdminSelectField
                label="Trạng thái thanh toán"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as PaymentTransactionStatus | '')}
                options={[
                  { label: 'Tất cả trạng thái', value: '' },
                  ...PAYMENT_STATUSES.map((status) => ({
                    label: labelOf(DEPOSIT_STATUS_LABELS, status),
                    value: status,
                  })),
                ]}
              />
            ) : (
              <AdminSelectField
                label="Mục đích"
                value={purposeFilter}
                onChange={(e) => setPurposeFilter(e.target.value)}
                options={[
                  { label: 'Tất cả mục đích', value: '' },
                  ...Object.entries(WALLET_PURPOSE_LABELS).map(([value, label]) => ({
                    label,
                    value,
                  })),
                ]}
              />
            )}
            <div className="flex items-end">
              <Button variant="secondary" size="sm" onClick={applyFilters} className="h-9 w-full">
                Áp dụng
              </Button>
            </div>
          </section>

          {loading ? (
            <AdminLoading />
          ) : error ? (
            <AdminError message={error} onRetry={reload} />
          ) : tab === 'payments' ? (
            payments.length === 0 ? (
              <AdminEmpty title="Chưa có giao dịch nạp" />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[840px] text-left text-[13px]">
                  <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Mã tham chiếu</th>
                      <th className="px-4 py-3 font-semibold">Tài khoản</th>
                      <th className="px-4 py-3 font-semibold">Loại</th>
                      <th className="px-4 py-3 font-semibold">Số tiền</th>
                      <th className="px-4 py-3 font-semibold">Trạng thái</th>
                      <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                      <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 text-[12px] text-[#DCE4F8]">
                          <ShortId value={payment.merchantReference} />
                        </td>
                        <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                          <ShortId value={payment.accountId} />
                        </td>
                        <td className="px-4 py-3 text-[#94A3B8]">
                          {labelOf(PAYMENT_TRANSACTION_TYPE_LABELS, payment.type)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#DCE4F8]">
                          {formatCurrency(payment.amount, payment.currency)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            tone={transactionStatusTone(payment.status)}
                            label={labelOf(DEPOSIT_STATUS_LABELS, payment.status)}
                          />
                        </td>
                        <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(payment.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void openPayment(payment)}
                            className="text-[12px] font-bold text-[#0EA5FF] hover:underline"
                          >
                            Xem
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : ledgers.length === 0 ? (
            <AdminEmpty title="Chưa có biến động ví" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[780px] text-left text-[13px]">
                <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Ví</th>
                    <th className="px-4 py-3 font-semibold">Loại</th>
                    <th className="px-4 py-3 font-semibold">Số tiền</th>
                    <th className="px-4 py-3 font-semibold">Số dư trước</th>
                    <th className="px-4 py-3 font-semibold">Số dư sau</th>
                    <th className="px-4 py-3 font-semibold">Mục đích</th>
                    <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {ledgers.map((ledger) => (
                    <tr key={ledger.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                        <ShortId value={ledger.walletId} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={ledger.type === 'CREDIT' ? 'green' : 'red'}
                          label={labelOf(WALLET_TRANSACTION_TYPE_LABELS, ledger.type)}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-[#DCE4F8]">{formatCurrency(ledger.amount)}</td>
                      <td className="px-4 py-3 font-mono text-[#94A3B8]">
                        {formatCurrency(ledger.balanceBefore)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#DCE4F8]">
                        {formatCurrency(ledger.balanceAfter)}
                      </td>
                      <td className="px-4 py-3 text-[#94A3B8]">
                        {labelOf(WALLET_PURPOSE_LABELS, ledger.purpose)}
                      </td>
                      <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(ledger.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} onChange={changePage} />
        </>
      )}

      <AdminModal
        open={selectedPayment !== null}
        title="Chi tiết giao dịch thanh toán"
        onClose={() => {
          setSelectedPayment(null);
          setPaymentDetailError(null);
        }}
      >
        {selectedPayment && (
          <div className="flex flex-col gap-3">
            {paymentDetailError && (
              <p role="alert" className="text-[13px] font-semibold text-[#FF5C5C]">
                {paymentDetailError}
              </p>
            )}
            <AdminDetailGrid
              items={[
                { label: 'ID', value: <ShortId value={selectedPayment.id} /> },
                { label: 'ID tài khoản', value: <ShortId value={selectedPayment.accountId} /> },
                { label: 'Cổng thanh toán', value: selectedPayment.provider },
                { label: 'Mã tham chiếu', value: <ShortId value={selectedPayment.merchantReference} /> },
                { label: 'Mã giao dịch đối tác', value: <ShortId value={selectedPayment.providerTransactionId} /> },
                { label: 'Loại', value: labelOf(PAYMENT_TRANSACTION_TYPE_LABELS, selectedPayment.type) },
                { label: 'Số tiền', value: formatCurrency(selectedPayment.amount, selectedPayment.currency) },
                { label: 'Trạng thái', value: labelOf(DEPOSIT_STATUS_LABELS, selectedPayment.status) },
                {
                  label: 'Hoàn tất lúc',
                  value: selectedPayment.completedAt ? formatDateTime(selectedPayment.completedAt) : null,
                },
                { label: 'Ngày tạo', value: formatDateTime(selectedPayment.createdAt) },
                {
                  label: 'Dữ liệu bổ sung',
                  value: selectedPayment.metadata ? JSON.stringify(selectedPayment.metadata, null, 2) : null,
                },
              ]}
            />
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={creditOpen}
        title="Tự cộng tiền vào ví Admin"
        description="Chỉ cộng vào ví của tài khoản Admin đang đăng nhập (số nguyên VND, tối đa 13 chữ số)."
        onClose={() => {
          if (!creditSaving) setCreditOpen(false);
        }}
        footer={
          creditResult ? (
            <Button size="sm" onClick={() => setCreditOpen(false)}>
              Đóng
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCreditOpen(false)}
                disabled={creditSaving}
              >
                Hủy
              </Button>
              {!creditConfirm ? (
                <Button
                  size="sm"
                  onClick={() => setCreditConfirm(true)}
                  disabled={!creditValid || creditSaving}
                >
                  Tiếp tục xác nhận
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => void submitOwnCredit()}
                  disabled={!creditValid || creditSaving}
                >
                  {creditSaving ? 'Đang xử lý...' : 'Xác nhận cộng ví'}
                </Button>
              )}
            </>
          )
        }
      >
        {creditResult ? (
          <div className="flex flex-col gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-[13px] text-emerald-100">
            <div className="font-bold text-emerald-300">
              Đã cộng {formatCurrency(creditResult.amount)} vào ví Admin
            </div>
            <div>Số dư trước: {formatCurrency(creditResult.balanceBefore)}</div>
            <div className="text-base font-extrabold text-white">
              Số dư sau: {formatCurrency(creditResult.balanceAfter)}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {creditError && (
              <p role="alert" className="text-[13px] font-semibold text-[#FF5C5C]">
                {creditError}
              </p>
            )}
            <AdminField
              label="Số tiền VND (số nguyên dương, tối đa 13 chữ số)"
              inputMode="numeric"
              maxLength={13}
              value={creditAmount}
              disabled={creditSaving}
              placeholder="100000"
              onChange={(e) => {
                setCreditAmount(e.target.value.replace(/[^\d]/g, ''));
                setCreditConfirm(false);
              }}
            />
            {creditConfirm && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-[13px] text-amber-100">
                Xác nhận tự cộng <strong className="font-mono">{formatCurrency(creditAmount)}</strong> vào
                ví của bạn (Admin đang đăng nhập)?
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
}
