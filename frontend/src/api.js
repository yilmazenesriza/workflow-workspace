const TOKEN_KEY = 'workflow_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

const BASE = import.meta.env.VITE_API_URL ?? ''

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  let payload
  if (form) {
    payload = form
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const response = await fetch(`${BASE}${path}`, { method, headers, body: payload })
  const type = response.headers.get('content-type') || ''
  const data = type.includes('application/json') ? await response.json().catch(() => ({})) : null
  if (response.status === 401 && !path.startsWith('/api/auth/')) {
    tokenStore.clear()
    window.dispatchEvent(new Event('workflow-unauthorized'))
  }
  if (!response.ok) {
    throw new ApiError(data?.message || data?.detail || 'İstek başarısız', response.status)
  }
  return data
}

export async function apiBlob(path) {
  const headers = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`${BASE}${path}`, { headers })
  if (response.status === 401) {
    tokenStore.clear()
    window.dispatchEvent(new Event('workflow-unauthorized'))
  }
  if (!response.ok) throw new ApiError('Dosya alınamadı', response.status)
  return response.blob()
}
