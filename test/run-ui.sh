#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
TEST_DIR="$(mktemp -d /tmp/totp-ui-check.XXXXXX)"
UI_TEST_LOG="${UI_TEST_LOG:-$PROJECT_DIR/test-results/ui-smoke.log}"
trap 'rm -rf -- "$TEST_DIR"' EXIT

mkdir -p "$TEST_DIR/config/glib-2.0/settings" "$TEST_DIR/data" "$TEST_DIR/cache" "$TEST_DIR/runtime"
mkdir -p "$(dirname -- "$UI_TEST_LOG")"
chmod 700 "$TEST_DIR/runtime"
cat > "$TEST_DIR/config/glib-2.0/settings/keyfile" <<'EOF'
[org/gnome/shell]
enabled-extensions=[]
disable-user-extensions=true
start-in-overview=false

[org/gnome/desktop/interface]
enable-animations=false
EOF

# Keep the user's extensions and preferences out of the test compositor.
set +e
XDG_CONFIG_HOME="$TEST_DIR/config" \
XDG_DATA_HOME="$TEST_DIR/data" \
XDG_CACHE_HOME="$TEST_DIR/cache" \
XDG_RUNTIME_DIR="$TEST_DIR/runtime" \
XDG_CURRENT_DESKTOP=GNOME \
GSETTINGS_BACKEND=keyfile \
NO_AT_BRIDGE=1 \
timeout --kill-after=5s 45s env -u DISPLAY -u WAYLAND_DISPLAY -u DBUS_SESSION_BUS_ADDRESS dbus-run-session -- \
    gnome-shell --headless --virtual-monitor=1280x720 \
    --wayland-display="totp-ui-check-$$" \
    --automation-script="$PROJECT_DIR/test/ui-smoke.js" 2>&1 | tee "$UI_TEST_LOG"
test_status=${PIPESTATUS[0]}
set -e
if (( test_status != 0 )); then
    exit "$test_status"
fi

# A compositor exiting without executing the assertions is not a passing test.
if ! grep -Fxq 'TOTP UI smoke checks passed' "$UI_TEST_LOG"; then
    printf '%s\n' 'UI tests did not reach the completion marker.' >&2
    exit 1
fi
