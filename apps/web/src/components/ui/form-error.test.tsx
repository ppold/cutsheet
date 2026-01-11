import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { FormError } from "./form-error"

describe("FormError", () => {
  describe("rendering", () => {
    it.each([
      null,
      undefined,
      "",
    ])("renders nothing when message is %s", (message) => {
      const { container } = render(<FormError message={message} />)

      expect(container.firstChild).toBeNull()
    })

    it("renders message when provided", () => {
      render(<FormError message="Something went wrong" />)

      expect(screen.getByText("Something went wrong")).toBeTruthy()
    })
  })

  describe("accessibility", () => {
    it("has role=alert for screen readers", () => {
      render(<FormError message="Error occurred" />)

      expect(screen.getByRole("alert")).toBeTruthy()
    })

    it("has aria-live=polite for announcements", () => {
      render(<FormError message="Error occurred" />)

      const alert = screen.getByRole("alert")
      expect(alert.getAttribute("aria-live")).toBe("polite")
    })
  })

  describe("styling", () => {
    it("applies custom className", () => {
      render(<FormError className="mt-4" message="Error" />)

      const alert = screen.getByRole("alert")
      expect(alert.classList.contains("mt-4")).toBe(true)
    })

    it("has destructive styling by default", () => {
      render(<FormError message="Error" />)

      const alert = screen.getByRole("alert")
      expect(
        alert.classList.contains("text-destructive-muted-foreground")
      ).toBe(true)
    })
  })
})
