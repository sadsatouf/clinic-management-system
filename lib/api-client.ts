// ═══════════════════════════════════════════════════════════
// API Client — Desktop Edition
// Replaces all server action imports with fetch-based API calls.
// Components change import path only: 
//   from '@/app/actions/patients' → from '@/lib/api-client'
// ═══════════════════════════════════════════════════════════

import { getStoredToken, clearSession } from '@/lib/auth-client'

// Dynamic API base — reads port injected by Electron via window.__API_BASE__
const getBaseUrl = (): string => {
  if (typeof window !== 'undefined' && (window as any).__API_BASE__) {
    // Electron injects the correct base URL with dynamic port
    return (window as any).__API_BASE__.replace(/\/api$/, '')
  }
  if (typeof window === 'undefined') return 'http://127.0.0.1:3785'
  // Fallback: if on a different port than Express, route to Express
  if (window.location.port !== '3785') return 'http://127.0.0.1:3785'
  return '' // Same origin
}

// Get auth headers from localStorage as fallback when cookies don't work
function getAuthHeaders(): Record<string, string> {
  const token = getStoredToken()
  if (token) {
    return {
      'Authorization': `Bearer ${token}`,
      'x-auth-token': token,
    }
  }
  return {}
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ success: true; data: T; message?: string } | { success: false; error: string; fieldErrors?: Record<string, string> }> {
  try {
    const base = getBaseUrl()
    const res = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),      // Add token header as fallback
        ...options.headers,
      },
    })

    const json = await res.json()

    // Handle 401 — session expired (but don't redirect for /auth/me)
    if (res.status === 401 && !path.includes('/auth/me')) {
      clearSession()
      if (typeof window !== 'undefined') {
        window.location.replace('/login')
      }
      return { success: false, error: 'Session expired' }
    }

    return json
  } catch (err) {
    console.error(`[API] ${path} error:`, err)
    return { success: false, error: 'فشل الاتصال بالخادم / Connection failed' }
  }
}

// ═══════════════════════════════════════
// Auth API
// ═══════════════════════════════════════

