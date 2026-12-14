import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { PaginatedResponse } from '../models/common';
import type { AdminTicket, TicketMessage, TicketStatus } from '../models/admin';

export interface CustomerTicketQuery {
  page?: number;
  pageSize?: number;
  status?: TicketStatus;
}

export interface CreateTicketRequest {
  subject: string;
  message: string;
}

export const ticketApi = {
  list(query: CustomerTicketQuery = {}): Promise<PaginatedResponse<AdminTicket>> {
    const params: Record<string, string | number> = {};
    if (query.page !== undefined) params.page = query.page;
    if (query.pageSize !== undefined) params.pageSize = query.pageSize;
    if (query.status) params.status = query.status;
    return httpClient.get<PaginatedResponse<AdminTicket>>(API_PATHS.TICKETS.LIST, { params });
  },

  create(payload: CreateTicketRequest): Promise<{ ticket: AdminTicket }> {
    return httpClient.post<{ ticket: AdminTicket }>(API_PATHS.TICKETS.CREATE, {
      subject: payload.subject.trim(),
      message: payload.message.trim(),
    });
  },

  detail(id: string): Promise<{ ticket: AdminTicket }> {
    return httpClient.get<{ ticket: AdminTicket }>(API_PATHS.TICKETS.DETAIL(id));
  },

  async messages(id: string, afterId?: string): Promise<{ messages: TicketMessage[] }> {
    const params = afterId ? { afterId } : undefined;
    const res = await httpClient.get<
      { messages?: TicketMessage[]; items?: TicketMessage[] } | TicketMessage[]
    >(API_PATHS.TICKETS.MESSAGES(id), params ? { params } : undefined);

    if (Array.isArray(res)) {
      return { messages: res };
    }
    return { messages: res.messages ?? res.items ?? [] };
  },

  sendMessage(id: string, body: string): Promise<{ message: TicketMessage }> {
    return httpClient.post<{ message: TicketMessage }>(API_PATHS.TICKETS.MESSAGES(id), {
      body: body.trim(),
    });
  },
};
