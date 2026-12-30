#!/bin/bash
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0

if ! command -v docker > /dev/null || ! command -v dockerd > /dev/null; then
  echo "Docker is not installed here, so images cannot be built."
  exit 0
fi

responds() {
  timeout 5 docker info > /dev/null 2>&1
}

responds && exit 0

# Copied out of the checkout, so that switching branches cannot remove it from under the daemon.
source="$(dirname "${BASH_SOURCE[0]}")/../../tools/factory/runc-with-proxy-ca.sh"
wrapper="${FACTORY_RUNC_WRAPPER:-/tmp/factory-runc-with-proxy-ca.sh}"
if ! install -m 755 "$source" "$wrapper" 2> /dev/null; then
  echo "Docker did not start, so images cannot be built. Could not copy $source to $wrapper"
  exit 0
fi

log="${DOCKERD_LOG:-/tmp/factory-dockerd.log}"
DOCKER_BUILDKIT_RUNC_COMMAND="$wrapper" setsid dockerd < /dev/null > "$log" 2>&1 &
daemon=$!

deadline=$((SECONDS + ${DOCKER_WAIT_SECONDS:-20}))
while [ "$SECONDS" -le "$deadline" ] && kill -0 "$daemon" 2> /dev/null; do
  responds && exit 0
  sleep 0.2
done

echo "Docker did not start, so images cannot be built. See $log"
exit 0
