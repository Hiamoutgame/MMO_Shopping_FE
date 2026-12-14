import { useEffect, useState } from 'react';
import { adminIntegrationApi } from '../../common/apis/adminApi';
import {
  getAdminErrorMessage,
  optionalString,
  parseJsonRecord,
  stringifyJson,
} from '../../common/libs/adminForm';
import { booleanTone } from '../../common/libs/adminStatus';
import { INTEGRATION_AUTH_TYPE_LABELS, labelOf } from '../../common/libs/labels';
import { formatDateTime } from '../../common/libs/formatter';
import type {
  IntegrationAuthType,
  IntegrationEndpoint,
  IntegrationTestResult,
} from '../../common/models/admin';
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
import { Pagination } from '../../components/Pagination/Pagination';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const AUTH_TYPES: IntegrationAuthType[] = ['NONE', 'API_KEY', 'BEARER_TOKEN', 'HMAC'];

interface EndpointFormState {
  code: string;
  name: string;
  baseUrl: string;
  authType: IntegrationAuthType;
  timeoutMs: string;
  priority: string;
  active: boolean;
  submitPath: string;
  callbackPath: string;
  metadata: string;
  // Credentials chỉ dùng lúc tạo mới hoặc xoay credentials
  apiKey: string;
  headerName: string;
  token: string;
  secret: string;
}

const emptyForm: EndpointFormState = {
  code: '',
  name: '',
  baseUrl: '',
  authType: 'API_KEY',
  timeoutMs: '10000',
  priority: '0',
  active: true,
  submitPath: '',
  callbackPath: '',
  metadata: '',
  apiKey: '',
  headerName: 'X-Api-Key',
  token: '',
  secret: '',
};

function toForm(ep: IntegrationEndpoint): EndpointFormState {
  return {
    code: ep.code,
    name: ep.name,
    baseUrl: ep.baseUrl,
    authType: ep.authType,
    timeoutMs: String(ep.timeoutMs),
    priority: String(ep.priority),
    active: ep.active,
    submitPath: ep.submitPath || '',
    callbackPath: ep.callbackPath || '',
    metadata: stringifyJson(ep.metadata),
    apiKey: '',
    headerName: 'X-Api-Key',
    token: '',
    secret: '',
  };
}

function buildCredentials(form: EndpointFormState): Record<string, unknown> | undefined {
  if (form.authType === 'NONE') return undefined;
  if (form.authType === 'API_KEY') {
    const key = form.apiKey.trim();
    if (!key) return undefined;
    return {
      apiKey: key,
      ...(form.headerName.trim() ? { headerName: form.headerName.trim() } : {}),
    };
  }
  if (form.authType === 'BEARER_TOKEN') {
    return form.token.trim() ? { token: form.token.trim() } : undefined;
  }
  if (form.authType === 'HMAC') {
    return form.secret.trim() ? { secret: form.secret.trim() } : undefined;
  }
  return undefined;
}

