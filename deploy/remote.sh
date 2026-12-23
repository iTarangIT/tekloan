#!/usr/bin/env bash
# Runs on the server. Usage: bash remote.sh <release-id>
# A newly uploaded release is unpacked and installed first. An id that is already
# in releases/ is just switched to, which is how you roll back.
set -eo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"
source ./config.env

# SSH commands don't load the login profile, so find Node when nvm manages it.
if [ -s "$HOME/.nvm/nvm.sh" ]; then source "$HOME/.nvm/nvm.sh"; fi

id="${1:?usage: remote.sh <release-id>}"
[[ "$id" =~ ^[A-Za-z0-9._-]+$ && "$id" != .* ]] || { echo "Bad release id"; exit 1; }

releases="$APP_ROOT/releases"
release="$releases/$id"
package="$APP_ROOT/incoming/$id.tgz"
env_file="$APP_ROOT/shared/.env.local"

[ -f "$env_file" ] || { echo "Missing $env_file"; exit 1; }

if [ -f "$package" ]; then
  mkdir -p "$release"
  tar xzf "$package" -C "$release"
  rm -f "$package"
  ln -sfn "$env_file" "$release/.env.local"
  (cd "$release" && npm ci --no-audit --no-fund)
  touch "$release/.ready"
fi
[ -f "$release/.ready" ] || { echo "Release $id is not on this server or is incomplete"; exit 1; }

start() {
  pm2 delete "$APP_NAME" >/dev/null 2>&1 || true
  pm2 start "$1/node_modules/next/dist/bin/next" --name "$APP_NAME" --cwd "$1" \
    -- start -H 127.0.0.1 -p "$PORT"
}

status() { curl -s -o /dev/null -m 5 -w '%{http_code}' "$@" || true; }

healthy() {
  local page api
  for _ in $(seq 20); do
    page="$(status "http://127.0.0.1:$PORT$HEALTH_PATH")"
    # An empty form must be rejected with 400. It proves the API and its
    # database settings load, without saving a row or sending an SMS.
    api="$(status -X POST -H 'Content-Type: application/json' -d '{}' \
      "http://127.0.0.1:$PORT/api/connect")"
    if [ "$page" = 200 ] && [ "$api" = 400 ]; then return 0; fi
    sleep 2
  done
  echo "Health check failed: page=$page (want 200), api=$api (want 400)"
  return 1
}

previous="$(readlink "$APP_ROOT/current" || true)"

if ! { start "$release" && healthy; }; then
  pm2 logs "$APP_NAME" --lines 30 --nostream || true
  if [ -n "$previous" ] && [ "$previous" != "$release" ]; then
    echo "Going back to $(basename "$previous")"
    start "$previous"
    if healthy; then pm2 save; else echo "The previous release is failing too"; fi
  fi
  exit 1
fi

ln -sfn "$release" "$APP_ROOT/current"
pm2 save

# Keep the five newest releases, and always the running one.
ls -1t "$releases" | tail -n +6 | while read -r old; do
  if [ "$old" != "$id" ]; then rm -rf "${releases:?}/$old"; fi
done

echo "LIVE: $id"
