import { fail, find, now, page, resource, stamp, uid, type Request } from './core.ts';
import { accounts, categories, claims, customer, roles, tickets } from './seed.ts';
import { shop } from './shop.ts';
import { admin } from './admin.ts';
import { cashback } from './cashback.ts';
import { extras } from './extras.ts';

function identity({ path, body }: Request, token: string | null) {
  const email = String(body.email ?? token?.slice(5) ?? customer.email).toLowerCase();
  const role = email === 'admin@example.com' ? roles[1] : roles[0];
  const tokens = { accessToken: 'mock:' + email, refreshToken: 'mock:' + email };
  const account = accounts.find(a => a.email === email) ?? {
    id: email, email, name: String(body.displayName || email.split('@')[0]), role, status: 'ACTIVE', ...stamp(),
  };
  switch (path) {
    case '/auth/login':
    case '/auth/register':
      return { account: { ...account, role: account.role.code, status: 'active' }, tokens };
    case '/auth/me': return account;
    case '/auth/refresh': return tokens;
    case '/auth/logout':
    case '/auth/logout-all': return {};
  }
}

function support(req: Request) {
  const { method, path, query, body } = req;
  const [, group, id, action] = path.replace('/admin/', '/').split('/');
  if (group === 'warranty-claims') {
    if (!id && method === 'POST') Object.assign(body, { accountId: customer.id, status: 'REQUESTED',
      replacementInventoryItemId: null, resolvedAt: null, adminNote: null });
    if (method === 'PATCH') body.resolvedAt = now();
    return resource(claims, id, req, 'warrantyClaim');
  }
  if (!id && method === 'GET') return page(tickets, query);
  const ticket = id ? find(tickets, id) : {
    id: uid(), subject: String(body.subject), status: 'OPEN', accountId: customer.id,
    account: { ...customer, displayName: customer.name }, metadata: null, messages: [] as typeof tickets[number]['messages'],
    ...stamp(), lastMessageAt: now(),
  };
  if (!id) tickets.unshift(ticket);
  if (action === 'status') ticket.status = String(body.status);
  if (action === 'messages' && method === 'GET') {
    const index = ticket.messages.findIndex(m => m.id === query.afterId);
    return { messages: ticket.messages.slice(index + 1) };
  }
  if (method === 'POST') {
    const reply = action === 'reply';
    const message = { id: uid(), ticketId: ticket.id, senderAccountId: reply ? 'admin' : customer.id,
      senderType: reply ? 'ADMIN' : 'USER', body: String(body.message ?? body.body), attachments: null, createdAt: now() };
    ticket.messages.push(message);
    ticket.lastMessageAt = now();
    if (id) {
      ticket.status = reply ? 'PENDING_USER' : 'PENDING_ADMIN';
      return { message };
    }
  }
  return { ticket };
}

export function mockRequest(input: Request, token: string | null = null): unknown {
  // FormData cannot be structured-cloned.
  if (input.path === '/admin/product-images' && input.method === 'POST') {
    const file = input.body instanceof FormData && input.body.get('file');
    if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return fail('Chỉ nhận ảnh JPG, PNG hoặc WebP.', 415);
    }
    if (!file.size || file.size > 5 * 1024 * 1024) return fail('Ảnh phải có dung lượng từ 1 byte đến 5 MB.', 413);
    return { url: URL.createObjectURL(file) };
  }
  const req = structuredClone(input);
  const { path, query } = req;
  let result: unknown;
  if (path.startsWith('/auth/')) result = identity(req, token);
  else if (path === '/categories') result = page(categories.filter(c => c.status === 'ACTIVE'), query);
  else if (/^\/(admin\/)?(tickets|warranty-claims)(\/|$)/.test(path)) result = support(req);
  else if (path.startsWith('/cashback/')) result = cashback(req);
  else if (path.startsWith('/admin/')) result = admin(req);
  else result = shop(req);
  result ??= extras(req);
  if (result === undefined) fail('Chưa khai báo mock ' + req.method + ' ' + path, 404);
  return structuredClone(result);
}
