// API Base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

// Get auth token from localStorage
const getAuthToken = () => {
  return localStorage.getItem('token')
}

// Clear all authentication data
const clearAuthData = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  sessionStorage.clear() // Also clear any session data
}

// Base fetch function with auth
const apiFetch = async (endpoint, options = {}) => {
  const token = getAuthToken()

  const headers = {
    'Accept': 'application/json',
    ...options.headers,
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  // Add Content-Type for JSON requests (except for FormData)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    })

    const data = await response.json()

    if (!response.ok) {
      // Handle 401 Unauthorized (token expired or invalid)
      if (response.status === 401) {
        clearAuthData()
        
        // Show alert if token expired (not on login page)
        if (!endpoint.includes('/auth/login')) {
          alert('Sesi Anda telah berakhir (token expired setelah 2 jam). Silakan login kembali untuk keamanan.')
        }
        
        window.location.reload()
      }

      throw new Error(data.message || `Request failed (${response.status})`)
    }

    return data
  } catch (error) {
    console.error('API Error:', error)
    throw error
  }
}

// Helper: clean empty params before sending
function cleanParams(params) {
  const clean = {}
  for (const [key, val] of Object.entries(params)) {
    if (val !== '' && val !== null && val !== undefined) {
      clean[key] = val
    }
  }
  return clean
}

function buildQuery(params) {
  const cleaned = cleanParams(params)
  const qs = new URLSearchParams(cleaned).toString()
  return qs ? `?${qs}` : ''
}

// Auth API
export const authAPI = {
  login: (email, password) =>
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  register: (userData) =>
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    }),

  registerGuest: (formData) =>
    apiFetch('/auth/register-guest', {
      method: 'POST',
      body: formData
    }),

  logout: async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch (error) {
      // Ignore errors, we'll clear local data anyway
      console.error('Logout error:', error)
    } finally {
      // Always clear all auth data on logout
      clearAuthData()
    }
  },

  getProfile: () => apiFetch('/auth/profile'),

  updateProfile: (userData) =>
    apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(userData)
    }),

  changePassword: (current_password, new_password) =>
    apiFetch('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ current_password, new_password })
    })
}

// Units API
export const unitsAPI = {
  getAll: (params = {}) => apiFetch(`/units-list${buildQuery(params)}`),

  getById: (id) => apiFetch(`/units/${id}`),

  create: (data) =>
    apiFetch('/units', { method: 'POST', body: JSON.stringify(data) }),

  update: (id, data) =>
    apiFetch(`/units/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id) =>
    apiFetch(`/units/${id}`, { method: 'DELETE' }),
}

// Locations API
export const locationsAPI = {
  getAll: (params = {}) => apiFetch(`/locations-list${buildQuery(params)}`),

  getById: (id) => apiFetch(`/locations/${id}`),

  create: (data) =>
    apiFetch('/locations', { method: 'POST', body: JSON.stringify(data) }),

  update: (id, data) =>
    apiFetch(`/locations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id) =>
    apiFetch(`/locations/${id}`, { method: 'DELETE' }),
}

// Assets API (Revised for BMN + Gudang)
export const assetsAPI = {
  getAll: (params = {}) => apiFetch(`/assets${buildQuery(params)}`),

  getById: (id) => apiFetch(`/assets/${id}`),

  getHistory: (id) => apiFetch(`/assets/${id}/history`),

  create: (data) => {
    if (data instanceof FormData) {
      return apiFetch('/assets', { method: 'POST', body: data })
    }
    return apiFetch('/assets', { method: 'POST', body: JSON.stringify(data) })
  },

  update: (id, data) => {
    if (data instanceof FormData) {
      return apiFetch(`/assets/${id}`, { method: 'POST', body: data })
    }
    return apiFetch(`/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  },

  updateCondition: (id, kondisi, notes) =>
    apiFetch(`/assets/${id}/condition`, {
      method: 'PATCH',
      body: JSON.stringify({ kondisi, notes })
    }),

  updateStatus: (id, status, notes) =>
    apiFetch(`/assets/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes })
    }),

  transfer: (id, data) =>
    apiFetch(`/assets/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  delete: (id) =>
    apiFetch(`/assets/${id}`, { method: 'DELETE' }),

  // ===== NEW: Import Excel =====
  importExcel: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiFetch('/assets/import', { method: 'POST', body: formData })
  },

  // ===== NEW: Gudang =====
  getGudang: (params = {}) => apiFetch(`/gudang${buildQuery(params)}`),

  // ===== NEW: Klaim aset dari gudang =====
  claim: (id) =>
    apiFetch(`/assets/${id}/claim`, { method: 'POST' }),

  // ===== NEW: Admin assign ke unit =====
  assignToUnit: (id, data) =>
    apiFetch(`/assets/${id}/assign-unit`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // ===== NEW: Toggle borrowable =====
  toggleBorrowable: (id) =>
    apiFetch(`/assets/${id}/toggle-borrowable`, { method: 'PATCH' }),

  // ===== NEW: Set rental price =====
  setRentalPrice: (id, rental_price, rental_unit) =>
    apiFetch(`/assets/${id}/rental-price`, {
      method: 'PATCH',
      body: JSON.stringify({ rental_price, rental_unit })
    }),
}

// Asset Requests API (Approval workflow)
export const assetRequestsAPI = {
  getAll: (params = {}) => apiFetch(`/asset-requests${buildQuery(params)}`),

  getPendingCount: () => apiFetch('/asset-requests/pending-count'),

  requestClaim: (assetId, reason) =>
    apiFetch(`/asset-requests/claim/${assetId}`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    }),

  requestTransfer: (assetId, data) =>
    apiFetch(`/asset-requests/transfer/${assetId}`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  approve: (id, notes) =>
    apiFetch(`/asset-requests/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ notes })
    }),

  reject: (id, notes) =>
    apiFetch(`/asset-requests/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ notes })
    }),
}

// Loans API
export const loansAPI = {
  getAll: (params = {}) => apiFetch(`/loans${buildQuery(params)}`),

  getMyLoans: (status) => {
    const q = status ? `?status=${status}` : ''
    return apiFetch(`/loans/my-loans${q}`)
  },

  getById: (id) => apiFetch(`/loans/${id}`),

  create: (loanData) =>
    apiFetch('/loans', {
      method: 'POST',
      body: JSON.stringify(loanData)
    }),

  approve: (id) =>
    apiFetch(`/loans/${id}/approve`, { method: 'PATCH' }),

  reject: (id, rejection_reason) =>
    apiFetch(`/loans/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ rejection_reason })
    }),

  returnAsset: (id, condition_when_returned, notes) =>
    apiFetch(`/loans/${id}/return`, {
      method: 'PATCH',
      body: JSON.stringify({ condition_when_returned, notes })
    })
}

