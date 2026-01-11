#!/usr/bin/env bash
set -e

CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/comment-checker-hook/bin"
BINARY_NAME="comment-checker"
BINARY_PATH="$CACHE_DIR/$BINARY_NAME"
VERSION="0.4.1"

get_platform_info() {
    local os arch ext
    case "$(uname -s)" in
        Darwin) os="darwin" ;;
        Linux) os="linux" ;;
        *) echo "Unsupported OS" >&2; exit 0 ;;
    esac

    case "$(uname -m)" in
        arm64|aarch64) arch="arm64" ;;
        x86_64|amd64) arch="amd64" ;;
        *) echo "Unsupported architecture" >&2; exit 0 ;;
    esac

    ext="tar.gz"
    echo "$os $arch $ext"
}

ensure_binary() {
    if [[ -x "$BINARY_PATH" ]]; then
        return 0
    fi

    mkdir -p "$CACHE_DIR"

    read -r os arch ext <<< "$(get_platform_info)"
    local asset_name="comment-checker_v${VERSION}_${os}_${arch}.${ext}"
    local download_url="https://github.com/code-yeongyu/go-claude-code-comment-checker/releases/download/v${VERSION}/${asset_name}"

    echo "[comment-checker] Downloading binary..." >&2

    local archive_path="$CACHE_DIR/$asset_name"
    if ! curl -fsSL "$download_url" -o "$archive_path"; then
        echo "[comment-checker] Failed to download binary" >&2
        exit 0
    fi

    tar -xzf "$archive_path" -C "$CACHE_DIR"
    rm -f "$archive_path"
    chmod +x "$BINARY_PATH"

    echo "[comment-checker] Binary ready" >&2
}

ensure_binary

[[ -x "$BINARY_PATH" ]] && exec "$BINARY_PATH"
