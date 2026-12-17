import { useEffect, useState } from 'react';
import { chungSucApi } from '../../common/apis/chungSucApi';
import { readApiError } from '../../common/libs/apiError';
import { REQUEST_STATUS_LABELS, requestStatusTone } from '../../common/libs/chungSucRequest';
import { formatDateTime } from '../../common/libs/formatter';
import type { MyRequestDto } from '../../common/models/chungSuc';
import { StatusBadge } from '../StatusBadge/StatusBadge';

export interface MyBuffRequestsProps {
  campaignId?: string;
  reloadKey: number;
}

export function MyBuffRequests({ campaignId, reloadKey }: MyBuffRequestsProps) {
  const [requests, setRequests] = useState<MyRequestDto[] | null>(null);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    chungSucApi
      .myRequests()
      .then((items) => !cancelled && setRequests(items))
      .catch(
        (reason: unknown) =>
          !cancelled && setError(readApiError(reason, 'Không thể tải yêu cầu của bạn.')),
      );
    return () => {
      cancelled = true;
    };
  }, [reloadKey, attempt]);

  const cancel = async (id: string) => {
    setCancellingId(id);
    setError('');
    try {
      await chungSucApi.cancelRequest(id);
    } catch (reason) {
      setError(readApiError(reason, 'Không thể hủy yêu cầu.'));
    } finally {
      setCancellingId(null);
      setAttempt((value) => value + 1);
    }
  };

  const visible = requests?.filter((item) => !campaignId || item.campaignId === campaignId);

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      {visible?.length === 0 && (
        <p className="text-sm text-[#b4c2e0]">Bạn chưa gửi yêu cầu nào.</p>
      )}
      <ul className="flex flex-col divide-y divide-sky-300/15">
        {visible?.map((request) => (
          <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#f1f5ff]">
                {request.campaign?.name ?? 'Gói đã đóng'}
              </p>
              <p className="text-xs text-[#9fb0d4]">
                {request.targetMasked} · {request.completedQuantity}/{request.requestedQuantity} ·{' '}
                {formatDateTime(request.joinedAt)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge
                tone={requestStatusTone(request.status)}
                label={REQUEST_STATUS_LABELS[request.status]}
              />
              {request.status === 'PENDING' && (
                <button
                  type="button"
                  disabled={cancellingId === request.id}
                  onClick={() => void cancel(request.id)}
                  className="cursor-pointer text-xs font-bold text-rose-300 hover:underline disabled:opacity-50"
                >
                  Hủy
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
