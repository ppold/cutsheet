#!/bin/bash
CHROMIUM_PATH=$(node -e "const { chromium } = require('@playwright/test'); console.log(chromium.executablePath())" 2>/dev/null)

if [ -n "$CHROMIUM_PATH" ] && [ -f "$CHROMIUM_PATH" ]; then
  exec npx -y chrome-devtools-mcp@latest --executablePath "$CHROMIUM_PATH" --headless "$@"
else
  exec npx -y chrome-devtools-mcp@latest --headless "$@"
fi
