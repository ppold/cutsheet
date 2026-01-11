#!/bin/bash
set -e

PROJECT_NAME=$(grep -m1 '"name":' /workspace/package.json | sed 's/.*"name": *"\([^"]*\)".*/\1/')

echo "Setting up credentials (project: $PROJECT_NAME)..."

# Copy auth into the bind-mounted opencode data directory
cp /tmp/host-opencode-auth.json ~/.local/share/opencode/auth.json

mkdir -p ~/.local/state/opencode
cp /tmp/host-opencode-kv.json ~/.local/state/opencode/kv.json
cp /tmp/host-opencode-model.json ~/.local/state/opencode/model.json

mkdir -p ~/.config/opencode
cp -r /tmp/host-opencode-config/* ~/.config/opencode/
if [ -f ~/.config/opencode/package.json ]; then
  cd ~/.config/opencode && bun install
fi

mkdir -p ~/.alchemy/credentials/$PROJECT_NAME
cp /tmp/host-alchemy-config.json ~/.alchemy/config.json
cp /tmp/host-alchemy-cloudflare.json ~/.alchemy/credentials/$PROJECT_NAME/cloudflare.json

echo "Installing Claude Code CLI..."
curl -fsSL https://claude.ai/install.sh | bash

echo "Installing project dependencies..."
cd /workspace && bun install

echo "Container setup complete."
