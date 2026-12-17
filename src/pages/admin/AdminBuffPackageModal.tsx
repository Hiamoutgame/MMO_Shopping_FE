import { useEffect, useState } from "react";
import { adminChungSucApi } from "../../common/apis/chungSucApi";
import type {
  AdminCampaignDto,
  BuffPricingSettings,
  BuffType,
  ProviderServiceDto,
} from "../../common/models/chungSuc";
import { getAdminErrorMessage } from "../../common/libs/adminForm";
import {
  BUFF_TYPE_LABELS,
  estimateSellPrice,
  platformLabel,
} from "../../common/libs/chungSucRequest";
import { cn } from "../../common/libs/cn";
import { formatCurrency } from "../../common/libs/formatter";
import { Button } from "../../components/Button/Button";
import { AdminModal } from "../../components/AdminModal/AdminModal";
import {
  AdminField,
  AdminSelectField,
  AdminTextAreaField,
} from "../../components/AdminForm/AdminForm";

const DEFAULT_MAX_PER_ORDER = 10000;
// Nhóm giới thiệu của nhà cung cấp, không phải một nền tảng.
const NOT_A_PLATFORM = "dịch vụ khuyên dùng";

// Xét theo thứ tự: "Like bình luận" là lượt thích, không phải bình luận.
const TYPE_HINTS: Array<[BuffType, RegExp]> = [
  ["SHARE", /share|chia sẻ/i],
  ["LIKE", /like|cảm xúc|tim\b/i],
  ["FOLLOW", /follow|theo dõi|thành viên|sub/i],
  ["COMMENT", /comment|bình luận/i],
];

function guessBuffType(service: ProviderServiceDto): BuffType {
  return (
    TYPE_HINTS.find(([, pattern]) => pattern.test(service.category))?.[0] ??
    "VIEW"
  );
}

const numberFormat = new Intl.NumberFormat("vi-VN");

interface Props {
  campaign: AdminCampaignDto | null;
  pricing: BuffPricingSettings | null;
  onClose: () => void;
  onSaved: () => void;
}

