import instance from './instance';

export type GstInvoice = { _id: string; invoiceNumber?: string; status?: string; customer?: any; issuedAt?: string; grandTotal?: number; taxableValue?: number; totalTax?: number; lines?: any[]; einvoice?: any; eway?: any; [key: string]: any };
const gstInvoiceAPI = {
  invoices: (params?: Record<string, unknown>) => instance.get('/admin/invoices', { params }),
  invoice: (id: string) => instance.get(`/admin/invoices/${id}`),
  createInvoice: (payload: Record<string, unknown>) => instance.post('/admin/invoices', payload),
  pdf: (id: string) => instance.get(`/admin/invoices/${id}/pdf`, { responseType: 'blob' }),
  einvoice: (id: string, payload: Record<string, unknown> = {}) => instance.post(`/admin/invoices/${id}/einvoice`, payload),
  eway: (id: string, payload: Record<string, unknown> = {}) => instance.post(`/admin/invoices/${id}/eway`, payload),
  cancel: (id: string, payload: { reason: string }) => instance.post(`/admin/invoices/${id}/cancel`, payload),
  settings: () => instance.get('/admin/settings/gst'),
  saveSettings: (payload: Record<string, unknown>) => instance.put('/admin/settings/gst', payload),
  testConnection: () => instance.post('/admin/settings/gst/test-connection'),
  templates: () => instance.get('/admin/invoice-templates'),
  createTemplate: (payload: Record<string, unknown>) => instance.post('/admin/invoice-templates', payload),
  updateTemplate: (id: string, payload: Record<string, unknown>) => instance.patch(`/admin/invoice-templates/${id}`, payload),
  previewTemplate: (id: string, payload: Record<string, unknown> = {}) => instance.post(`/admin/invoice-templates/${id}/preview`, payload, { responseType: 'blob' }),
  report: (params: Record<string, unknown>) => instance.get('/admin/reports/gst', { params }),
};
export default gstInvoiceAPI;
