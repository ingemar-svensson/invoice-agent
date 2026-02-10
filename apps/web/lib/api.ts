const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `API ${res.status}`);
  }
  return res.json();
}

// ── Templates ──
export const api = {
  // Templates
  getTemplates: () => request<any[]>('/templates'),
  getTemplate: (id: string) => request<any>(`/templates/${id}`),
  createTemplate: (data: any) =>
    request<any>('/templates', { method: 'POST', body: JSON.stringify(data) }),
  updateTemplate: (id: string, data: any) =>
    request<any>(`/templates/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTemplate: (id: string) =>
    request<any>(`/templates/${id}`, { method: 'DELETE' }),

  // Invoices
  getInvoices: () => request<any[]>('/invoices'),
  getInvoice: (id: string) => request<any>(`/invoices/${id}`),
  createDraft: (data: any) =>
    request<any>('/invoices/draft', { method: 'POST', body: JSON.stringify(data) }),
  updateDraft: (id: string, data: any) =>
    request<any>(`/invoices/${id}/draft`, { method: 'PUT', body: JSON.stringify(data) }),
  sendInvoice: (id: string) =>
    request<any>(`/invoices/${id}/send`, { method: 'POST' }),

  // Agent
  agentParse: (data: any) =>
    request<any>('/agent/parse', { method: 'POST', body: JSON.stringify(data) }),

  // Render
  renderHtml: (data: any) =>
    request<{ html: string }>('/render/html', { method: 'POST', body: JSON.stringify(data) }),
};
