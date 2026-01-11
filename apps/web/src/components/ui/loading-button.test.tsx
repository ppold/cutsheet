import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { LoadingButton } from "./loading-button"

describe("LoadingButton", () => {
  describe("default state", () => {
    it("renders children when not loading", () => {
      render(<LoadingButton>Submit</LoadingButton>)

      expect(screen.getByRole("button").textContent).toContain("Submit")
    })

    it("is enabled by default", () => {
      render(<LoadingButton>Submit</LoadingButton>)

      expect(screen.getByRole("button").hasAttribute("disabled")).toBe(false)
    })

    it("does not show spinner when not loading", () => {
      const { container } = render(<LoadingButton>Submit</LoadingButton>)

      expect(container.querySelector(".animate-spin")).toBeNull()
    })
  })

  describe("loading state", () => {
    it("shows spinner when loading", () => {
      const { container } = render(
        <LoadingButton isLoading>Submit</LoadingButton>
      )

      expect(container.querySelector(".animate-spin")).toBeTruthy()
    })

    it("is disabled when loading", () => {
      render(<LoadingButton isLoading>Submit</LoadingButton>)

      expect(screen.getByRole("button").hasAttribute("disabled")).toBe(true)
    })

    it("shows loadingText when provided", () => {
      render(
        <LoadingButton isLoading loadingText="Submitting...">
          Submit
        </LoadingButton>
      )

      const button = screen.getByRole("button")
      expect(button.textContent).toContain("Submitting...")
    })

    it("shows children when loading but no loadingText", () => {
      render(<LoadingButton isLoading>Submit</LoadingButton>)

      expect(screen.getByRole("button").textContent).toContain("Submit")
    })

    it("spinner has aria-hidden for accessibility", () => {
      const { container } = render(
        <LoadingButton isLoading>Submit</LoadingButton>
      )

      const spinner = container.querySelector(".animate-spin")
      expect(spinner?.getAttribute("aria-hidden")).toBe("true")
    })
  })

  describe("disabled state", () => {
    it("respects disabled prop when not loading", () => {
      render(<LoadingButton disabled>Submit</LoadingButton>)

      expect(screen.getByRole("button").hasAttribute("disabled")).toBe(true)
    })

    it("remains disabled when both disabled and isLoading", () => {
      render(
        <LoadingButton disabled isLoading>
          Submit
        </LoadingButton>
      )

      expect(screen.getByRole("button").hasAttribute("disabled")).toBe(true)
    })
  })

  describe("button variants", () => {
    it("passes variant prop to Button", () => {
      render(<LoadingButton variant="destructive">Delete</LoadingButton>)

      const button = screen.getByRole("button")
      expect(button.getAttribute("data-variant")).toBe("destructive")
    })

    it("passes size prop to Button", () => {
      render(<LoadingButton size="sm">Submit</LoadingButton>)

      const button = screen.getByRole("button")
      expect(button.getAttribute("data-size")).toBe("sm")
    })
  })
})
