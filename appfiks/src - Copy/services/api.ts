/**
 * Client Service API untuk Sistem Informasi Koperasi Migrantcare
 * Terhubung langsung ke Laravel REST API (http://127.0.0.1:8000/api)
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export function getAuthToken(): string | null {
  return localStorage.getItem('migrantcare_token')
}

export function setAuthToken(token: string): void {
  localStorage.setItem('migrantcare_token', token)
}

export function clearAuthToken(): void {
  localStorage.removeItem('migrantcare_token')
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json'
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Terjadi kesalahan pada server.')
  }

  return data
}

// ==========================================
// 1. AUTHENTICATION & REGISTRATION API
// ==========================================
export const authApi = {
  login: async (login: string, password: string) => {
    const res = await apiFetch<{
      success: boolean
      message: string
      token: string
      user: any
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    })
    if (res.token) {
      setAuthToken(res.token)
    }
    return res
  },

  register: async (data: {
    fullName: string
    username?: string
    nik: string
    email: string
    phone: string
    address: string
    occupation: string
    birthDate: string
    birthPlace: string
    gender: 'Laki-laki' | 'Perempuan'
    ktpImage?: string
    password: string
  }) => {
    return apiFetch<{
      success: boolean
      message: string
      data: any
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  me: async () => {
    return apiFetch<{ success: boolean; user: any }>('/auth/me')
  },

  logout: async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } finally {
      clearAuthToken()
    }
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    return apiFetch<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    })
  },

  updateProfile: async (data: {
    name: string
    phone?: string
    email?: string
    avatar_url?: string
    address?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; user: any }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },
}

// ==========================================
// 2. CMS LANDING PAGE API
// ==========================================
export const cmsApi = {
  getPublicContent: async () => {
    return apiFetch<{ success: boolean; data: any }>('/public/cms')
  },

  uploadImage: async (file: File, folder: string = 'cms', maxWidth?: number, quality?: number) => {
    const formData = new FormData()
    formData.append('image', file)
    formData.append('folder', folder)
    if (maxWidth) formData.append('max_width', String(maxWidth))
    if (quality) formData.append('quality', String(quality))

    return apiFetch<{ success: boolean; message: string; url: string; data: { url: string } }>('/admin/cms/upload-image', {
      method: 'POST',
      body: formData,
    })
  },

  bulkUpdate: async (data: {
    branding?: { logo_url: string; site_title?: string; tagline?: string }
    hero?: {
      badge?: string
      title_line1?: string
      title_highlight?: string
      title_line2?: string
      description?: string
      cta_text?: string
      image_url?: string
      member_count_badge?: string
      tagline_badge?: string
    }
    about?: {
      badge?: string
      headline?: string
      description?: string
      image_url?: string
      image_caption?: string
      legal_number?: string
      legal_date?: string
      jurisdiction?: string
      foundation_principle?: string
      vision?: string
    }
    contact?: {
      address?: string
      phone?: string
      whatsapp?: string
      email?: string
      operating_hours?: string
      google_maps_url?: string
    }
    faqs?: Array<{ question: string; answer: string; order_index?: number }>
  }) => {
    return apiFetch<{ success: boolean; message: string; saved_sections?: string[]; data?: any }>('/admin/cms/bulk-update', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  updateBranding: async (data: { logo_url: string; site_title?: string; tagline?: string }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/admin/cms/branding', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  updateHero: async (data: {
    badge?: string
    title_line1?: string
    title_highlight?: string
    title_line2?: string
    description?: string
    cta_text?: string
    image_url?: string
    member_count_badge?: string
    tagline_badge?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/admin/cms/hero', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  updateAbout: async (data: {
    badge?: string
    headline?: string
    description?: string
    image_url?: string
    image_caption?: string
    legal_number?: string
    legal_date?: string
    jurisdiction?: string
    foundation_principle?: string
    vision?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/admin/cms/about', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  updateContact: async (data: {
    address?: string
    phone?: string
    whatsapp?: string
    email?: string
    operating_hours?: string
    google_maps_url?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/admin/cms/contact', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  saveService: async (data: any, id?: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    const isTemp = !id || /\d{10,}/.test(String(id))
    const isUpdate = !isTemp && Boolean(numId)
    const method = isUpdate ? 'PUT' : 'POST'
    const endpoint = isUpdate ? `/admin/cms/services/${numId}` : '/admin/cms/services'
    return apiFetch<{ success: boolean; message: string; data: any }>(endpoint, {
      method,
      body: JSON.stringify(data),
    })
  },

  deleteService: async (id: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    if (!numId || /\d{10,}/.test(String(id))) {
      return { success: true, message: 'Item lokal dihapus' }
    }
    return apiFetch<{ success: boolean; message: string }>(`/admin/cms/services/${numId}`, {
      method: 'DELETE',
    })
  },

  saveMission: async (data: any, id?: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    const isTemp = !id || /\d{10,}/.test(String(id))
    const isUpdate = !isTemp && Boolean(numId)
    const method = isUpdate ? 'PUT' : 'POST'
    const endpoint = isUpdate ? `/admin/cms/missions/${numId}` : '/admin/cms/missions'
    return apiFetch<{ success: boolean; message: string; data: any }>(endpoint, {
      method,
      body: JSON.stringify(data),
    })
  },

  deleteMission: async (id: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    if (!numId || /\d{10,}/.test(String(id))) {
      return { success: true, message: 'Item lokal dihapus' }
    }
    return apiFetch<{ success: boolean; message: string }>(`/admin/cms/missions/${numId}`, {
      method: 'DELETE',
    })
  },

  saveGallery: async (data: any, id?: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    const isTemp = !id || /\d{10,}/.test(String(id))
    const isUpdate = !isTemp && Boolean(numId)
    const method = isUpdate ? 'PUT' : 'POST'
    const endpoint = isUpdate ? `/admin/cms/gallery/${numId}` : '/admin/cms/gallery'
    return apiFetch<{ success: boolean; message: string; data: any }>(endpoint, {
      method,
      body: JSON.stringify(data),
    })
  },

  deleteGallery: async (id: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    if (!numId || /\d{10,}/.test(String(id))) {
      return { success: true, message: 'Item lokal dihapus' }
    }
    return apiFetch<{ success: boolean; message: string }>(`/admin/cms/gallery/${numId}`, {
      method: 'DELETE',
    })
  },

  saveOfficer: async (data: any, id?: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    const isTemp = !id || /\d{10,}/.test(String(id))
    const isUpdate = !isTemp && Boolean(numId)
    const method = isUpdate ? 'PUT' : 'POST'
    const endpoint = isUpdate ? `/admin/cms/officers/${numId}` : '/admin/cms/officers'
    return apiFetch<{ success: boolean; message: string; data: any }>(endpoint, {
      method,
      body: JSON.stringify(data),
    })
  },

  deleteOfficer: async (id: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    if (!numId || /\d{10,}/.test(String(id))) {
      return { success: true, message: 'Item lokal dihapus' }
    }
    return apiFetch<{ success: boolean; message: string }>(`/admin/cms/officers/${numId}`, {
      method: 'DELETE',
    })
  },

  saveFaq: async (data: { question: string; answer: string; order_index?: number }, id?: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    const isTemp = !id || /\d{10,}/.test(String(id))
    const isUpdate = !isTemp && Boolean(numId)
    const method = isUpdate ? 'PUT' : 'POST'
    const endpoint = isUpdate ? `/admin/cms/faqs/${numId}` : '/admin/cms/faqs'
    return apiFetch<{ success: boolean; message: string; data: any }>(endpoint, {
      method,
      body: JSON.stringify(data),
    })
  },

  deleteFaq: async (id: string | number) => {
    const numId = id !== undefined && id !== null ? String(id).replace(/[^0-9]/g, '') : ''
    if (!numId || /\d{10,}/.test(String(id))) {
      return { success: true, message: 'Item lokal dihapus' }
    }
    return apiFetch<{ success: boolean; message: string }>(`/admin/cms/faqs/${numId}`, {
      method: 'DELETE',
    })
  },

  syncFaqs: async (faqs: Array<{ question: string; answer: string; order_index?: number }>) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/admin/cms/faqs/sync', {
      method: 'POST',
      body: JSON.stringify({ faqs }),
    })
  },
}

// ==========================================
// 3. MANAJEMEN PENGURUS API (KETUA / SUPERADMIN)
// ==========================================
export const officersApi = {
  getAll: async () => {
    return apiFetch<{ success: boolean; data: any[] }>('/admin/officers')
  },

  create: async (data: any) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/admin/officers', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update: async (id: string | number, data: any) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/admin/officers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  resetPassword: async (id: string | number) => {
    return apiFetch<{ success: boolean; message: string; new_password: string }>(
      `/admin/officers/${id}/reset-password`,
      { method: 'POST' }
    )
  },
}

// ==========================================
// 4. MANAJEMEN KEANGGOTAAN API
// ==========================================
export const membersApi = {
  getAll: async (params?: { status?: string; search?: string }) => {
    const query = new URLSearchParams()
    if (params?.status && params.status !== 'ALL') query.set('status', params.status)
    if (params?.search) query.set('search', params.search)
    const qs = query.toString() ? `?${query.toString()}` : ''
    return apiFetch<{ success: boolean; data: any[] }>(`/members${qs}`)
  },

  getById: async (id: string | number) => {
    return apiFetch<{ success: boolean; data: any }>(`/members/${id}`)
  },

  verify: async (id: string | number) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/members/${id}/verify`, {
      method: 'PATCH',
    })
  },

  paySimpananPokok: async (
    id: string | number,
    data: { amount: number; source: 'KAS_TUNAI' | 'BANK'; notes?: string }
  ) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(
      `/members/${id}/simpanan-pokok`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    )
  },

  getSavingsSummary: async (id: string | number) => {
    return apiFetch<{ success: boolean; data: { memberId: string; memberName: string; pokok: number; wajib: number; total: number } }>(
      `/members/${id}/savings-summary`
    )
  },
}

// ==========================================
// 5. TRANSAKSI SIMPANAN API
// ==========================================
export const savingsApi = {
  getAll: async (params?: { member_id?: string | number; type?: string }) => {
    const query = new URLSearchParams()
    if (params?.member_id) query.set('member_id', String(params.member_id))
    if (params?.type && params.type !== 'ALL') query.set('type', params.type)
    const qs = query.toString() ? `?${query.toString()}` : ''
    return apiFetch<{ success: boolean; data: any[] }>(`/savings${qs}`)
  },

  create: async (data: {
    member_id: string | number
    type: 'POKOK' | 'WAJIB'
    amount: number
    source: 'KAS_TUNAI' | 'BANK'
    transaction_date?: string
    notes?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/savings', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  deposit: async (data: {
    type: 'POKOK' | 'WAJIB' | 'SUKARELA'
    amount: number
    payment_method: 'TRANSFER_BANK' | 'QRIS' | 'TUNAI'
    proof_image_url?: string
    notes?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/savings/deposit', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  verify: async (id: string | number, is_approved: boolean, rejection_reason?: string) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/savings/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ is_approved, rejection_reason }),
    })
  },
}

// ==========================================
// 6. FASILITAS PINJAMAN & ANGSURAN API
// ==========================================
export const loansApi = {
  getAll: async (params?: { member_id?: string | number; status?: string }) => {
    const query = new URLSearchParams()
    if (params?.member_id) query.set('member_id', String(params.member_id))
    if (params?.status && params.status !== 'ALL') query.set('status', params.status)
    const qs = query.toString() ? `?${query.toString()}` : ''
    return apiFetch<{ success: boolean; data: any[] }>(`/loans${qs}`)
  },

  getById: async (id: string | number) => {
    return apiFetch<{ success: boolean; data: any }>(`/loans/${id}`)
  },

  apply: async (data: {
    member_id: string | number
    principal_amount: number
    tenor_months: number
    purpose: string
    fund_source?: 'KAS_TUNAI' | 'BANK'
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/loans', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  verifyBendahara: async (id: string | number) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/loans/${id}/verify`, {
      method: 'PATCH',
    })
  },

  approveKetua: async (
    id: string | number,
    decision: 'APPROVED' | 'REJECTED',
    rejection_reason?: string
  ) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/loans/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, rejection_reason }),
    })
  },

  disburse: async (id: string | number) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/loans/${id}/disburse`, {
      method: 'PATCH',
    })
  },

  submitPayment: async (
    loanId: string | number,
    data: {
      amount: number
      method: 'QRIS' | 'BANK_TRANSFER' | 'TUNAI'
      proof_image_url?: string
      notes?: string
    }
  ) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/loans/${loanId}/payments`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  verifyPayment: async (
    paymentId: string | number,
    is_approved: boolean,
    rejection_reason?: string
  ) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(
      `/payments/${paymentId}/verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({ is_approved, rejection_reason }),
      }
    )
  },
}

// ==========================================
// 6.5. PEMBAYARAN ANGSURAN API
// ==========================================
export const paymentsApi = {
  getAll: async (params?: { member_id?: string | number; status?: string }) => {
    const query = new URLSearchParams()
    if (params?.member_id) query.set('member_id', String(params.member_id))
    if (params?.status && params.status !== 'ALL') query.set('status', params.status)
    const qs = query.toString() ? `?${query.toString()}` : ''
    return apiFetch<{ success: boolean; data: any[] }>(`/payments${qs}`)
  },
  verify: async (
    paymentId: string | number,
    is_approved: boolean,
    rejection_reason?: string
  ) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(
      `/payments/${paymentId}/verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({ is_approved, rejection_reason }),
      }
    )
  },
}

// ==========================================
// 7. ARUS KAS & KEUANGAN API
// ==========================================
export const cashApi = {
  getAll: async (params?: { type?: string; source?: string }) => {
    const query = new URLSearchParams()
    if (params?.type && params.type !== 'ALL') query.set('type', params.type)
    if (params?.source && params.source !== 'ALL') query.set('source', params.source)
    const qs = query.toString() ? `?${query.toString()}` : ''
    return apiFetch<{ success: boolean; data: any[] }>(`/cash${qs}`)
  },

  create: async (data: {
    type: 'INCOME' | 'EXPENSE'
    category: string
    amount: number
    date?: string
    description: string
    source: 'KAS_TUNAI' | 'BANK'
    recipient_or_vendor?: string
  }) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/cash', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  getOverview: async () => {
    return apiFetch<{
      success: boolean
      data: {
        totalAset: number
        totalSimpanan: number
        totalPiutang: number
        saldoKas: number
        pendapatanAdmin: number
        activeMembersCount: number
        activeLoansCount: number
      }
    }>('/financial-overview')
  },
}

// ==========================================
// 8. INVENTARIS ASET KANTOR API
// ==========================================
export const inventoryApi = {
  getAll: async () => {
    return apiFetch<{ success: boolean; data: any[] }>('/inventory')
  },

  create: async (data: any) => {
    return apiFetch<{ success: boolean; message: string; data: any }>('/inventory', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update: async (id: string | number, data: any) => {
    return apiFetch<{ success: boolean; message: string; data: any }>(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  delete: async (id: string | number) => {
    return apiFetch<{ success: boolean; message: string }>(`/inventory/${id}`, {
      method: 'DELETE',
    })
  },
}

// ==========================================
// 9. JEJAK AUDIT TRAIL API
// ==========================================
export const auditLogsApi = {
  getAll: async (params?: { module?: string; action?: string }) => {
    const query = new URLSearchParams()
    if (params?.module && params.module !== 'ALL') query.set('module', params.module)
    if (params?.action && params.action !== 'ALL') query.set('action', params.action)
    const qs = query.toString() ? `?${query.toString()}` : ''
    return apiFetch<{ success: boolean; data: any[] }>(`/audit-logs${qs}`)
  },
}
