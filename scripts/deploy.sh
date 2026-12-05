#!/usr/bin/env bash
# Deploys Strongroom to Onyx. Ships only non-test files (addpkg would
# otherwise upload *_test.gno too). Usage: scripts/deploy.sh [p/multisig r/strongroom r/taproom]
set -euo pipefail
cd "$(dirname "$0")/../gno"

KEY=${KEY:-strongroom}
HOME_DIR=${GNOKEY_HOME:-$HOME/.strongroom/gnokey}
REMOTE=${REMOTE:-https://rpc.onyx.testnets.gno.land:443}
CHAIN=${CHAIN:-onyx-1}
NS=g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew
PKGS=${*:-p/multisig r/strongroom r/taproom}

for dir in $PKGS; do
  case $dir in
    p/multisig) path=gno.land/p/$NS/strongroom/multisig ;;
    r/*)        path=gno.land/r/$NS/${dir#r/} ;;
  esac
  tmp=$(mktemp -d)
  find "$dir" -maxdepth 1 -type f \( -name '*.gno' -o -name 'gnomod.toml' \) ! -name '*_test.gno' -exec cp {} "$tmp" \;
  echo "==> $path ($(ls "$tmp" | tr '\n' ' '))"
  printf '%s\n' "${GNOKEY_PASSWORD:?set GNOKEY_PASSWORD}" | gnokey maketx addpkg \
    -pkgpath "$path" -pkgdir "$tmp" \
    -gas-fee 1000000ugnot -gas-wanted 200000000 -max-deposit 100000000ugnot \
    -chainid "$CHAIN" -remote "$REMOTE" -home "$HOME_DIR" \
    -insecure-password-stdin "$KEY"
  rm -rf "$tmp"
done