export function AdminBuffPackageModal({
  campaign,
  pricing,
  onClose,
  onSaved,
}: Props) {
  const [services, setServices] = useState<ProviderServiceDto[] | null>(null);
  const [servicesError, setServicesError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const [platform, setPlatform] = useState(campaign?.platform ?? "tiktok");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [serviceId, setServiceId] = useState(
    campaign?.externalServiceId ?? null,
  );
  const [buffType, setBuffType] = useState<BuffType>(
    campaign?.buffType ?? "VIEW",
  );
  const [name, setName] = useState(campaign?.name ?? "");
  const [maxPerOrder, setMaxPerOrder] = useState(
    campaign ? String(campaign.maxQuantityPerOrder) : "",
  );
  const [description, setDescription] = useState(campaign?.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    adminChungSucApi
      .providerServices()
      .then((items) => {
        if (!cancelled) {
          setServices(
            items.filter(
              (item) => item.platform.toLowerCase() !== NOT_A_PLATFORM,
            ),
          );
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setServicesError(
            getAdminErrorMessage(
              reason,
              "Không thể tải danh sách dịch vụ của nhà cung cấp.",
            ),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const platforms = [
    ...new Set([
      platform,
      ...(services ?? []).map((item) => item.platform.toLowerCase()),
    ]),
  ];
  const onPlatform = (services ?? []).filter(
    (item) => item.platform.toLowerCase() === platform,
  );
  const categories = [...new Set(onPlatform.map((item) => item.category))];
  const keyword = search.trim().toLowerCase();
  const visible = onPlatform.filter(
    (item) =>
      (!category || item.category === category) &&
      (!keyword ||
        item.name.toLowerCase().includes(keyword) ||
        String(item.serviceId).includes(keyword)),
  );
  const selected = services?.find((item) => item.serviceId === serviceId);

  const changePlatform = (value: string) => {
    setPlatform(value);
    setCategory("");
    setServiceId(null);
  };

  const chooseService = (service: ProviderServiceDto) => {
    setServiceId(service.serviceId);
    setBuffType(guessBuffType(service));
    setMaxPerOrder(
      String(
        Math.max(service.min, Math.min(service.max, DEFAULT_MAX_PER_ORDER)),
      ),
    );
  };

  const validate = (): string => {
    if (!serviceId) return "Vui lòng chọn một dịch vụ trong danh sách.";
    if (!name.trim()) return "Vui lòng nhập tên gói buff.";
    const max = Number(maxPerOrder);
    if (!Number.isInteger(max) || max < 1)
      return "Số lượng tối đa phải là số nguyên lớn hơn 0.";
    if (selected && (max < selected.min || max > selected.max)) {
      return `Số lượng tối đa phải từ ${numberFormat.format(selected.min)} đến ${numberFormat.format(selected.max)}.`;
    }
    return "";
  };

  const save = async () => {
    const invalid = validate();
    setError(invalid);
    if (invalid || !serviceId) return;

    const max = Number(maxPerOrder);
    const common = {
      name: name.trim(),
      description: description.trim(),
      buffType,
      platform,
    };
    setSaving(true);
    try {
      if (campaign) {
        // Chỉ gửi phần đổi: gửi dịch vụ hoặc giới hạn khiến BE phải hỏi lại nhà cung cấp.
        await adminChungSucApi.updateCampaign(campaign.id, {
          ...common,
          ...(serviceId !== campaign.externalServiceId
            ? { externalServiceId: serviceId }
            : {}),
          ...(max !== campaign.maxQuantityPerOrder
            ? { maxQuantityPerOrder: max }
            : {}),
        });
      } else {
        await adminChungSucApi.createCampaign({
          ...common,
          externalServiceId: serviceId,
          maxQuantityPerOrder: max,
        });
      }
      onSaved();
    } catch (reason) {
      setError(getAdminErrorMessage(reason, "Không thể lưu gói buff."));
      setSaving(false);
    }
  };

  return (
    <AdminModal
      open
      title={campaign ? "Sửa gói buff" : "Thêm gói buff"}
      description="Chọn dịch vụ của nhà cung cấp, rồi đặt tên và giá bán cho khách."
      onClose={onClose}
      footer={
        <>
          {error && (
            <p
              className="mr-auto self-center text-[13px] text-[#FF5C5C]"
              role="alert"
            >
              {error}
            </p>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={saving}
          >
            Hủy
          </Button>
          <Button size="sm" onClick={() => void save()} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu gói"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <AdminSelectField
          label="Nền tảng"
          value={platform}
          onChange={(e) => changePlatform(e.target.value)}
          options={platforms.map((value) => ({
            value,
            label:
              services?.find((item) => item.platform.toLowerCase() === value)
                ?.platform ?? platformLabel(value),
          }))}
        />
        <AdminSelectField
          label="Nhóm dịch vụ"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={[
            { label: "Tất cả nhóm", value: "" },
            ...categories.map((value) => ({ label: value, value })),
          ]}
        />
        <AdminField
          className="md:col-span-2"
          label="Tìm dịch vụ"
          placeholder="Nhập tên hoặc mã dịch vụ"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="md:col-span-2">
          <div
            role="radiogroup"
            aria-label="Dịch vụ của nhà cung cấp"
            className="max-h-64 overflow-y-auto rounded-[10px] border border-white/10 bg-[#07080D]"
          >
            {servicesError ? (
              <div className="flex flex-col items-start gap-2 p-4 text-[13px] text-[#FF5C5C]">
                <p role="alert">{servicesError}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setServicesError("");
                    setAttempt((value) => value + 1);
                  }}
                >
                  Thử lại
                </Button>
              </div>
            ) : !services ? (
              <p className="p-4 text-[13px] text-[#94A3B8]">
                Đang tải dịch vụ...
              </p>
            ) : visible.length === 0 ? (
              <p className="p-4 text-[13px] text-[#94A3B8]">
                Không có dịch vụ phù hợp.
              </p>
            ) : (
              visible.map((item) => (
                <label
                  key={item.serviceId}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 border-b border-white/5 px-3 py-2.5 last:border-b-0 hover:bg-white/[0.03]",
                    item.serviceId === serviceId && "bg-[#0EA5FF]/10",
                  )}
                >
                  <input
                    type="radio"
                    name="provider-service"
                    className="mt-1"
                    checked={item.serviceId === serviceId}
                    onChange={() => chooseService(item)}
                  />
                  <span className="min-w-0">
                    <span className="block break-words text-[13px] text-[#DCE4F8]">
                      {item.name}
                    </span>
                    <span className="block text-[12px] text-[#94A3B8]">
                      Mã {item.serviceId} · Giá nhập {item.rate} USD
                      {pricing &&
                        ` · Bán ${formatCurrency(estimateSellPrice(item.rate, pricing))}`}{" "}
                      · Từ {numberFormat.format(item.min)} đến{" "}
                      {numberFormat.format(item.max)}
                    </span>
                  </span>
                </label>
              ))
            )}
          </div>
          <p className="mt-1.5 text-[12px] text-[#94A3B8]">
            {selected
              ? `Đang chọn mã ${selected.serviceId}.`
              : serviceId
                ? `Đang dùng mã ${serviceId}.`
                : "Chưa chọn dịch vụ."}
          </p>
        </div>

        <AdminField
          label="Tên gói hiển thị cho khách"
          placeholder="Ví dụ: Tăng lượt xem TikTok"
          maxLength={255}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <AdminSelectField
          label="Loại tương tác"
          value={buffType}
          onChange={(e) => setBuffType(e.target.value as BuffType)}
          options={Object.entries(BUFF_TYPE_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <div>
          <p className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
            Giá bán cho 1.000 lượt
          </p>
          <p className="mt-2 text-[14px] font-bold text-white">
            {selected && pricing
              ? formatCurrency(estimateSellPrice(selected.rate, pricing))
              : campaign?.pricePerThousand
                ? formatCurrency(campaign.pricePerThousand)
                : "Chọn dịch vụ để xem giá"}
          </p>
          {selected && pricing && (
            <p className="mt-1 text-[12px] text-[#94A3B8]">
              {selected.rate} USD × {numberFormat.format(pricing.usdToVnd)} × (1
              + {pricing.commissionPercent}%). Đổi hoa hồng ở khung Cách tính
              giá bán.
            </p>
          )}
        </div>
        <AdminField
          label="Số lượng tối đa mỗi đơn"
          type="number"
          min={1}
          value={maxPerOrder}
          onChange={(e) => setMaxPerOrder(e.target.value)}
        />
        <AdminTextAreaField
          className="md:col-span-2"
          label="Mô tả"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
    </AdminModal>
  );
}
