import { useEffect, useState } from 'react';
import { adminSeasonApi } from '../../common/apis/adminApi';
import {
  fromDateTimeLocal,
  getAdminErrorMessage,
  optionalString,
  parseJsonRecord,
  stringifyJson,
  toDateTimeLocal,
} from '../../common/libs/adminForm';
import { campaignStatusTone } from '../../common/libs/adminStatus';
import { formatDateTime } from '../../common/libs/formatter';
import { labelOf, SEASON_STATUS_LABELS } from '../../common/libs/labels';
import type { Season, SeasonStatus } from '../../common/models/admin';
import {
  AdminDetailGrid,
  AdminField,
  AdminSelectField,
  AdminTextAreaField,
} from '../../components/AdminForm/AdminForm';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const SEASON_STATUSES: SeasonStatus[] = [
  'DRAFT',
  'UPCOMING',
  'ACTIVE',
  'PAUSED',
  'ENDED',
  'ARCHIVED',
];

interface SeasonFormState {
  name: string;
  slug: string;
  startDate: string;
  endDate: string;
  description: string;
  bannerUrl: string;
  status: SeasonStatus;
  metadata: string;
}

const emptyForm: SeasonFormState = {
  name: '',
  slug: '',
  startDate: '',
  endDate: '',
  description: '',
  bannerUrl: '',
  status: 'DRAFT',
  metadata: '',
};

function toForm(season: Season): SeasonFormState {
  return {
    name: season.name,
    slug: season.slug,
    startDate: toDateTimeLocal(season.startDate),
    endDate: toDateTimeLocal(season.endDate),
    description: season.description || '',
    bannerUrl: season.bannerUrl || '',
    status: season.status,
    metadata: stringifyJson(season.metadata),
  };
}

