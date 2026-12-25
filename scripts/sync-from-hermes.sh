#!/usr/bin/env bash
# Sync shared Model Studio plugin source from a Hermes checkout into this
# standalone OpenCode plugin repo.
#
# Usage:
#   scripts/sync-from-hermes.sh [--check] [--allow-dirty] <hermes-checkout-or-plugin-dir>
#
# The Hermes workspace is the source of truth for shared code. This script
# mirrors it here, rebuilds, runs tests, and shows the resulting git diff.
# It never commits or pushes; review the diff and commit yourself.
#
# Shared (copied verbatim, deletions mirrored):
#   src/                          entire tree, incl. the Hermes adapter
#   gui/init.ts gui/embed.ts gui/plugin.toml
#   tsconfig.json tsconfig.gui.json tsconfig.server.json
#   vite.config.ts vite.embed.config.ts
#   index.js dubias-detector.cjs dubias-detector.d.cts
# Shared with path transform (Hermes layout -> standalone layout):
#   tests/*.mjs already present here, from <hermes>/tests/
#     (rewrites "plugins/local-model-info/" prefixes, ../node_modules requires)
#   scripts/build-opencode-embed.mjs, from <hermes>/scripts/
#     (rewrites the plugin root path)
# Never touched (standalone-only or rebuilt):
#   README.md docs/ .gitignore package.json package-lock.json
#   scripts/import-hermes-providers.mjs scripts/sync-from-hermes.sh
#   dist/ gui/init.js   (rebuilt by npm run build:opencode)
# Hermes-only files are not copied: vite.hermes.config.ts, *.cjs legacy
# entry points (explorer/picker/gui-experimental), artificial-analysis.js,
# metadata.js, install/rollback PowerShell scripts, Hermes test suites.
#
# package.json intentionally differs (name, private, description, build
# script paths, Hermes-only build scripts). If dependencies or shared
# scripts change on the Hermes side, port that change by hand; --check
# prints the package.json diff for review but does not count it as drift.
#
# --check  report drift without writing; exit 1 if shared files drift.
set -euo pipefail

CHECK=0
ALLOW_DIRTY=0
HERMES_ARG=""
for arg in "$@"; do
  case "$arg" in
    --check) CHECK=1 ;;
    --allow-dirty) ALLOW_DIRTY=1 ;;
    -h|--help) sed -n '2,40p' "$0"; exit 0 ;;
    *) HERMES_ARG="$arg" ;;
  esac
done
[ -n "$HERMES_ARG" ] || { echo "usage: $0 [--check] [--allow-dirty] <hermes-checkout-or-plugin-dir>" >&2; exit 2; }

REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO"

# Accept either the Hermes repo root or the plugin directory itself.
if [ -d "$HERMES_ARG/plugins/local-model-info/src" ]; then
  HERMES_ROOT="$(cd "$HERMES_ARG" && pwd)"
  PLUGIN="$HERMES_ROOT/plugins/local-model-info"
elif [ -d "$HERMES_ARG/src" ] && [ -d "$HERMES_ARG/../../tests" ]; then
  PLUGIN="$(cd "$HERMES_ARG" && pwd)"
  HERMES_ROOT="$(cd "$PLUGIN/../.." && pwd)"
else
  echo "error: $HERMES_ARG is neither a Hermes checkout nor the local-model-info plugin dir" >&2
  exit 2
fi
echo "Hermes plugin: $PLUGIN"
echo "Standalone:    $REPO"

SHARED_FILES=(
  gui/init.ts gui/embed.ts gui/plugin.toml
  tsconfig.json tsconfig.gui.json tsconfig.server.json
  vite.config.ts vite.embed.config.ts
  index.js dubias-detector.cjs dubias-detector.d.cts
)

# Transformed copies: source path -> dest path, via a sed program.
transform_test() { sed -e 's#plugins/local-model-info/##g' -e "s#require('\.\./node_modules/#require('#g" "$1"; }
transform_build_script() { sed 's#"\.\./plugins/local-model-info"#".."#' "$1"; }