export default function AdminIntegrationsPage() {
  const [endpoints, setEndpoints] = useState<IntegrationEndpoint[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');

  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<IntegrationEndpoint | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | 'rotate' | 'test' | null>(
    null,
  );
  const [form, setForm] = useState<EndpointFormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<IntegrationEndpoint | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Test endpoint state
  const [samplePayload, setSamplePayload] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<IntegrationTestResult | null>(null);
  const [testConfirmOpen, setTestConfirmOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminIntegrationApi
      .list({
        page,
        pageSize: PAGE_SIZE,
        active: activeFilter === '' ? undefined : activeFilter === 'true',
      })
      .then((res) => {
        if (cancelled) return;
        setEndpoints(res.items);
        setTotalPages(res.totalPages);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách kết nối tool ngoài.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, activeFilter, reloadKey, setError, setLoading]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setFormError(null);
    setModalMode('create');
  };

  const openEndpoint = async (
    ep: IntegrationEndpoint,
    mode: 'detail' | 'edit' | 'rotate' | 'test',
  ) => {
    setSelected(ep);
    setForm(toForm(ep));
    setFormError(null);
    setTestResult(null);
    setTestConfirmOpen(false);
    setSamplePayload('');
    setModalMode(mode);
    try {
      const res = await adminIntegrationApi.detail(ep.id);
      setSelected(res.integrationEndpoint);
      if (mode !== 'rotate' && mode !== 'test') {
        setForm(toForm(res.integrationEndpoint));
      }
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể tải chi tiết endpoint.'));
    }
  };

  const saveForm = async () => {
    if (!modalMode) return;
    setFormError(null);

    const timeoutMs = Number(form.timeoutMs);
    const priority = Number(form.priority);
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1) {
      setFormError('Thời gian chờ phải là số nguyên >= 1.');
      return;
    }
    if (!Number.isInteger(priority) || priority < 0) {
      setFormError('Độ ưu tiên phải là số nguyên >= 0.');
      return;
    }

    let metadata: Record<string, unknown> | undefined;
    try {
      metadata = parseJsonRecord(form.metadata, 'Dữ liệu bổ sung');
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Dữ liệu bổ sung phải là JSON object hợp lệ.'));
      return;
    }

    setSaving(true);
    try {
      if (modalMode === 'create') {
        await adminIntegrationApi.create({
          code: form.code.trim(),
          name: form.name.trim(),
          baseUrl: form.baseUrl.trim(),
          authType: form.authType,
          timeoutMs,
          priority,
          active: form.active,
          submitPath: optionalString(form.submitPath),
          callbackPath: optionalString(form.callbackPath),
          credentials: buildCredentials(form),
          metadata,
        });
      } else if (modalMode === 'edit' && selected) {
        await adminIntegrationApi.update(selected.id, {
          name: form.name.trim(),
          baseUrl: form.baseUrl.trim(),
          authType: form.authType,
          timeoutMs,
          priority,
          active: form.active,
          submitPath: optionalString(form.submitPath),
          callbackPath: optionalString(form.callbackPath),
          metadata,
        });
      } else if (modalMode === 'rotate' && selected) {
        const creds = buildCredentials({ ...form, authType: selected.authType });
        if (!creds) {
          setFormError('Vui lòng nhập đầy đủ thông tin xác thực mới cho phương thức hiện tại.');
          setSaving(false);
          return;
        }
        await adminIntegrationApi.rotateCredentials(selected.id, creds);
      }
      setModalMode(null);
      reload();
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể lưu endpoint.'));
    } finally {
      setSaving(false);
    }
  };

  const runTest = async () => {
    if (!selected) return;
    setFormError(null);
    let parsedPayload: Record<string, unknown> | undefined;
    try {
      parsedPayload = parseJsonRecord(samplePayload, 'Dữ liệu kiểm tra');
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Dữ liệu kiểm tra phải là JSON object hợp lệ.'));
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await adminIntegrationApi.test(selected.id, parsedPayload, selected.timeoutMs);
      setTestResult(res.testResult);
      setTestConfirmOpen(false);
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể gửi kiểm tra tới điểm kết nối.'));
    } finally {
      setTesting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminIntegrationApi.remove(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa endpoint.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const activeAuthType = modalMode === 'rotate' && selected ? selected.authType : form.authType;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Kết nối công cụ ngoài</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Cấu hình điểm kết nối, xoay khóa bảo mật (không lưu hay trả khóa ra trình duyệt) và kiểm tra kết nối.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Thêm kết nối
        </Button>
      </header>

      <section className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4">
        <AdminSelectField
          label="Trạng thái hoạt động"
          value={activeFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setActiveFilter(e.target.value as '' | 'true' | 'false');
          }}
          options={[
            { label: 'Tất cả', value: '' },
            { label: 'Đang bật', value: 'true' },
            { label: 'Đang tắt', value: 'false' },
          ]}
          className="min-w-64"
        />
      </section>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : endpoints.length === 0 ? (
        <AdminEmpty title="Chưa có điểm kết nối nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[960px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã / Tên</th>
                <th className="px-4 py-3 font-semibold">URL gốc</th>
                <th className="px-4 py-3 font-semibold">Xác thực / Khóa</th>
                <th className="px-4 py-3 font-semibold">Thời gian chờ / Ưu tiên</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {endpoints.map((ep) => (
                <tr key={ep.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#DCE4F8]">{ep.name}</div>
                    <div className="font-mono text-[11px] text-[#566079]">{ep.code}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#94A3B8]">
                    <div>{ep.baseUrl}</div>
                    <div className="text-[11px] text-[#566079]">{ep.submitPath}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-mono text-[#DCE4F8]">
                      {labelOf(INTEGRATION_AUTH_TYPE_LABELS, ep.authType)} (v{ep.secretKeyVersion})
                    </div>
                    <div className={ep.credentialsConfigured ? 'text-emerald-300' : 'text-[#566079]'}>
                      {ep.credentialsConfigured ? 'Đã cấu hình' : 'Chưa cấu hình'}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#94A3B8]">
                    {ep.timeoutMs}ms · P{ep.priority}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={booleanTone(ep.active)}
                      label={ep.active ? 'Đang bật' : 'Đang tắt'}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => void openEndpoint(ep, 'detail')}
                        className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                      >
                        Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => void openEndpoint(ep, 'edit')}
                        className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      {ep.authType !== 'NONE' && (
                        <button
                          type="button"
                          onClick={() => void openEndpoint(ep, 'rotate')}
                          className="text-[12px] font-bold text-amber-300 hover:underline cursor-pointer"
                        >
                          Xoay key
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void openEndpoint(ep, 'test')}
                        className="text-[12px] font-bold text-purple-300 hover:underline cursor-pointer"
                      >
                        Kiểm tra
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(ep)}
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

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={(next) => {
          if (next === page) return;
          beginRequest();
          setPage(next);
        }}
      />

      <AdminModal
        open={modalMode !== null}
        title={
          modalMode === 'create'
            ? 'Thêm điểm kết nối'
            : modalMode === 'edit'
              ? `Sửa điểm kết nối: ${selected?.code}`
              : modalMode === 'rotate'
                ? `Xoay khóa xác thực: ${selected?.code}`
                : modalMode === 'test'
                  ? `Kiểm tra kết nối: ${selected?.code}`
                  : `Chi tiết kết nối: ${selected?.code}`
        }
        onClose={() => {
          if (!saving && !testing) setModalMode(null);
        }}
        footer={
          modalMode === 'detail' || modalMode === 'test' ? undefined : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setModalMode(null)}
                disabled={saving}
              >
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveForm()} disabled={saving}>
                {saving ? 'Đang lưu...' : modalMode === 'rotate' ? 'Xoay khóa' : 'Lưu'}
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
              { label: 'Mã', value: selected.code },
              { label: 'Tên', value: selected.name },
              { label: 'URL gốc', value: selected.baseUrl },
              { label: 'Đường dẫn gửi đơn', value: selected.submitPath },
              { label: 'Đường dẫn nhận phản hồi', value: selected.callbackPath },
              { label: 'Xác thực', value: labelOf(INTEGRATION_AUTH_TYPE_LABELS, selected.authType) },
              {
                label: 'Khóa xác thực',
                value: `${selected.credentialsConfigured ? 'Đã cấu hình' : 'Chưa cấu hình'} (v${selected.secretKeyVersion})`,
              },
              { label: 'Thời gian chờ (ms)', value: selected.timeoutMs },
              { label: 'Độ ưu tiên', value: selected.priority },
              { label: 'Đang bật', value: selected.active ? 'Có' : 'Không' },
              { label: 'Cập nhật lúc', value: formatDateTime(selected.updatedAt) },
              {
                label: 'Dữ liệu bổ sung',
                value: selected.metadata ? JSON.stringify(selected.metadata, null, 2) : null,
              },
            ]}
          />
        ) : modalMode === 'test' && selected ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
              Cảnh báo: Thao tác này sẽ gửi một yêu cầu thật tới công cụ ngoài ({selected.baseUrl}
              {selected.submitPath}). Thời gian chờ tối đa {Math.max(10000, selected.timeoutMs + 3000)}ms.
            </div>
            <AdminTextAreaField
              label="Dữ liệu kiểm tra (JSON object, không bắt buộc)"
              value={samplePayload}
              disabled={testing}
              placeholder='{"ping": true}'
              onChange={(e) => setSamplePayload(e.target.value)}
            />
            {testResult && (
              <div
                className={`rounded-xl border p-4 text-xs ${
                  testResult.ok
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                    : 'border-rose-400/35 bg-rose-500/10 text-rose-100'
                }`}
              >
                <div className="font-bold">
                  Kết quả: {testResult.ok ? 'Thành công' : 'Thất bại'}
                </div>
                <div className="mt-1 font-mono">
                  Mã phản hồi: {testResult.statusCode ?? 'Không có'} · Độ trễ: {testResult.latencyMs}ms
                </div>
                {testResult.error && <div className="mt-1 text-rose-200">Lỗi: {testResult.error}</div>}
              </div>
            )}
            {!testConfirmOpen ? (
              <div className="flex justify-end">
                <Button size="sm" onClick={() => setTestConfirmOpen(true)} disabled={testing}>
                  Chuẩn bị gửi kiểm tra thật
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/35 bg-[#07080D] p-3 text-xs">
                <span className="text-white">Xác nhận gửi yêu cầu thật tới điểm kết nối này?</span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={testing}
                    onClick={() => setTestConfirmOpen(false)}
                  >
                    Hủy
                  </Button>
                  <Button size="sm" disabled={testing} onClick={() => void runTest()}>
                    {testing ? 'Đang kiểm tra...' : 'Chạy kiểm tra ngay'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {modalMode !== 'rotate' && (
              <>
                {modalMode === 'create' && (
                  <AdminField
                    label="Mã (không sửa được sau khi tạo)"
                    value={form.code}
                    disabled={saving}
                    onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  />
                )}
                <AdminField
                  label="Tên hiển thị"
                  value={form.name}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
                <AdminField
                  label="URL gốc"
                  value={form.baseUrl}
                  disabled={saving}
                  placeholder="https://tool.example.com"
                  onChange={(e) => setForm((f) => ({ ...f, baseUrl: e.target.value }))}
                />
                <AdminSelectField
                  label="Phương thức xác thực"
                  value={form.authType}
                  disabled={saving}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, authType: e.target.value as IntegrationAuthType }))
                  }
                  options={AUTH_TYPES.map((t) => ({ label: labelOf(INTEGRATION_AUTH_TYPE_LABELS, t), value: t }))}
                />
                <AdminField
                  label="Thời gian chờ (ms, >= 1)"
                  type="number"
                  min={1}
                  value={form.timeoutMs}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, timeoutMs: e.target.value }))}
                />
                <AdminField
                  label="Độ ưu tiên (>= 0)"
                  type="number"
                  min={0}
                  value={form.priority}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                />
                <AdminField
                  label="Đường dẫn gửi đơn (không bắt buộc)"
                  value={form.submitPath}
                  disabled={saving}
                  placeholder="/api/orders"
                  onChange={(e) => setForm((f) => ({ ...f, submitPath: e.target.value }))}
                />
                <AdminField
                  label="Đường dẫn nhận phản hồi (không bắt buộc)"
                  value={form.callbackPath}
                  disabled={saving}
                  placeholder="/webhooks/tool"
                  onChange={(e) => setForm((f) => ({ ...f, callbackPath: e.target.value }))}
                />
                <label className="flex items-center gap-2 pt-2 text-[13px] text-[#DCE4F8] md:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.active}
                    disabled={saving}
                    onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  />
                  Đang bật
                </label>
                <AdminTextAreaField
                  className="md:col-span-2"
                  label="Dữ liệu bổ sung (JSON object, không bắt buộc)"
                  value={form.metadata}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, metadata: e.target.value }))}
                />
              </>
            )}

            {(modalMode === 'create' || modalMode === 'rotate') && activeAuthType === 'API_KEY' && (
              <>
                <AdminField
                  label="Khóa API"
                  type="password"
                  value={form.apiKey}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
                />
                <AdminField
                  label="Tên header (mặc định X-Api-Key)"
                  value={form.headerName}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, headerName: e.target.value }))}
                />
              </>
            )}
            {(modalMode === 'create' || modalMode === 'rotate') &&
              activeAuthType === 'BEARER_TOKEN' && (
                <AdminField
                  className="md:col-span-2"
                  label="Bearer Token"
                  type="password"
                  value={form.token}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))}
                />
              )}
            {(modalMode === 'create' || modalMode === 'rotate') && activeAuthType === 'HMAC' && (
              <AdminField
                className="md:col-span-2"
                label="Khóa bí mật HMAC"
                type="password"
                value={form.secret}
                disabled={saving}
                onChange={(e) => setForm((f) => ({ ...f, secret: e.target.value }))}
              />
            )}
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa điểm kết nối"
        description={`Xác nhận xóa điểm kết nối ${deleting?.name} (${deleting?.code})?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
