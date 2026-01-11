#!/bin/bash
# Runs on host before container creation
# Prepares credential files for mounting into the container

set -e

PROJECT_NAME=$(basename "$PWD")

echo "Preparing host credentials for devcontainer (project: $PROJECT_NAME)..."

# OpenCode auth
mkdir -p ~/.local/share/opencode
touch ~/.local/share/opencode/auth.json

# OpenCode state (new config format)
mkdir -p ~/.local/state/opencode
touch ~/.local/state/opencode/kv.json
touch ~/.local/state/opencode/model.json

# Alchemy credentials
mkdir -p ~/.alchemy/credentials/$PROJECT_NAME
touch ~/.alchemy/credentials/$PROJECT_NAME/cloudflare.json

# Extract only the project's profile from Alchemy config (avoid exposing other profiles)
if command -v jq > /dev/null && [ -f ~/.alchemy/config.json ]; then
  jq --arg p "$PROJECT_NAME" '{version: .version, profiles: {($p): .profiles[$p]}}' ~/.alchemy/config.json > ~/.alchemy/config-$PROJECT_NAME-only.json
else
  touch ~/.alchemy/config-$PROJECT_NAME-only.json
fi

echo "Host credentials ready."
