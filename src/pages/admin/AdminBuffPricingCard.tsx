import { useEffect, useState } from "react";
import { adminChungSucApi } from "../../common/apis/chungSucApi";
import type { BuffPricingSettings } from "../../common/models/chungSuc";
import { getAdminErrorMessage } from "../../common/libs/adminForm";
import { Button } from "../../components/Button/Button";
import { AdminField } from "../../components/AdminForm/AdminForm";

interface Props {
  onLoaded: (settings: BuffPricingSettings) => void;
  onRepriced: () => void;
}

export function AdminBuffPricingCard({ onLoaded, onRepriced }: Props) {
  const [usdToVnd, setUsdToVnd] = useState("");
  const [commission, setCommission] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");

  useEffect(() => {
    let cancelled = false;
    adminChungSucApi
      .pricingSettings()
      .then((settings) => {
        if (cancelled) return;
        setUsdToVnd(String(settings.usdToVnd));
        setCommission(String(settings.commissionPercent));
        setLoaded(true);
        onLoaded(settings);
      })
      .catch((reason: unknown) => {
        if (!cancelled)
          setError(getAdminErrorMessage(reason, "Không thể tải cấu hình giá."));
      });
    return () => {
      cancelled = true;
    };
  }, [onLoaded]);

  const save = async () => {
    const settings = {
      usdToVnd: Number(usdToVnd),
      commissionPercent: Number(commission),
    };
    if (
      !Number.isInteger(settings.usdToVnd) ||
      settings.usdToVnd < 1000 ||
      settings.usdToVnd > 1_000_000
    ) {
      setError("Tỷ giá phải là số nguyên từ 1.000 đến 1.000.000.");
      return;
    }
    if (
      commission.trim() === "" ||
      !Number.isFinite(settings.commissionPercent) ||
      settings.commissionPercent < 0 ||
      settings.commissionPercent > 1000
    ) {
      setError("Hoa hồng phải từ 0 đến 1.000%.");
      return;
    }
    setSaving(true);
    setError("");
    setResult("");
    try {
      const saved = await adminChungSucApi.updatePricingSettings(settings);
      onLoaded(saved.settings);
      setResult(
        `Đã tính lại giá ${saved.updated} gói.` +
          (saved.unavailable.length
            ? ` Nhà cung cấp không còn bán: ${saved.unavailable.join(", ")}.`
            : ""),
      );
      onRepriced();
    } catch (reason) {
      setError(getAdminErrorMessage(reason, "Không thể lưu cấu hình giá."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-white/10 bg-[#0C101C] p-4">
      <h2 className="text-[14px] font-bold text-white">Cách tính giá bán</h2>
      <p className="mt-1 text-[12px] text-[#94A3B8]">
        Giá bán cho 1.000 lượt = giá nhập (USD) × tỷ giá × (1 + hoa hồng). Giá
        tự cập nhật mỗi giờ theo giá nhà cung cấp.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <AdminField
          label="Tỷ giá (VND cho 1 USD)"
          inputMode="numeric"
          value={usdToVnd}
          disabled={!loaded}
          onChange={(e) => setUsdToVnd(e.target.value.replace(/\D/g, ""))}
        />
        <AdminField
          label="Hoa hồng (%)"
          inputMode="decimal"
          value={commission}
          disabled={!loaded}
          onChange={(e) => setCommission(e.target.value.replace(/[^\d.]/g, ""))}
        />
        <Button
          size="sm"
          disabled={!loaded || saving}
          onClick={() => void save()}
        >
          {saving ? "Đang tính lại..." : "Lưu và tính lại giá"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12px] text-[#FF5C5C]">
          {error}
        </p>
      )}
      {result && (
        <p role="status" className="mt-2 text-[12px] text-[#7CE0A3]">
          {result}
        </p>
      )}
    </section>
  );
}
