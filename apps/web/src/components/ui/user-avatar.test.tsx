import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { UserAvatar } from "./user-avatar"

describe("UserAvatar", () => {
  const defaultProps = {
    userId: "usr_abc123",
    avatarHash: null,
    avatarPlaceholder: null,
    oauthImage: null,
    name: null,
  }

  describe("initials generation", () => {
    it("shows ? when name is null", () => {
      render(<UserAvatar {...defaultProps} name={null} />)

      expect(screen.getByText("?")).toBeTruthy()
    })

    it("shows single initial for single name", () => {
      render(<UserAvatar {...defaultProps} name="Alice" />)

      expect(screen.getByText("A")).toBeTruthy()
    })

    it("shows two initials for full name", () => {
      render(<UserAvatar {...defaultProps} name="Alice Smith" />)

      expect(screen.getByText("AS")).toBeTruthy()
    })

    it("truncates to two initials for long names", () => {
      render(<UserAvatar {...defaultProps} name="Alice Marie Smith Jones" />)

      expect(screen.getByText("AM")).toBeTruthy()
    })

    it("uppercases initials", () => {
      render(<UserAvatar {...defaultProps} name="alice smith" />)

      expect(screen.getByText("AS")).toBeTruthy()
    })

    it("shows empty fallback for empty string name", () => {
      const { container } = render(<UserAvatar {...defaultProps} name="" />)

      const fallback = container.querySelector('[data-slot="avatar-fallback"]')
      expect(fallback?.textContent).toBe("")
    })
  })

  describe("size classes", () => {
    it("applies default md size class", () => {
      const { container } = render(<UserAvatar {...defaultProps} />)

      expect(container.querySelector(".size-12")).toBeTruthy()
    })

    it.each([
      ["xs", "size-6"],
      ["sm", "size-8"],
      ["md", "size-12"],
      ["lg", "size-24"],
      ["xl", "size-48"],
    ] as const)("applies %s size class", (size, expectedClass) => {
      const { container } = render(<UserAvatar {...defaultProps} size={size} />)

      expect(container.querySelector(`.${expectedClass}`)).toBeTruthy()
    })
  })

  describe("blurred placeholder", () => {
    it("uses blurred SVG for avatar placeholder in fallback", () => {
      const { container } = render(
        <UserAvatar
          {...defaultProps}
          avatarPlaceholder="data:image/webp;base64,test"
        />
      )

      const img = container.querySelector('[data-slot="avatar-fallback"] img')
      expect(img?.getAttribute("src")).toContain("data:image/svg+xml,")
      expect(img?.getAttribute("src")).toContain("feGaussianBlur")
    })
  })

  describe("avatar slot", () => {
    it("renders avatar container with data-slot", () => {
      const { container } = render(<UserAvatar {...defaultProps} />)

      expect(container.querySelector('[data-slot="avatar"]')).toBeTruthy()
    })

    it("renders fallback with data-slot", () => {
      const { container } = render(<UserAvatar {...defaultProps} />)

      expect(
        container.querySelector('[data-slot="avatar-fallback"]')
      ).toBeTruthy()
    })
  })
})