export const api = {
  auth: {
    login: (email: string, password: string) =>
      apiFetch<{ user: Record<string, unknown>; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    logout: () => {
      clearSession()
      return apiFetch('/api/auth/logout', { method: 'POST' })
    },
    me: () => apiFetch<Record<string, unknown>>('/api/auth/me'),
    status: () => apiFetch<{ initialized: boolean }>('/api/auth/status'),
  },

  // ═══════════════════════════════════════
  // Setup API
  // ═══════════════════════════════════════
  setup: {
    status: () =>
      apiFetch<{ hasAdmin: boolean; hasClinic: boolean; isReady: boolean }>('/api/setup/status'),
    initialize: (data: Record<string, unknown>) =>
      apiFetch<{ clinicId: string }>('/api/setup', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // ═══════════════════════════════════════
  // Dashboard API
  // ═══════════════════════════════════════
  dashboard: {
    getStats: () => apiFetch<Record<string, unknown>>('/api/dashboard/stats'),
    getQueue: () => apiFetch<Record<string, unknown>[]>('/api/dashboard/queue'),
    getSchedule: () => apiFetch<Record<string, unknown>[]>('/api/dashboard/schedule'),
    getBillingStats: () => apiFetch<Record<string, unknown>>('/api/dashboard/billing-stats'),
    getRecentInvoices: (limit?: number) => apiFetch<Record<string, unknown>[]>(`/api/dashboard/recent-invoices?limit=${limit || 10}`),
    getReportsData: () => apiFetch<Record<string, unknown>>('/api/dashboard/reports'),
  },

  // ═══════════════════════════════════════
  // Patients API
  // ═══════════════════════════════════════
  patients: {
    search: (params: Record<string, unknown> = {}) => {
      const qs = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)) })
      return apiFetch<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>(`/api/patients?${qs}`)
    },
    getStats: () => apiFetch<Record<string, unknown>>('/api/patients/stats'),
    get: (id: string) => apiFetch<Record<string, unknown>>(`/api/patients/${id}`),
    getProfile: (id: string) => apiFetch<Record<string, unknown>>(`/api/patients/${id}/profile`),
    getTimeline: (id: string) => apiFetch<Record<string, unknown>[]>(`/api/patients/${id}/timeline`),
    create: (data: Record<string, unknown>) =>
      apiFetch<{ id: string }>('/api/patients', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/patients/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    toggleStatus: (id: string) =>
      apiFetch<{ id: string; isActive: boolean }>(`/api/patients/${id}/status`, { method: 'PATCH' }),
    delete: (id: string) =>
      apiFetch<{ id: string }>(`/api/patients/${id}`, { method: 'DELETE' }),
  },

  // ═══════════════════════════════════════
  // Appointments API
  // ═══════════════════════════════════════
  appointments: {
    search: (params: Record<string, unknown> = {}) => {
      const qs = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)) })
      return apiFetch<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>(`/api/appointments?${qs}`)
    },
    getByDate: (date: string) =>
      apiFetch<Record<string, unknown>[]>(`/api/appointments/by-date?date=${date}`),
    getAvailability: (doctorId: string, date: string) =>
      apiFetch<{ workingHours: Record<string, string> | null; bookedSlots: Record<string, unknown>[]; availableSlots: string[] }>(`/api/appointments/availability?doctorId=${doctorId}&date=${date}`),
    get: (id: string) => apiFetch<Record<string, unknown>>(`/api/appointments/${id}`),
    create: (data: Record<string, unknown>) =>
      apiFetch<{ id: string; referenceNumber: string }>('/api/appointments', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id: string, status: string, cancellationReason?: string) =>
      apiFetch<{ id: string }>(`/api/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, cancellationReason }) }),
    reschedule: (id: string, data: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/appointments/${id}/reschedule`, { method: 'PATCH', body: JSON.stringify(data) }),
    updateNotes: (id: string, data: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/appointments/${id}/notes`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      apiFetch<{ id: string }>(`/api/appointments/${id}`, { method: 'DELETE' }),
  },

  // ═══════════════════════════════════════
  // Medical Records API
  // ═══════════════════════════════════════
  medicalRecords: {
    search: (params: Record<string, unknown> = {}) => {
      const qs = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)) })
      return apiFetch<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>(`/api/medical-records?${qs}`)
    },
    searchICD10: (query: string) => apiFetch<Record<string, unknown>[]>(`/api/medical-records/icd10?query=${encodeURIComponent(query)}`),
    get: (id: string) => apiFetch<Record<string, unknown>>(`/api/medical-records/${id}`),
    getByPatient: (patientId: string) => apiFetch<Record<string, unknown>[]>(`/api/medical-records/patient/${patientId}`),
    getVitalsHistory: (patientId: string) => apiFetch<Record<string, unknown>[]>(`/api/medical-records/patient/${patientId}/vitals`),
    getAppointmentContext: (appointmentId: string) => apiFetch<Record<string, unknown>>(`/api/medical-records/appointment/${appointmentId}`),
    create: (data: Record<string, unknown>) =>
      apiFetch<{ id: string; prescriptionId: string | null }>('/api/medical-records', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/medical-records/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },

  // ═══════════════════════════════════════
  // Billing API
  // ═══════════════════════════════════════
  billing: {
    searchInvoices: (params: Record<string, unknown> = {}) => {
      const qs = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)) })
      return apiFetch<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>(`/api/billing/invoices?${qs}`)
    },
    getInvoice: (id: string) => apiFetch<Record<string, unknown>>(`/api/billing/invoices/${id}`),
    getRevenueStats: () => apiFetch<Record<string, unknown>>('/api/billing/stats'),
    getAppointmentForInvoice: (appointmentId: string) => apiFetch<Record<string, unknown>>(`/api/billing/appointment/${appointmentId}`),
    createInvoice: (data: Record<string, unknown>) =>
      apiFetch<{ id: string; referenceNumber: string }>('/api/billing/invoices', { method: 'POST', body: JSON.stringify(data) }),
    recordPayment: (invoiceId: string, data: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/billing/invoices/${invoiceId}/payments`, { method: 'POST', body: JSON.stringify(data) }),
    updateInvoiceStatus: (id: string, status: string) =>
      apiFetch<{ id: string }>(`/api/billing/invoices/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  },

  // ═══════════════════════════════════════
  // Staff API
  // ═══════════════════════════════════════
  staff: {
    getList: (params: Record<string, unknown> = {}) => {
      const qs = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)) })
      return apiFetch<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>(`/api/staff?${qs}`)
    },
    getDoctors: () => apiFetch<Record<string, unknown>[]>('/api/staff/doctors'),
    get: (id: string) => apiFetch<Record<string, unknown>>(`/api/staff/${id}`),
    getProfile: (id: string) => apiFetch<Record<string, unknown>>(`/api/staff/${id}/profile`),
    getAppointments: (id: string, weekStart: string, weekEnd: string) =>
      apiFetch<Record<string, unknown>[]>(`/api/staff/${id}/appointments?weekStart=${weekStart}&weekEnd=${weekEnd}`),
    getPerformance: (id: string) => apiFetch<Record<string, unknown>>(`/api/staff/${id}/performance`),
    create: (data: Record<string, unknown>) =>
      apiFetch<{ id: string; userId: string }>('/api/staff', { method: 'POST', body: JSON.stringify(data) }),
    updateWorkingHours: (id: string, workingHours: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/staff/${id}/hours`, { method: 'PATCH', body: JSON.stringify({ workingHours }) }),
    toggleLeave: (id: string, isOnLeave: boolean, leaveUntil?: string) =>
      apiFetch<{ id: string }>(`/api/staff/${id}/leave`, { method: 'PATCH', body: JSON.stringify({ isOnLeave, leaveUntil }) }),
    toggleStatus: (id: string, isActive: boolean) =>
      apiFetch<{ id: string }>(`/api/staff/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),
    delete: (id: string) =>
      apiFetch<{ id: string }>(`/api/staff/${id}`, { method: 'DELETE' }),
    update: (id: string, data: Record<string, unknown>) =>
      apiFetch<{ id: string }>(`/api/staff/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },

  // ═══════════════════════════════════════
  // Reports API
  // ═══════════════════════════════════════
  reports: {
    getMonthlyReport: (month: number, year: number) =>
      apiFetch<Record<string, unknown>>(`/api/reports/monthly?month=${month}&year=${year}`),
  },

  // ═══════════════════════════════════════
  // Settings API
  // ═══════════════════════════════════════
  settings: {
    get: () => apiFetch<Record<string, unknown>>('/api/settings'),
    update: (data: Record<string, unknown>) =>
      apiFetch('/api/settings', { method: 'PATCH', body: JSON.stringify(data) }),
  },
}

export default api