export default function AdminSeasonsPage() {
  const [seasons, setSeasons] = useState<Season[]>([]);
  const { loading, setLoading, error, setError, reloadKey, reload } = useAdminRequestState();

  const [selected, setSelected] = useState<Season | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [form, setForm] = useState<SeasonFormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<Season | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminSeasonApi
      .list()
      .then((res) => {
        if (cancelled) return;
        setSeasons(Array.isArray(res) ? res : []);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách mùa / sự kiện.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, setError, setLoading]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setFormError(null);
    setModalMode('create');
  };

  const openSeason = async (season: Season, mode: 'detail' | 'edit') => {
    setSelected(season);
    setForm(toForm(season));
    setFormError(null);
    setModalMode(mode);
    try {
      const detail = await adminSeasonApi.detail(season.id);
      setSelected(detail);
      setForm(toForm(detail));
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể tải chi tiết mùa / sự kiện.'));
    }
  };

  const saveSeason = async () => {
    if (!modalMode) return;
    setFormError(null);

    if (!form.name.trim()) {
      setFormError('Vui lòng nhập tên mùa / sự kiện.');
      return;
    }
    if (modalMode === 'create' && !form.slug.trim()) {
      setFormError('Vui lòng nhập slug.');
      return;
    }
    if (!form.startDate || !form.endDate) {
      setFormError('Vui lòng chọn ngày bắt đầu và kết thúc.');
      return;
    }
    if (new Date(form.startDate) >= new Date(form.endDate)) {
      setFormError('Ngày bắt đầu phải trước ngày kết thúc.');
      return;
    }

    let metadata: Record<string, unknown> | undefined;
    try {
      metadata = parseJsonRecord(form.metadata, 'Metadata');
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Metadata phải là JSON object hợp lệ.'));
      return;
    }

    const basePayload = {
      name: form.name.trim(),
      startDate: fromDateTimeLocal(form.startDate) || form.startDate,
      endDate: fromDateTimeLocal(form.endDate) || form.endDate,
      description: optionalString(form.description),
      bannerUrl: optionalString(form.bannerUrl),
      status: form.status,
      metadata,
    };

    setSaving(true);
    try {
      if (modalMode === 'create') {
        await adminSeasonApi.create({ ...basePayload, slug: form.slug.trim() });
      } else if (modalMode === 'edit' && selected) {
        // PATCH không gửi slug theo quy tắc BE.
        await adminSeasonApi.update(selected.id, basePayload);
      }
      setModalMode(null);
      reload();
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể lưu mùa / sự kiện.'));
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (season: Season, action: 'activate' | 'pause' | 'end' | 'archive') => {
    setBusyId(season.id);
    setError(null);
    try {
      await adminSeasonApi[action](season.id);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể chuyển trạng thái mùa / sự kiện.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminSeasonApi.remove(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa mùa / sự kiện.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Mùa / Sự kiện</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Quản lý mùa sự kiện, thời gian hiệu lực và vòng đời hiển thị.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Tạo mùa mới
        </Button>
      </header>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : seasons.length === 0 ? (
        <AdminEmpty title="Chưa có mùa / sự kiện nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[900px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tên / Slug</th>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {seasons.map((season) => (
                <tr key={season.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#DCE4F8]">{season.name}</div>
                    <div className="font-mono text-[11px] text-[#566079]">{season.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {formatDateTime(season.startDate)} → {formatDateTime(season.endDate)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={campaignStatusTone(season.status)} label={labelOf(SEASON_STATUS_LABELS, season.status)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2.5">
                      <button
                        type="button"
                        disabled={busyId === season.id}
                        onClick={() => void runAction(season, 'activate')}
                        className="text-[12px] font-bold text-[#0EA5FF] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Kích hoạt
                      </button>
                      <button
                        type="button"
                        disabled={busyId === season.id}
                        onClick={() => void runAction(season, 'pause')}
                        className="text-[12px] font-bold text-amber-300 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Tạm dừng
                      </button>
                      <button
                        type="button"
                        disabled={busyId === season.id}
                        onClick={() => void runAction(season, 'end')}
                        className="text-[12px] font-bold text-[#94A3B8] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Kết thúc
                      </button>
                      <button
                        type="button"
                        disabled={busyId === season.id}
                        onClick={() => void runAction(season, 'archive')}
                        className="text-[12px] font-bold text-purple-300 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Lưu trữ
                      </button>
                      <button
                        type="button"
                        onClick={() => void openSeason(season, 'detail')}
                        className="text-[12px] font-bold text-[#DCE4F8] hover:underline cursor-pointer"
                      >
                        Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => void openSeason(season, 'edit')}
                        className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(season)}
                        className="text-[12px] font-bold text-[#FF5C5C] hover:underline cursor-pointer"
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

      <AdminModal
        open={modalMode !== null}
        title={
          modalMode === 'create'
            ? 'Tạo mùa / sự kiện'
            : modalMode === 'edit'
              ? `Sửa mùa: ${selected?.name}`
              : `Chi tiết mùa: ${selected?.name}`
        }
        onClose={() => {
          if (!saving) setModalMode(null);
        }}
        footer={
          modalMode === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveSeason()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {formError && (
          <p role="alert" className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">
            {formError}
          </p>
        )}

        {modalMode === 'detail' && selected ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: selected.id },
              { label: 'Tên', value: selected.name },
              { label: 'Slug', value: selected.slug },
              { label: 'Trạng thái', value: labelOf(SEASON_STATUS_LABELS, selected.status) },
              { label: 'Bắt đầu', value: formatDateTime(selected.startDate) },
              { label: 'Kết thúc', value: formatDateTime(selected.endDate) },
              { label: 'Ảnh bìa (URL)', value: selected.bannerUrl },
              { label: 'Mô tả', value: selected.description },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AdminField
              label="Tên mùa / sự kiện"
              value={form.name}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            {modalMode === 'create' && (
              <AdminField
                label="Slug (không sửa được sau khi tạo)"
                value={form.slug}
                disabled={saving}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              />
            )}
            <AdminField
              label="Bắt đầu"
              type="datetime-local"
              value={form.startDate}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
            />
            <AdminField
              label="Kết thúc"
              type="datetime-local"
              value={form.endDate}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
            />
            <AdminSelectField
              label="Trạng thái"
              value={form.status}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as SeasonStatus }))}
              options={SEASON_STATUSES.map((s) => ({ label: labelOf(SEASON_STATUS_LABELS, s), value: s }))}
            />
            <AdminField
              label="URL ảnh bìa (tùy chọn)"
              value={form.bannerUrl}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, bannerUrl: e.target.value }))}
            />
            <AdminTextAreaField
              className="md:col-span-2"
              label="Mô tả (tùy chọn)"
              value={form.description}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <AdminTextAreaField
              className="md:col-span-2"
              label="Dữ liệu bổ sung (JSON object, tùy chọn)"
              value={form.metadata}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, metadata: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa mùa / sự kiện"
        description={`Xác nhận xóa mùa "${deleting?.name}"?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
