#!/bin/bash
# Setup script for the factory's cloud environment. Requires nodejs.org in Allowed domains.
set -euo pipefail

node_version=26.15.1
node_sha256=1866b4e5a0116e006cdffd40c32980429760613406df18fa5e8900efd0a662cd
pnpm_version=12.31.0
install_folder=/opt/node26

if ! ldconfig -p | grep libatomic.so.1 > /dev/null; then
  apt-get update -qq
  apt-get install -y -qq libatomic1
fi

archive="$(mktemp)"
curl --fail --silent --show-error --location --retry 3 --output "$archive" \
  "https://nodejs.org/dist/v${node_version}/node-v${node_version}-linux-x64.tar.gz"
echo "${node_sha256}  ${archive}" | sha256sum --check --quiet

mkdir -p "$install_folder"
tar --extract --gzip --file "$archive" --directory "$install_folder" --strip-components=1
rm "$archive"

export PATH="${install_folder}/bin:${PATH}"
npm install --global --prefix "$install_folder" --no-audit --no-fund "pnpm@${pnpm_version}"

echo "Installed Node $(node --version) and pnpm $(pnpm --version)"
