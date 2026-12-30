#!/bin/bash
# runc for BuildKit: lets build steps trust the cloud sandbox's proxy, leaving nothing in the image.
set -euo pipefail

bundle="${FACTORY_CA_BUNDLE:-/root/.ccr/ca-bundle.crt}"
inside=/dev/factory-ca.crt

previous=
config=
for argument in "$@"; do
  case "$previous" in --bundle | -b) config="$argument/config.json" ;; esac
  previous="$argument"
done

if [ -f "$bundle" ] && [ -f "$config" ]; then
  updated="$(jq --arg source "$bundle" --arg inside "$inside" '
    .mounts += [{destination: $inside, type: "bind", source: $source, options: ["bind", "ro"]}]
    | .process.env += ["NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE", "CURL_CA_BUNDLE" | "\(.)=\($inside)"]
  ' "$config")"
  printf '%s' "$updated" > "$config"
fi

exec runc "$@"
