import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowsClockwise, CheckCircle } from '@phosphor-icons/react';
import { walletApi } from '../../common/apis/walletApi';
import { readApiError } from '../../common/libs/apiError';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { labelOf, WALLET_PURPOSE_LABELS } from '../../common/libs/labels';
import type { PaginatedResponse } from '../../common/models/common';
import type {
  DepositConfig,
  DepositDto,
  WalletDto,
  WalletTransactionDto,
} from '../../common/models/wallet';
import { Button } from '../../components/Button/Button';
import { PageContainer } from '../../components/PageContainer/PageContainer';
import { Pagination } from '../../components/Pagination/Pagination';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { cn } from '../../common/libs/cn';

const PRESET_AMOUNTS = [10000, 50000, 100000, 200000, 500000, 1000000];
const POLL_INTERVAL_MS = 4000;
const PAGE_SIZE = 10;

function depositTone(deposit: DepositDto): StatusTone {
  if (deposit.status === 'SUCCEEDED') return 'green';
  if (deposit.status === 'PENDING') return deposit.isExpired ? 'gray' : 'amber';
  return 'red';
}

function depositLabel(deposit: DepositDto): string {
  if (deposit.status === 'SUCCEEDED') return 'Thành công';
  if (deposit.status === 'PENDING') return deposit.isExpired ? 'Hết hạn' : 'Chờ chuyển khoản';
  return 'Thất bại';
}

function useCountdown(expiresAt: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);
  if (!expiresAt) return null;
  const remaining = Math.max(0, new Date(expiresAt).getTime() - now);
  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return { remaining, text: `${minutes}:${String(seconds).padStart(2, '0')}` };
}

