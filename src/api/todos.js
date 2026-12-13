// __API_URL__ считается в vite.config.js из окружения контейнера: там
// UNITMAN_VITE_API_URL имеет приоритет над значением из .env.local. Поэтому
// именно он первый — адрес из переменной Unitman всегда попадает в baseUrl.
const rawBase = (
  __API_URL__ ||
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_URL_PV ||
  ''
)
  .trim()
  .replace(/\/+$/, '')

// Если адрес API не задан, используем относительный `/api`.
// В dev-режиме Vite проксирует его в контейнер бэкенда (см. vite.config.js),
// поэтому браузер не ходит на хост фронта «в никуда».
let API_BASE = !rawBase ? '/api' : rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`

if (rawBase) {
  console.info(`[todo-api] базовый адрес API: ${API_BASE}`)
} else {
  console.info(
    '[todo-api] VITE_API_URL не задан, запросы идут через прокси фронта: /api'
  )
}

function send(path, options) {
  return fetch(`${API_BASE}/todos${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
}

async function request(path = '', options = {}) {
  let res
  try {
    res = await send(path, options)
  } catch (error) {
    // Адрес из VITE_API_URL может быть недоступен из браузера (например,
    // порт не опубликован на хосте). Тогда не ломаем приложение, а один раз
    // переключаемся на прокси Vite (`/api`) и сообщаем об этом в консоль.
    if (API_BASE === '/api') {
      throw error
    }
    console.warn(
      `[todo-api] ${API_BASE} недоступен (${error.message}), повтор через прокси фронта: /api`
    )
    API_BASE = '/api'
    res = await send(path, options)
  }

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
