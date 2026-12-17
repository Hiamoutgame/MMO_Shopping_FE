export type Fields = Record<string, unknown>;
export type Row = Fields & { id: string };
export interface Request {
  path: string;
  method: string;
  body: Fields;
  query: Fields;
}

export const now = (offset = 0) => new Date(Date.now() + offset).toISOString();
export const stamp = () => ({ createdAt: now(), updatedAt: now() });
export const uid = () => crypto.randomUUID();

export function fail(message: string, status = 400): never {
  throw { status, message, errorCode: 'MOCK_ERROR' };
}

export function find<T extends { id: string }>(rows: T[], id: unknown): T {
  return rows.find(row => row.id === id) ?? fail('Không tìm thấy dữ liệu mẫu.', 404);
}

export function page<T extends object>(rows: T[], query: Fields) {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize ?? query.perPage) || 20;
  const search = String(query.search ?? query.keyword ?? '').toLowerCase();
  const filtered = rows.filter(row => {
    const fields = row as Fields;
    if (query.role && (fields.role as Fields | undefined)?.code !== query.role) return false;
    return ['status', 'accountId', 'productVariantId', 'paymentStatus', 'purpose', 'active', 'enabled', 'platform', 'type']
      .every(key => query[key] === undefined || query[key] === '' || String(fields[key]) === String(query[key]))
      && (!search || JSON.stringify(row).toLowerCase().includes(search));
  });
  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length, page, pageSize, totalPages: Math.ceil(filtered.length / pageSize),
  };
}

export function resource(rows: { id: string }[], id: string | undefined, req: Request, key?: string, raw = false) {
  const { method, query, body } = req;
  if (!id && method === 'GET') return raw ? rows : page(rows, query);
  if (method === 'DELETE') {
    rows.splice(rows.indexOf(find(rows, id)), 1);
    return { deleted: true, deletedAt: now() };
  }
  const row = id ? find(rows, id) : { id: uid(), ...stamp() };
  if (method !== 'GET') Object.assign(row, body, { updatedAt: now() });
  if (!id) rows.unshift(row);
  return key ? { [key]: row } : row;
}
