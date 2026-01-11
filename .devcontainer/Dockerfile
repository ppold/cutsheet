FROM mcr.microsoft.com/devcontainers/base:1-bookworm

# Install Playwright system dependencies first (changes rarely, better layer caching)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libatspi2.0-0 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libx11-6 \
    libxcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxkbcommon0 \
    libxrandr2 \
    libxshmfence1 \
    # WebKit dependencies
    libwoff1 \
    libvpx7 \
    libevent-2.1-7 \
    libopus0 \
    libgstreamer1.0-0 \
    libgstreamer-plugins-base1.0-0 \
    libharfbuzz-icu0 \
    libenchant-2-2 \
    libsecret-1-0 \
    libhyphen0 \
    libmanette-0.2-0 \
    libflite1 \
    libgles2 \
    gstreamer1.0-libav \
    # Additional WebKit dependencies (Playwright 1.57+)
    libgtk-4-1 \
    libgraphene-1.0-0 \
    libxslt1.1 \
    libgstreamer-gl1.0-0 \
    libgstreamer-plugins-bad1.0-0 \
    libwebpdemux2 \
    libavif15 \
    && rm -rf /var/lib/apt/lists/*

# Install Bun for vscode user
RUN su vscode -c "curl -fsSL https://bun.sh/install | bash"
ENV PATH="/home/vscode/.bun/bin:${PATH}"

# Install OpenCode CLI for vscode user and pre-create directories for volume mounts
RUN su vscode -c "curl -fsSL https://opencode.ai/install | bash" \
    && mkdir -p /home/vscode/.local/share /home/vscode/.local/state /home/vscode/.config \
    /home/vscode/.cache/ms-playwright /home/vscode/.bun/install/cache \
    && chown -R vscode:vscode /home/vscode/.local /home/vscode/.config /home/vscode/.cache /home/vscode/.bun
ENV PATH="/home/vscode/.opencode/bin:${PATH}"
