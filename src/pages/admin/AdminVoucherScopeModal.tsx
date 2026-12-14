import { useEffect, useState } from 'react';
import {
  adminCatalogApi,
  adminCouponApi,
  adminPackageApi,
  adminSeasonApi,
} from '../../common/apis/adminApi';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import type {
  AdminProductDto,
  AdminVoucherDto,
  CouponStatsDto,
  CouponUsage,
  Package,
  Season,
} from '../../common/models/admin';
import { AdminField } from '../../components/AdminForm/AdminForm';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';

interface Props {
  voucher: AdminVoucherDto;
  onClose: () => void;
}

type ModalTab = 'stats' | 'scope';

export function AdminVoucherScopeModal({ voucher, onClose }: Props) {
  const [tab, setTab] = useState<ModalTab>('stats');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Stats & usage
  const [stats, setStats] = useState<CouponStatsDto | null>(null);
  const [usages, setUsages] = useState<CouponUsage[]>([]);
  const [usageAccountFilter, setUsageAccountFilter] = useState('');
  const [usageLoading, setUsageLoading] = useState(false);

  // Scope options + selected IDs
  const [allProducts, setAllProducts] = useState<AdminProductDto[]>([]);
  const [allSeasons, setAllSeasons] = useState<Season[]>([]);
  const [allPackages, setAllPackages] = useState<Package[]>([]);

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedSeasonIds, setSelectedSeasonIds] = useState<string[]>([]);
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);

  const [savingScope, setSavingScope] = useState<'products' | 'seasons' | 'packages' | null>(null);
  const [scopeNotice, setScopeNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminCouponApi.stats(voucher.id),
      adminCouponApi.usage({ voucherId: voucher.id }),
      adminCouponApi.products(voucher.id),
      adminCouponApi.seasons(voucher.id),
      adminCouponApi.packages(voucher.id),
      adminCatalogApi.products({ page: 1, pageSize: 100 }),
      adminSeasonApi.list(),
      adminPackageApi.list(),
    ])
      .then(([statsRes, usageRes, prodScopes, seasonScopes, pkgScopes, prodPage, seasons, pkgs]) => {
        if (cancelled) return;
        setStats(statsRes);
        setUsages(Array.isArray(usageRes) ? usageRes : []);
        setSelectedProductIds((Array.isArray(prodScopes) ? prodScopes : []).map((s) => s.productId));
        setSelectedSeasonIds((Array.isArray(seasonScopes) ? seasonScopes : []).map((s) => s.seasonId));
        setSelectedPackageIds((Array.isArray(pkgScopes) ? pkgScopes : []).map((s) => s.packageId));
        setAllProducts(prodPage.items);
        setAllSeasons(Array.isArray(seasons) ? seasons : []);
        setAllPackages(Array.isArray(pkgs) ? pkgs : []);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải thống kê / phạm vi voucher.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [voucher.id, reloadKey]);

  const filterUsage = async () => {
    setUsageLoading(true);
    setError(null);
    const trimmedAcc = usageAccountFilter.trim();
    try {
      // Theo tài liệu BE: nếu có accountId thì chỉ gửi accountId, nếu không gửi voucherId.
      const res = await adminCouponApi.usage(
        trimmedAcc ? { accountId: trimmedAcc } : { voucherId: voucher.id },
      );
      setUsages(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể lọc lịch sử sử dụng voucher.'));
    } finally {
      setUsageLoading(false);
    }
  };

  const toggleId = (list: string[], id: string, setList: (next: string[]) => void) => {
    setScopeNotice(null);
    if (list.includes(id)) {
      setList(list.filter((item) => item !== id));
    } else {
      setList([...list, id]);
    }
  };

  const saveScope = async (kind: 'products' | 'seasons' | 'packages') => {
    setSavingScope(kind);
    setError(null);
    setScopeNotice(null);
    try {
      if (kind === 'products') {
        await adminCouponApi.setProducts(voucher.id, selectedProductIds);
        setScopeNotice(
          selectedProductIds.length
            ? `Đã cập nhật ${selectedProductIds.length} sản phẩm áp dụng.`
            : 'Đã bỏ giới hạn sản phẩm (áp dụng mọi sản phẩm).',
        );
      } else if (kind === 'seasons') {
        await adminCouponApi.setSeasons(voucher.id, selectedSeasonIds);
        setScopeNotice(
          selectedSeasonIds.length
            ? `Đã cập nhật ${selectedSeasonIds.length} mùa / sự kiện.`
            : 'Đã bỏ giới hạn mùa / sự kiện.',
        );
      } else {
        await adminCouponApi.setPackages(voucher.id, selectedPackageIds);
        setScopeNotice(
          selectedPackageIds.length
            ? `Đã cập nhật ${selectedPackageIds.length} gói sản phẩm.`
            : 'Đã bỏ giới hạn gói sản phẩm.',
        );
      }
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể cập nhật phạm vi áp dụng voucher.'));
    } finally {
      setSavingScope(null);
    }
  };

  return (
    <AdminModal
      open
      title={`Phạm vi & Thống kê: ${voucher.code}`}
      description={`${voucher.name} — Thống kê và chọn phạm vi áp dụng mã giảm giá.`}
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setTab('stats')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
              tab === 'stats' ? 'bg-sky-500 text-slate-950' : 'border border-white/10 text-[#94A3B8]'
            }`}
          >
            Thống kê &amp; Lịch sử dùng
          </button>
          <button
            type="button"
            onClick={() => setTab('scope')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
              tab === 'scope' ? 'bg-sky-500 text-slate-950' : 'border border-white/10 text-[#94A3B8]'
            }`}
          >
            Phạm vi áp dụng (SP / Mùa / Gói)
          </button>
        </div>

        {error && (
          <AdminError
            message={error}
            onRetry={() => {
              setLoading(true);
              setError(null);
              setReloadKey((k) => k + 1);
            }}
          />
        )}

        {scopeNotice && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            {scopeNotice}
          </div>
        )}

        {loading ? (
          <AdminLoading />
        ) : tab === 'stats' ? (
          <div className="flex flex-col gap-4">
            {stats && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#07080D] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#566079]">Tổng lượt dùng</div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-white">
                    {stats.totalUsage}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#07080D] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#566079]">Số người dùng</div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-white">
                    {stats.uniqueUsers}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#07080D] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#566079]">Tổng giảm giá</div>
                  <div className="mt-1 font-mono text-base font-extrabold text-sky-300">
                    {formatCurrency(stats.totalDiscount)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#07080D] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#566079]">TB / lượt</div>
                  <div className="mt-1 font-mono text-base font-extrabold text-emerald-300">
                    {formatCurrency(stats.averageDiscount)}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-end gap-2">
              <AdminField
                label="Lọc theo ID tài khoản (để trống = theo mã này)"
                value={usageAccountFilter}
                onChange={(e) => setUsageAccountFilter(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void filterUsage()}
                className="flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={usageLoading}
                onClick={() => void filterUsage()}
                className="h-9"
              >
                {usageLoading ? 'Đang tải...' : 'Lọc lượt dùng'}
              </Button>
            </div>

            {usages.length === 0 ? (
              <AdminEmpty title="Chưa có lịch sử sử dụng" />
            ) : (
              <div className="max-h-64 overflow-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#07080D] text-[10px] uppercase text-[#566079]">
                    <tr>
                      <th className="px-3 py-2">Thời gian</th>
                      <th className="px-3 py-2">ID tài khoản</th>
                      <th className="px-3 py-2">ID đơn hàng</th>
                      <th className="px-3 py-2 text-right">Đã giảm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {usages.map((u) => (
                      <tr key={u.id}>
                        <td className="px-3 py-2 text-[#94A3B8]">{formatDateTime(u.usedAt)}</td>
                        <td className="px-3 py-2 font-mono text-[#DCE4F8]">{u.accountId}</td>
                        <td className="px-3 py-2 font-mono text-sky-300">{u.orderId}</td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-300">
                          {formatCurrency(u.discountAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5 text-xs">
            <p className="text-[#94A3B8]">
              Bỏ chọn tất cả và bấm Lưu để bỏ giới hạn cho nhóm tương ứng (gửi mảng rỗng).
            </p>

            {/* Products Scope */}
            <div className="rounded-xl border border-white/10 bg-[#07080D] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-bold text-white">
                  Sản phẩm ({selectedProductIds.length} đã chọn)
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingScope !== null}
                  onClick={() => void saveScope('products')}
                >
                  {savingScope === 'products' ? 'Đang lưu...' : 'Lưu SP'}
                </Button>
              </div>
              {allProducts.length === 0 ? (
                <p className="text-[#566079]">Không có sản phẩm.</p>
              ) : (
                <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {allProducts.map((product) => (
                    <label
                      key={product.id}
                      className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white/5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedProductIds.includes(product.id)}
                        onChange={() =>
                          toggleId(selectedProductIds, product.id, setSelectedProductIds)
                        }
                      />
                      <span className="truncate text-[#DCE4F8]">{product.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Seasons Scope */}
            <div className="rounded-xl border border-white/10 bg-[#07080D] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-bold text-white">
                  Mùa / Sự kiện ({selectedSeasonIds.length} đã chọn)
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingScope !== null}
                  onClick={() => void saveScope('seasons')}
                >
                  {savingScope === 'seasons' ? 'Đang lưu...' : 'Lưu Mùa'}
                </Button>
              </div>
              {allSeasons.length === 0 ? (
                <p className="text-[#566079]">Không có mùa / sự kiện.</p>
              ) : (
                <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {allSeasons.map((season) => (
                    <label
                      key={season.id}
                      className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white/5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSeasonIds.includes(season.id)}
                        onChange={() => toggleId(selectedSeasonIds, season.id, setSelectedSeasonIds)}
                      />
                      <span className="truncate text-[#DCE4F8]">{season.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Packages Scope */}
            <div className="rounded-xl border border-white/10 bg-[#07080D] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-bold text-white">
                  Gói sản phẩm ({selectedPackageIds.length} đã chọn)
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingScope !== null}
                  onClick={() => void saveScope('packages')}
                >
                  {savingScope === 'packages' ? 'Đang lưu...' : 'Lưu Gói'}
                </Button>
              </div>
              {allPackages.length === 0 ? (
                <p className="text-[#566079]">Không có gói sản phẩm.</p>
              ) : (
                <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {allPackages.map((pkg) => (
                    <label
                      key={pkg.id}
                      className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white/5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPackageIds.includes(pkg.id)}
                        onChange={() =>
                          toggleId(selectedPackageIds, pkg.id, setSelectedPackageIds)
                        }
                      />
                      <span className="truncate text-[#DCE4F8]">{pkg.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminModal>
  );
}
