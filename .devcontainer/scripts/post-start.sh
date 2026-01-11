#!/bin/bash
set -e

# Fix IPv6 localhost resolution (only if needed)
if grep -q '^::1.*localhost' /etc/hosts 2>/dev/null; then
  echo "Fixing IPv6 localhost resolution..."
  # Use cp instead of sed -i (which fails on Docker bind-mounted /etc/hosts)
  grep -v '^::1.*localhost' /etc/hosts | sudo tee /etc/hosts.tmp > /dev/null
  sudo cp /etc/hosts.tmp /etc/hosts
  sudo rm /etc/hosts.tmp
fi

# Create symlink for host path compatibility
if [ -n "$HOST_WORKSPACE_PATH" ] && [ "$HOST_WORKSPACE_PATH" != "/workspace" ]; then
  echo "Creating symlink for host path compatibility..."
  sudo mkdir -p "$(dirname "$HOST_WORKSPACE_PATH")"
  sudo ln -sfn /workspace "$HOST_WORKSPACE_PATH"
fi

# Start OpenCode server first (doesn't conflict with bun)
echo "Starting OpenCode server on port 7654..."
cd /workspace && setsid /home/vscode/.opencode/bin/opencode serve --port 7654 > /tmp/opencode-serve.log 2>&1 &

# Install dependencies
echo "Installing dependencies..."
bun install
echo "Dependencies installed."

# Install Playwright browsers (required for MCP and E2E tests)
PLAYWRIGHT_CACHE="${HOME}/.cache/ms-playwright"
if ls "${PLAYWRIGHT_CACHE}"/chromium-* "${PLAYWRIGHT_CACHE}"/webkit-* >/dev/null 2>&1; then
  echo "Playwright browsers already installed."
else
  echo "Installing Playwright browsers..."
  bunx playwright install chromium webkit
  echo "Playwright browsers installed."
fi

# Wait for OpenCode server
echo "Waiting for OpenCode server..."
for _ in {1..30}; do
  curl -s http://localhost:7654 > /dev/null 2>&1 && echo "OpenCode server ready." && break
  sleep 0.5
done

echo "Ready for development."
