#!/bin/sh
# Сгенерировать .env.local для Vite из переменных юнита Unitman.
#
# Unitman передаёт переменные юнита в prepare/up как UNITMAN_<ID>, а
# переменные проекта — как UNITMAN_PV_<ID>. В некоторых версиях та же
# переменная доступна и под своим «сырым» именем (VITE_API_URL). Скрипт
# поддерживает оба варианта и никогда не перезаписывает непустое значение
# пустым: это защищает .env.local при повторном `up` без переменных.
set -eu

# Адрес API по умолчанию — DNS-имя юнита бэкенда в сети Unitman (то же, что
# использует Vite-прокси). localhost не подходит: 8081 не публикуется на хосте,
# в браузере такой запрос падает с ERR_CONNECTION_REFUSED.
# Помощник Unitman может подставить сюда ссылку на живой юнит.
DEFAULT_API_URL="http://todoback.exunit-php:8081/api"

pick() {
    for name in "$@"; do
        eval "candidate=\${$name-}"
        if [ -n "${candidate:-}" ]; then
            printf '%s' "$candidate"
            return 0
        fi
    done
    return 0
}

# Диагностика: при запуске Unitman печатает это в лог сборки юнита.
for name in UNITMAN_VITE_API_URL UNITMAN_PV_VITE_API_URL VITE_API_URL VITE_API_URL_PV; do
    eval "current=\${$name-}"
    printf '[prepare-env] %s=%s\n' "$name" "${current:-<empty>}"
done

api_url="$(pick UNITMAN_VITE_API_URL UNITMAN_PV_VITE_API_URL VITE_API_URL VITE_API_URL_PV)"
api_url_pv="$(pick UNITMAN_PV_VITE_API_URL VITE_API_URL_PV)"

# Если prepare запускается повторно без переменных, сохраняем прошлые
# значения, чтобы не сломать уже работающий dev-сервер.
if [ -z "$api_url" ] && [ -f .env.local ]; then
    old_url="$(sed -n 's/^VITE_API_URL=//p' .env.local | head -n 1)"
    old_pv="$(sed -n 's/^VITE_API_URL_PV=//p' .env.local | head -n 1)"
    if [ -n "$old_url" ]; then
        api_url="$old_url"
    fi
    if [ -n "$old_pv" ]; then
        api_url_pv="$old_pv"
    fi
fi

# Ни переменной, ни прошлого значения нет — берём адрес бэкенда по умолчанию,
# чтобы фронт не уходил на собственный origin (`/api`).
if [ -z "$api_url" ]; then
    api_url="$DEFAULT_API_URL"
fi

{
    printf 'VITE_API_URL=%s\n' "$api_url"
    printf 'VITE_API_URL_PV=%s\n' "$api_url_pv"
} > .env.local

echo "[prepare-env] VITE_API_URL=${api_url}"
