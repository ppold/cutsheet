import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("#lib/auth-client", () => ({
  SESSION_QUERY_KEY: ["session"],
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

import { toast } from "sonner"
import { AvatarUpload } from "./avatar-upload"

const UPLOAD_PATTERN = /upload/i
const CHANGE_PATTERN = /change/i
const REMOVE_PATTERN = /remove/i
const MINUTES_PATTERN = /2 minutes/
const INVALID_FILE_TYPE_PATTERN = /invalid file type/i
const FILE_TOO_LARGE_PATTERN = /file too large/i

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

const defaultProps = {
  userId: "usr_abc123",
  avatarHash: null,
  avatarPlaceholder: null,
  avatarOrigin: null,
  oauthImage: null,
  name: "Test User",
}

describe("AvatarUpload", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  describe("button visibility", () => {
    it("shows Upload button when no avatar", () => {
      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      expect(screen.getByRole("button", { name: UPLOAD_PATTERN })).toBeTruthy()
      expect(screen.queryByRole("button", { name: CHANGE_PATTERN })).toBeNull()
      expect(screen.queryByRole("button", { name: REMOVE_PATTERN })).toBeNull()
    })

    it("shows Change and Remove buttons when avatar exists", () => {
      render(<AvatarUpload {...defaultProps} avatarHash="abcd1234" />, {
        wrapper: createWrapper(),
      })

      expect(screen.getByRole("button", { name: CHANGE_PATTERN })).toBeTruthy()
      expect(screen.getByRole("button", { name: REMOVE_PATTERN })).toBeTruthy()
      expect(screen.queryByRole("button", { name: UPLOAD_PATTERN })).toBeNull()
    })
  })

  describe("file validation", () => {
    it("rejects invalid file type", async () => {
      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const input = screen.getByLabelText("Upload avatar image")
      const invalidFile = new File(["test"], "test.txt", { type: "text/plain" })

      await userEvent.upload(input, invalidFile, { applyAccept: false })

      await waitFor(() => {
        expect(screen.getByRole("alert").textContent).toMatch(
          INVALID_FILE_TYPE_PATTERN
        )
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it("rejects file over 5MB", async () => {
      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const input = screen.getByLabelText("Upload avatar image")
      const largeFile = new File(
        [new ArrayBuffer(6 * 1024 * 1024)],
        "large.png",
        { type: "image/png" }
      )

      await userEvent.upload(input, largeFile)

      await waitFor(() => {
        expect(screen.getByRole("alert").textContent).toMatch(
          FILE_TOO_LARGE_PATTERN
        )
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it("accepts valid image file and uploads", async () => {
      const mockResponse = {
        ok: true,
        json: () =>
          Promise.resolve({
            avatarHash: "newhash1",
            avatarPlaceholder: "data:image/webp;base64,abc",
            avatarUrl: "/api/avatar/usr_abc123/newhash1/avatar-128",
          }),
      }
      vi.mocked(global.fetch).mockResolvedValue(mockResponse as Response)

      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const input = screen.getByLabelText("Upload avatar image")
      const validFile = new File(["fake-image-data"], "avatar.png", {
        type: "image/png",
      })

      await userEvent.upload(input, validFile)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith("/api/avatar", {
          method: "POST",
          body: expect.any(FormData),
        })
      })

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Avatar updated")
      })
    })
  })

  describe("upload error handling", () => {
    it("shows error toast on upload failure", async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        json: () => Promise.resolve({ message: "Server error" }),
      }
      vi.mocked(global.fetch).mockResolvedValue(mockResponse as Response)

      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const input = screen.getByLabelText("Upload avatar image")
      const validFile = new File(["fake-image-data"], "avatar.png", {
        type: "image/png",
      })

      await userEvent.upload(input, validFile)

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Server error")
      })
    })

    it("shows rate limit message with retry time", async () => {
      const mockResponse = {
        ok: false,
        status: 429,
        json: () => Promise.resolve({ data: { retryAfter: 120 } }),
      }
      vi.mocked(global.fetch).mockResolvedValue(mockResponse as Response)

      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const input = screen.getByLabelText("Upload avatar image")
      const validFile = new File(["fake-image-data"], "avatar.png", {
        type: "image/png",
      })

      await userEvent.upload(input, validFile)

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringMatching(MINUTES_PATTERN)
        )
      })
    })
  })

  describe("delete functionality", () => {
    it("calls delete endpoint when Remove clicked", async () => {
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
      } as Response)

      render(<AvatarUpload {...defaultProps} avatarHash="existing123" />, {
        wrapper: createWrapper(),
      })

      const removeButton = screen.getByRole("button", { name: REMOVE_PATTERN })
      await userEvent.click(removeButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith("/api/avatar", {
          method: "DELETE",
        })
      })

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Avatar removed")
      })
    })
  })

  describe("accessibility", () => {
    it("has accessible file input", () => {
      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const input = document.querySelector('input[type="file"]')
      expect(input?.getAttribute("aria-label")).toBe("Upload avatar image")
      expect(input?.getAttribute("aria-describedby")).toBe("avatar-help")
    })

    it("has live region for announcements", () => {
      render(<AvatarUpload {...defaultProps} />, { wrapper: createWrapper() })

      const liveRegion = document.querySelector('[aria-live="polite"]')
      expect(liveRegion).toBeTruthy()
      expect(liveRegion?.classList.contains("sr-only")).toBe(true)
    })
  })
})
