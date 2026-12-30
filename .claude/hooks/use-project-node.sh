#!/bin/bash
project_node="${PROJECT_NODE:-/opt/node26}"

if [ "$CLAUDE_CODE_REMOTE" != "true" ] && [ "$FACTORY_SESSION" != "true" ]; then
  exit 0
fi

if [ ! -x "$project_node/bin/node" ]; then
  echo "Node 26 is not installed here. Run tools/factory/cloud-setup.sh as the setup script of this cloud environment."
  exit 0
fi

echo "export PATH=\"$project_node/bin:\$PATH\"" >> "$CLAUDE_ENV_FILE"