function CopyField({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-300/20 bg-[#060b18]/80 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#9fb0d4]">{label}</p>
        <p className={`truncate text-sm font-bold text-[#f1f5ff] ${mono ? 'font-mono' : ''}`}>{value}</p>
      </div>
      <button
        type="button"
        onClick={() => void copy()}
        className="shrink-0 rounded-full border border-sky-300/25 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 cursor-pointer"
      >
        {copied ? 'Đã chép' : 'Sao chép'}
      </button>
    </div>
  );
}

function DepositPanel({ deposit, onClose }: { deposit: DepositDto; onClose: () => void }) {
  const countdown = useCountdown(deposit.status === 'PENDING' ? deposit.expiresAt : null);
  const instructions = deposit.instructions;

  if (deposit.status === 'SUCCEEDED') {
    return (
      <div className="galaxy-glass flex flex-col items-center gap-3 rounded-2xl border-emerald-400/35 p-8 text-center">
        <CheckCircle size={40} weight="fill" className="text-emerald-400" />
        <h3 className="text-xl font-extrabold text-[#f1f5ff]">Nạp tiền thành công</h3>
        <p className="text-sm text-[#d8e3ff]">
          Đã cộng <b className="text-sky-300">{formatCurrency(deposit.amount)}</b> vào ví
          (mã {deposit.paymentCode}).
        </p>
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      </div>
    );
  }

  if (!instructions) return null;
  const expired = deposit.isExpired || countdown?.remaining === 0;

  return (
    <div className="galaxy-glass grid gap-6 rounded-2xl p-6 md:grid-cols-[260px_1fr]">
      <div className="flex flex-col items-center gap-3">
        <div className="rounded-2xl border border-sky-300/25 bg-white p-3">
          <img
            src={instructions.qrImageUrl}
            alt={`QR chuyển khoản ${instructions.transferContent}`}
            className="h-[220px] w-[220px] object-contain"
          />
        </div>
        <p className="text-center text-xs text-[#9fb0d4]">
          Mở app ngân hàng, quét mã QR để tự điền đúng số tiền và nội dung.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#f1f5ff]">Chuyển khoản để nạp ví</h3>
          {expired ? (
            <StatusBadge tone="gray" label="QR đã hết hạn" />
          ) : (
            <StatusBadge tone="amber" label={`Còn ${countdown?.text ?? ''}`} />
          )}
        </div>
        <CopyField label="Ngân hàng" value={instructions.bankCode} mono={false} />
        <CopyField label="Số tài khoản" value={instructions.accountNumber} />
        {instructions.accountHolder && (
          <CopyField label="Chủ tài khoản" value={instructions.accountHolder} mono={false} />
        )}
        <CopyField label="Số tiền" value={instructions.amount} />
        <CopyField label="Nội dung chuyển khoản (bắt buộc)" value={instructions.transferContent} />
        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200">
          Ghi <b>đúng nội dung {instructions.transferContent}</b>. Sai nội dung, hệ thống không tự
          cộng tiền được và phải chờ admin đối soát. Chuyển sau khi QR hết hạn vẫn được ghi nhận.
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-[#9fb0d4]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
          Đang chờ ngân hàng báo về, trang sẽ tự cập nhật...
        </div>
        <div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Ẩn mã QR
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletDto | null>(null);
  const [config, setConfig] = useState<DepositConfig | null>(null);
  const [amount, setAmount] = useState('50000');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeDeposit, setActiveDeposit] = useState<DepositDto | null>(null);
  const [tab, setTab] = useState<'deposits' | 'ledger'>('deposits');
  const [page, setPage] = useState(1);
  const [deposits, setDeposits] = useState<PaginatedResponse<DepositDto> | null>(null);
  const [ledger, setLedger] = useState<PaginatedResponse<WalletTransactionDto> | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  const minAmount = Number(config?.minAmount ?? 10000);
  const maxAmount = Number(config?.maxAmount ?? 1_000_000_000);

  const refreshAll = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    walletApi.getDepositConfig().then(setConfig).catch(() => setConfig(null));
  }, []);

  useEffect(() => {
    walletApi
      .getWallet()
      .then((res) => setWallet(res.wallet))
      .catch(() => undefined);
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    const request =
      tab === 'deposits'
        ? walletApi.listDeposits({ page, pageSize: PAGE_SIZE }).then((res) => {
            if (!cancelled) setDeposits(res);
          })
        : walletApi.listTransactions({ page, pageSize: PAGE_SIZE }).then((res) => {
            if (!cancelled) setLedger(res);
          });
    request
      .then(() => {
        if (!cancelled) setHistoryError('');
      })
      .catch((reason: unknown) => {
        if (!cancelled) setHistoryError(readApiError(reason, 'Không thể tải lịch sử.'));
      });
    return () => {
      cancelled = true;
    };
  }, [tab, page, reloadKey]);

  const activeId = activeDeposit?.status === 'PENDING' ? activeDeposit.id : null;
  useEffect(() => {
    if (!activeId) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await walletApi.getDeposit(activeId);
        setActiveDeposit(res.deposit);
        if (res.deposit.status !== 'PENDING') refreshAll();
      } catch {
        // Lỗi mạng tạm thời: thử lại ở lượt poll sau.
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [activeId, refreshAll]);

  const changeAmount = (value: string) => {
    setAmount(value.replace(/\D/g, ''));
    setFormError('');
    idempotencyKeyRef.current = crypto.randomUUID();
  };

  const submit = async () => {
    const value = Number(amount);
    if (!amount || !Number.isInteger(value) || value < minAmount) {
      setFormError(`Số tiền nạp tối thiểu là ${formatCurrency(minAmount)}.`);
      return;
    }
    if (value > maxAmount) {
      setFormError(`Số tiền nạp tối đa là ${formatCurrency(maxAmount)}.`);
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const res = await walletApi.createDeposit(String(value), idempotencyKeyRef.current);
      setActiveDeposit(res.deposit);
      idempotencyKeyRef.current = crypto.randomUUID();
      setTab('deposits');
      setPage(1);
      refreshAll();
    } catch (reason) {
      setFormError(readApiError(reason, 'Không thể tạo yêu cầu nạp tiền.'));
    } finally {
      setSubmitting(false);
    }
  };

  const items = tab === 'deposits' ? deposits : ledger;

  return (
    <PageContainer className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
          Ví tài khoản
        </h1>
        <p className="text-sm text-[#b4c2e0]">
          Quản lý số dư, nạp tiền qua QR chuyển khoản và theo dõi biến động giao dịch.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="galaxy-glass flex flex-col justify-between rounded-2xl border-sky-400/30 p-6 md:col-span-1">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-300">
              Số dư khả dụng
            </span>
            <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-[#f1f5ff]">
              {wallet ? formatCurrency(wallet.balance, wallet.currency) : '-'}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshAll}
            className="mt-4 inline-flex items-center gap-1.5 self-start text-xs font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
          >
            <ArrowsClockwise size={14} weight="bold" />
            <span>Làm mới số dư</span>
          </button>
        </div>

        <div className="galaxy-glass rounded-2xl p-6 md:col-span-2">
          <h2 className="text-lg font-extrabold text-[#f1f5ff]">Nạp tiền qua chuyển khoản</h2>
          <p className="mt-1 text-xs text-[#b4c2e0] sm:text-sm">
            Tối thiểu {formatCurrency(minAmount)}. Tiền được cộng tự động sau khi ngân hàng báo về.
          </p>
          {config && !config.enabled ? (
            <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
              Chức năng nạp tiền đang tạm đóng. Vui lòng liên hệ shop.
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2">
                {PRESET_AMOUNTS.filter((preset) => preset >= minAmount).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => changeAmount(String(preset))}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-bold tabular-nums transition-colors cursor-pointer',
                      Number(amount) === preset
                        ? 'border-sky-400 bg-sky-400/15 text-sky-200'
                        : 'border-sky-300/20 bg-[#060b18]/80 text-[#b4c2e0] hover:bg-white/5 hover:text-white'
                    )}
                  >
                    {formatCurrency(preset)}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  inputMode="numeric"
                  value={amount}
                  onChange={(event) => changeAmount(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && void submit()}
                  placeholder="Nhập số tiền (VND)"
                  aria-label="Số tiền nạp"
                  className="h-11 flex-1 rounded-xl border border-sky-300/20 bg-[#060b18]/80 px-4 font-mono text-sm font-bold tabular-nums text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
                />
                <Button onClick={() => void submit()} disabled={submitting} className="h-11">
                  {submitting ? 'Đang tạo...' : 'Tạo mã nạp'}
                </Button>
              </div>
              {amount && Number(amount) >= minAmount && (
                <p className="mt-2 font-mono text-xs tabular-nums text-[#9fb0d4]">
                  = {formatCurrency(amount)}
                </p>
              )}
              {formError && <p className="mt-2 text-xs font-semibold text-rose-300">{formError}</p>}
            </>
          )}
        </div>
      </section>

      {activeDeposit && (
        <DepositPanel deposit={activeDeposit} onClose={() => setActiveDeposit(null)} />
      )}

      <section className="galaxy-glass rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#f1f5ff]">Lịch sử giao dịch</h2>
          <div className="flex gap-1 rounded-full border border-sky-300/20 bg-[#060b18]/80 p-1">
            {(['deposits', 'ledger'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setPage(1);
                }}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                  tab === key
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-[#b4c2e0] hover:text-white'
                )}
              >
                {key === 'deposits' ? 'Yêu cầu nạp' : 'Biến động số dư'}
              </button>
            ))}
          </div>
        </div>

        {historyError && <p className="mb-3 text-sm font-medium text-rose-300">{historyError}</p>}

        {!items ? (
          <p className="py-8 text-center text-sm text-[#9fb0d4]">Đang tải...</p>
        ) : items.items.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#9fb0d4]">Chưa có giao dịch.</p>
        ) : tab === 'deposits' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-sky-300/15 text-xs font-bold uppercase text-[#9fb0d4]">
                <tr>
                  <th className="py-3">Thời gian</th>
                  <th>Mã nạp</th>
                  <th className="text-right">Số tiền</th>
                  <th className="pl-4">Trạng thái</th>
                  <th className="text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-300/10">
                {(deposits?.items ?? []).map((deposit) => (
                  <tr key={deposit.id}>
                    <td className="py-3.5 text-[#b4c2e0]">{formatDateTime(deposit.createdAt)}</td>
                    <td className="font-mono font-semibold text-[#f1f5ff]">{deposit.paymentCode}</td>
                    <td className="text-right font-mono font-bold tabular-nums text-[#f1f5ff]">
                      {formatCurrency(deposit.amount)}
                      {deposit.amount !== deposit.requestedAmount && (
                        <span className="block text-[11px] font-normal text-[#9fb0d4]">
                          yêu cầu {formatCurrency(deposit.requestedAmount)}
                        </span>
                      )}
                    </td>
                    <td className="pl-4">
                      <StatusBadge tone={depositTone(deposit)} label={depositLabel(deposit)} />
                    </td>
                    <td className="text-right">
                      {deposit.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => setActiveDeposit(deposit)}
                          className="text-xs font-bold text-sky-300 hover:underline cursor-pointer"
                        >
                          Xem QR
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-sky-300/15 text-xs font-bold uppercase text-[#9fb0d4]">
                <tr>
                  <th className="py-3">Thời gian</th>
                  <th>Nội dung</th>
                  <th className="text-right">Thay đổi</th>
                  <th className="text-right">Số dư sau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-300/10">
                {(ledger?.items ?? []).map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3.5 text-[#b4c2e0]">{formatDateTime(entry.createdAt)}</td>
                    <td className="text-[#f1f5ff]">{entry.description || labelOf(WALLET_PURPOSE_LABELS, entry.purpose)}</td>
                    <td
                      className={cn(
                        'text-right font-mono font-bold tabular-nums',
                        entry.type === 'CREDIT' ? 'text-emerald-300' : 'text-rose-300'
                      )}
                    >
                      {entry.type === 'CREDIT' ? '+' : '-'}
                      {formatCurrency(entry.amount)}
                    </td>
                    <td className="text-right font-mono font-bold tabular-nums text-[#f1f5ff]">
                      {formatCurrency(entry.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4">
          <Pagination page={page} totalPages={items?.totalPages ?? 0} onChange={setPage} />
        </div>
      </section>
    </PageContainer>
  );
}