drift=0
report_drift() { echo "DRIFT: $1"; drift=1; }

check_tree() {
  # $1 = source dir, $2 = dest dir, $3 = label
  local out
  out="$(diff -rq "$1" "$2" 2>&1 || true)"
  if [ -n "$out" ]; then
    echo "$out" | sed "s#^#  [$3] #"
    report_drift "$3 differs"
  fi
}

check_file() {
  # $1 = source, $2 = dest
  if [ ! -f "$1" ]; then report_drift "missing in Hermes: $1"; return; fi
  if ! cmp -s "$1" "$2"; then report_drift "$2"; fi
}

check_transformed() {
  # $1 = transform fn, $2 = source, $3 = dest
  if [ ! -f "$2" ]; then report_drift "missing in Hermes: $2"; return; fi
  if ! "$1" "$2" | cmp -s - "$3"; then report_drift "$3 (after path transform)"; fi
}

echo "== Checking shared files =="
check_tree "$PLUGIN/src" "$REPO/src" "src/"
for f in "${SHARED_FILES[@]}"; do check_file "$PLUGIN/$f" "$REPO/$f"; done
for t in "$REPO"/tests/*.mjs; do
  check_transformed transform_test "$HERMES_ROOT/tests/$(basename "$t")" "$t"
done
check_transformed transform_build_script \
  "$HERMES_ROOT/scripts/build-opencode-embed.mjs" \
  "$REPO/scripts/build-opencode-embed.mjs"

# Informational only: Hermes OpenCode tests not mirrored here, and the
# intentional package.json differences.
extra_tests=""
for t in "$HERMES_ROOT"/tests/opencode-*.mjs "$HERMES_ROOT"/tests/opencode-*.cjs; do
  [ -e "$t" ] || continue
  [ -e "$REPO/tests/$(basename "$t")" ] || extra_tests="$extra_tests $(basename "$t")"
done
[ -n "$extra_tests" ] && echo "info: Hermes opencode tests not in standalone:$extra_tests"
if ! cmp -s "$PLUGIN/package.json" "$REPO/package.json"; then
  echo "info: package.json differs (expected; review deps/scripts by hand):"
  diff "$PLUGIN/package.json" "$REPO/package.json" | sed 's/^/  /' || true
fi

if [ "$CHECK" = 1 ]; then
  if [ "$drift" = 1 ]; then echo "== Drift found (no files written) =="; exit 1; fi
  echo "== No drift in shared files =="
  exit 0
fi

if [ "$drift" = 0 ]; then
  echo "== Already in sync; nothing to copy =="
else
  if [ "$ALLOW_DIRTY" = 0 ] && [ -n "$(git status --porcelain -- . ':(exclude)scripts/sync-from-hermes.sh')" ]; then
    echo "error: standalone working tree is dirty; commit/stash first or pass --allow-dirty" >&2
    git status --short
    exit 1
  fi
  echo "== Syncing =="
  rsync -a --delete "$PLUGIN/src/" "$REPO/src/"
  for f in "${SHARED_FILES[@]}"; do cp "$PLUGIN/$f" "$REPO/$f"; done
  for t in "$REPO"/tests/*.mjs; do
    transform_test "$HERMES_ROOT/tests/$(basename "$t")" > "$t"
  done
  transform_build_script "$HERMES_ROOT/scripts/build-opencode-embed.mjs" \
    > "$REPO/scripts/build-opencode-embed.mjs"
fi

echo "== Rebuilding (one core) =="
export PATH="$HOME/.local/bin:$PATH"
if command -v taskset >/dev/null 2>&1; then
  taskset -c 0 nice -n 10 npm run build:opencode
else
  nice -n 10 npm run build:opencode
fi

echo "== Running tests =="
if command -v taskset >/dev/null 2>&1; then
  taskset -c 0 nice -n 10 node --test tests/
else
  nice -n 10 node --test tests/
fi

echo "== Git diff summary =="
git status --short
git diff --stat
echo "Review the diff, then commit and push manually."
