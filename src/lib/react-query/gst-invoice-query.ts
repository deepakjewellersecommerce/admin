import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '../axios/gst-invoice-API';
export const unwrapGst = (r: any) => r?.data?.data ?? r?.data ?? r;
export const unwrapGstList = (r: any): any[] => { const x = unwrapGst(r); return Array.isArray(x) ? x : x?.items ?? x?.invoices ?? x?.templates ?? []; };
const err = (e: any) => e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Request failed';
export const useGstInvoices = (params: Record<string, unknown> = {}) => useQuery({ queryKey: ['gst-invoices', params], queryFn: async () => unwrapGstList(await api.invoices(params)) });
export const useGstInvoice = (id?: string) => useQuery({ queryKey: ['gst-invoices', id], enabled: Boolean(id), queryFn: async () => { const x = unwrapGst(await api.invoice(id!)); return x?.invoice ?? x; } });
export const useGstSettings = () => useQuery({ queryKey: ['gst-settings'], queryFn: async () => unwrapGst(await api.settings()) });
export const useGstTemplates = () => useQuery({ queryKey: ['gst-templates'], queryFn: async () => unwrapGstList(await api.templates()) });
export const useGstReport = (params: Record<string, unknown>) => useQuery({ queryKey: ['gst-report', params], queryFn: async () => unwrapGst(await api.report(params)) });
export function useGstAction(action: 'create'|'einvoice'|'eway'|'cancel'|'settings'|'template') { const qc = useQueryClient(); return useMutation({ mutationFn: (v: any) => action === 'create' ? api.createInvoice(v.payload) : action === 'einvoice' ? api.einvoice(v.id, v.payload) : action === 'eway' ? api.eway(v.id, v.payload) : action === 'cancel' ? api.cancel(v.id, v.payload) : action === 'settings' ? api.saveSettings(v.payload) : v.id ? api.updateTemplate(v.id, v.payload) : api.createTemplate(v.payload), onSuccess: () => { qc.invalidateQueries({ queryKey: ['gst-invoices'] }); qc.invalidateQueries({ queryKey: ['gst-settings'] }); qc.invalidateQueries({ queryKey: ['gst-templates'] }); toast.success('GST data saved'); }, onError: (e) => toast.error(err(e)) }); }
export const useGstTestConnection = () => useMutation({ mutationFn: api.testConnection, onSuccess: () => toast.success('GST connection test completed'), onError: (e) => toast.error(err(e)) });
