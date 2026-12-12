const rawBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
const API_BASE = !rawBase ? '/api' : rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`

async function request(path = '', options = {}) {
  const res = await fetch(`${API_BASE}/todos${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })

  if (res.status === 204) {
    return null
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}`)
  }

  return data
}

export const listTodos = () => request()

export const createTodo = (title) =>
  request('', { method: 'POST', body: JSON.stringify({ title }) })

export const updateTodo = (id, patch) =>
  request(`/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })

export const deleteTodo = (id) => request(`/${id}`, { method: 'DELETE' })
