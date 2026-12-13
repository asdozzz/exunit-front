import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

// Внутренний адрес бэкенда в сети Unitman. Используется как fallback, если
// helper Unitman не смог вычислить публичный URL API (VITE_API_URL пустой).
// В этом случае браузер ходит на тот же origin фронта (`/api`), а dev-сервер
// Vite проксирует запросы в контейнер бэкенда — без CORS и без привязки к
// публичному хосту/порту фронта.
const DEFAULT_PROXY_TARGET = 'http://todoback.exunit-php:8081'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Адрес API из переменной Unitman. `loadEnv` с пустым префиксом отдаёт и
  // process.env контейнера (там UNITMAN_VITE_API_URL проброшен из
  // docker-compose), причём process.env имеет приоритет над .env.local.
  // Поэтому значение переменной всегда попадает в `__API_URL__`, даже если
  // prepare по какой-то причине записал в .env.local другое значение.
  const runtimeApiUrl =
    env.UNITMAN_VITE_API_URL ||
    env.UNITMAN_PV_VITE_API_URL ||
    env.VITE_API_URL ||
    env.VITE_API_URL_PV ||
    ''
  const proxyTarget = env.VITE_PROXY_TARGET || DEFAULT_PROXY_TARGET

  return {
    plugins: [vue()],
    define: {
      __API_URL__: JSON.stringify(runtimeApiUrl),
    },
    server: {
      host: true, // Сделать сервер доступным снаружи контейнера (эквивалент 0.0.0.0)
      port: 5173, // Стандартный порт Vite
      strictPort: true, // Если порт занят, Vite не будет пытаться открыть другой случайный порт
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
