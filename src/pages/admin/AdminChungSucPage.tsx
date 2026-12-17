import { useCallback, useEffect, useState } from "react";
import { adminChungSucApi } from "../../common/apis/chungSucApi";
import type {
  AdminCampaignDto,
  BuffPricingSettings,
  CampaignLifecycleAction,
  CampaignStatus,
} from "../../common/models/chungSuc";
import { getAdminErrorMessage } from "../../common/libs/adminForm";
import { formatCurrency } from "../../common/libs/formatter";
import {
  BUFF_TYPE_LABELS,
  platformLabel,
} from "../../common/libs/chungSucRequest";
import { campaignStatusTone } from "../../common/libs/adminStatus";
import { CAMPAIGN_STATUS_LABELS, labelOf } from "../../common/libs/labels";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";
import {
  AdminEmpty,
  AdminError,
  AdminLoading,
} from "../../components/AdminState/AdminState";
import { Button } from "../../components/Button/Button";
import { useAdminRequestState } from "../../hooks/useAdminRequestState";
import { AdminBuffPackageModal } from "./AdminBuffPackageModal";
import { AdminBuffPricingCard } from "./AdminBuffPricingCard";
import { AdminChungSucRequestsModal } from "./AdminChungSucRequestsModal";

// Khớp với bảng chuyển trạng thái của BE (buff-tuong-tac.service.ts).
const SALE_ACTIONS: Array<{
  action: CampaignLifecycleAction;
  label: string;
  from: CampaignStatus[];
}> = [
  {
    action: "activate",
    label: "Bật bán",
    from: ["DRAFT", "UPCOMING", "PAUSED"],
  },
  { action: "pause", label: "Tắt bán", from: ["UPCOMING", "ACTIVE"] },
];

const numberFormat = new Intl.NumberFormat("vi-VN");

export default function AdminChungSucPage() {
  const [campaigns, setCampaigns] = useState<AdminCampaignDto[]>([]);
  const { loading, setLoading, error, setError, reloadKey, reload } =
    useAdminRequestState();

  const [editing, setEditing] = useState<AdminCampaignDto | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminCampaignDto | null>(null);
  const [viewingRequests, setViewingRequests] =
    useState<AdminCampaignDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [pricing, setPricing] = useState<BuffPricingSettings | null>(null);
  const onPricingLoaded = useCallback(
    (settings: BuffPricingSettings) => setPricing(settings),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    adminChungSucApi
      .campaigns()
      .then((items) => {
        if (!cancelled) {
          setCampaigns(items);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(
            getAdminErrorMessage(err, "Không thể tải danh sách gói buff."),
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, setError, setLoading]);

  const runLifecycle = async (
    campaign: AdminCampaignDto,
    action: CampaignLifecycleAction,
  ) => {
    setBusyId(campaign.id);
    try {
      await adminChungSucApi.runLifecycle(campaign.id, action);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, "Không thể đổi trạng thái gói buff."));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminChungSucApi.deleteCampaign(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, "Không thể xóa gói buff."));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">
            Buff tương tác
          </h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Chọn dịch vụ của nhà cung cấp, giá bán tự tính theo hoa hồng, rồi
            bật bán cho khách.
          </p>
        </div>
        <Button size="sm" onClick={() => setEditing("new")}>
          Thêm gói buff
        </Button>
      </header>

      <AdminBuffPricingCard onLoaded={onPricingLoaded} onRepriced={reload} />

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : campaigns.length === 0 ? (
        <AdminEmpty
          title="Chưa có gói buff"
          description="Bấm Thêm gói buff để chọn dịch vụ và đặt giá bán."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[920px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Gói buff</th>
                <th className="px-4 py-3 font-semibold">Nền tảng</th>
                <th className="px-4 py-3 font-semibold">Mã dịch vụ</th>
                <th className="px-4 py-3 text-right font-semibold">
                  Giá bán / 1.000 lượt
                </th>
                <th className="px-4 py-3 text-right font-semibold">
                  Số lượng mỗi đơn
                </th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {campaigns.map((campaign) => (
                <tr key={campaign.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="text-[#DCE4F8]">{campaign.name}</div>
                    <div className="text-[12px] text-[#94A3B8]">
                      {BUFF_TYPE_LABELS[campaign.buffType]}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {platformLabel(campaign.platform)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[#DCE4F8]">
                    {campaign.externalServiceId ?? (
                      <span className="text-[#FF5C5C]">Chưa chọn</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#DCE4F8]">
                    {campaign.pricePerThousand ? (
                      formatCurrency(campaign.pricePerThousand)
                    ) : (
                      <span className="text-[#FF5C5C]">Chưa đặt giá</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#DCE4F8]">
                    {numberFormat.format(campaign.externalMinQuantity ?? 1)} –{" "}
                    {numberFormat.format(campaign.maxQuantityPerOrder)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={campaignStatusTone(campaign.status)}
                      label={labelOf(CAMPAIGN_STATUS_LABELS, campaign.status)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-3">
                      {SALE_ACTIONS.filter((item) =>
                        item.from.includes(campaign.status),
                      ).map((item) => (
                        <button
                          key={item.action}
                          type="button"
                          disabled={
                            busyId === campaign.id ||
                            (item.action === "activate" &&
                              (!campaign.externalServiceId ||
                                !campaign.pricePerThousand))
                          }
                          onClick={() =>
                            void runLifecycle(campaign, item.action)
                          }
                          className="text-[12px] font-bold text-[#0EA5FF] hover:underline disabled:opacity-50"
                        >
                          {item.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setViewingRequests(campaign)}
                        className="text-[12px] font-bold text-[#DCE4F8] hover:underline"
                      >
                        Đơn buff
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(campaign)}
                        className="text-[12px] font-bold text-[#35FFB1] hover:underline"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(campaign)}
                        className="text-[12px] font-bold text-[#FF5C5C] hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <AdminBuffPackageModal
          campaign={editing === "new" ? null : editing}
          pricing={pricing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {viewingRequests && (
        <AdminChungSucRequestsModal
          key={viewingRequests.id}
          campaign={viewingRequests}
          onClose={() => setViewingRequests(null)}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa gói buff"
        description={`Xóa gói buff ${deleting?.name}?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