// Users API
export const usersAPI = {
  getAll: (params = {}) => apiFetch(`/users${buildQuery(params)}`),

  getById: (id) => apiFetch(`/users/${id}`),

  update: (id, userData) =>
    apiFetch(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData)
    }),

  verifyGuest: (id, status) =>
    apiFetch(`/users/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  toggleStatus: (id) =>
    apiFetch(`/users/${id}/toggle-status`, { method: 'PATCH' }),

  delete: (id) =>
    apiFetch(`/users/${id}`, { method: 'DELETE' })
}

// Dashboard API
export const dashboardAPI = {
  getStats: () => apiFetch('/dashboard/stats')
}

// Master Data API (Categories, Conditions, Statuses)
export const masterDataAPI = {
  getAll: () => apiFetch('/master-data'),
  updateCategories: (items) => apiFetch('/master-data/categories', { method: 'PUT', body: JSON.stringify({ items }) }),
  updateConditions: (items) => apiFetch('/master-data/conditions', { method: 'PUT', body: JSON.stringify({ items }) }),
  updateStatuses: (items) => apiFetch('/master-data/statuses', { method: 'PUT', body: JSON.stringify({ items }) }),
}

// Agreements API
export const agreementsAPI = {
  getAll: (params = {}) => apiFetch(`/agreements${buildQuery(params)}`),

  getById: (id) => apiFetch(`/agreements/${id}`),

  markAsViolated: (id, violation_notes) =>
    apiFetch(`/agreements/${id}/violate`, {
      method: 'PATCH',
      body: JSON.stringify({ violation_notes })
    })
}

// Payments API
export const paymentsAPI = {
  getAll: (params = {}) => apiFetch(`/payments${buildQuery(params)}`),

  getById: (id) => apiFetch(`/payments/${id}`),

  update: (id, data) => {
    if (data instanceof FormData) {
      return apiFetch(`/payments/${id}`, { method: 'PATCH', body: data })
    }
    return apiFetch(`/payments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    })
  }
}

// Reports API
export const reportsAPI = {
  downloadExcel: async (endpoint, filename) => {
    const token = getAuthToken()
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/octet-stream'
      }
    })
    if (!response.ok) throw new Error('Download failed')
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)
  },

  downloadAssetsExcel: () => reportsAPI.downloadExcel('/reports/assets/excel', 'Laporan_Aset.xlsx'),
  downloadAssetsByConditionExcel: () => reportsAPI.downloadExcel('/reports/assets/by-condition/excel', 'Laporan_Aset_Per_Kondisi.xlsx'),
  downloadRevenueExcel: () => reportsAPI.downloadExcel('/reports/revenue/excel', 'Laporan_Dana_Masuk.xlsx'),
  downloadLoansExcel: () => reportsAPI.downloadExcel('/reports/loans/excel', 'Laporan_Peminjaman.xlsx'),
}

// Activity Logs API
export const activityLogsAPI = {
  getAll: (params = {}) => apiFetch(`/activity-logs${buildQuery(params)}`),
}

// Asset Logs API (Log Barang - detail per asset)
export const assetLogsAPI = {
  getAll: (params = {}) => apiFetch(`/asset-logs${buildQuery(params)}`),
}

// Disposed Assets API (Pelepasan & Pemusnahan)
export const disposedAssetsAPI = {
  getAll: (params = {}) => apiFetch(`/disposed-assets${buildQuery(params)}`),

  dispose: (id, formData) =>
    apiFetch(`/assets/${id}/dispose`, {
      method: 'POST',
      body: formData
    }),
}

export default {
  authAPI, assetsAPI, assetRequestsAPI, loansAPI, usersAPI, dashboardAPI, masterDataAPI,
  agreementsAPI, paymentsAPI, reportsAPI, activityLogsAPI, assetLogsAPI, disposedAssetsAPI,
  unitsAPI, locationsAPI,
}
