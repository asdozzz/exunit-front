#!/bin/sh
# Сгенерировать .env.local для Vite из переменных юнита Unitman.
#
# Unitman передаёт переменные юнита в prepare/up как UNITMAN_<ID>, а
# переменные проекта — как UNITMAN_PV_<ID>. В некоторых версиях та же
# переменная доступна и под своим «сырым» именем (VITE_API_URL). Скрипт
# поддерживает оба варианта и никогда не перезаписывает непустое значение
# пустым: это защищает .env.local при повторном `up` без переменных.
set -eu

pick() {
    for name in "$@"; do
        eval "value=\${$name-}"
        if [ -n "${value:-}" ]; then
            printf '%s' "$value"
            return 0
        fi
    done
    return 0
}

api_url="$(pick UNITMAN_VITE_API_URL UNITMAN_PV_VITE_API_URL VITE_API_URL VITE_API_URL_PV)"
api_url_pv="$(pick UNITMAN_PV_VITE_API_URL VITE_API_URL_PV)"

# Если prepare запускается повторно без переменных, сохраняем прошлые
# значения, чтобы не сломать уже работающий dev-сервер.
if [ -z "$api_url" ] && [ -f .env.local ]; then
    old_url="$(sed -n 's/^VITE_API_URL=//p' .env.local | head -n 1)"
    old_pv="$(sed -n 's/^VITE_API_URL_PV=//p' .env.local | head -n 1)"
    [ -n "$old_url" ] && api_url="$old_url"
    [ -n "$old_pv" ] && api_url_pv="$old_pv"
fi

{
    printf 'VITE_API_URL=%s\n' "$api_url"
    printf 'VITE_API_URL_PV=%s\n' "$api_url_pv"
} > .env.local

echo "[prepare-env] VITE_API_URL=${api_url:-<empty>}"
