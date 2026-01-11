import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  focusChatInput,
  focusSection,
  getVisibleSections,
  isFormElement,
  openSidebarAndFocusSearch,
} from "./dom-focus"

describe("dom-focus", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ""
  })

  describe("isFormElement", () => {
    it("should return true for input elements", () => {
      const input = document.createElement("input")
      expect(isFormElement(input)).toBe(true)
    })

    it("should return true for textarea elements", () => {
      const textarea = document.createElement("textarea")
      expect(isFormElement(textarea)).toBe(true)
    })

    it("should return true for select elements", () => {
      const select = document.createElement("select")
      expect(isFormElement(select)).toBe(true)
    })

    it("should return false for div elements", () => {
      const div = document.createElement("div")
      document.body.appendChild(div)
      const result = isFormElement(div)
      expect(result).toBe(false)
    })

    it("should return false for button elements", () => {
      const button = document.createElement("button")
      document.body.appendChild(button)
      expect(isFormElement(button)).toBe(false)
    })
  })

  describe("focusChatInput", () => {
    it("should focus chat input when it exists", () => {
      const input = document.createElement("textarea")
      input.setAttribute("data-chat-input", "")
      document.body.appendChild(input)

      const result = focusChatInput()

      expect(result).toBe(true)
      expect(document.activeElement).toBe(input)
    })

    it("should return false when no chat input exists", () => {
      const result = focusChatInput()

      expect(result).toBe(false)
    })
  })

  describe("getVisibleSections", () => {
    it("should return visible section IDs", () => {
      const section1 = document.createElement("div")
      const section2 = document.createElement("div")
      const hiddenSection = document.createElement("div")

      section1.id = "content-area"
      section2.id = "sidebar"
      hiddenSection.id = "header"

      section1.style.display = "block"
      section2.style.display = "block"
      hiddenSection.style.display = "none"

      document.body.appendChild(section1)
      document.body.appendChild(section2)
      document.body.appendChild(hiddenSection)

      const result = getVisibleSections()

      expect(result).toContain("content-area")
      expect(result).toContain("sidebar")
      expect(result).not.toContain("header")
    })

    it("should return empty array when no sections exist", () => {
      const result = getVisibleSections()

      expect(result).toEqual([])
    })
  })

  describe("focusSection", () => {
    it("should focus first focusable element in section", () => {
      const section = document.createElement("div")
      section.id = "content-area"

      const button = document.createElement("button")
      button.textContent = "Test Button"

      section.appendChild(button)
      document.body.appendChild(section)

      const result = focusSection("content-area")

      expect(result).toBe(true)
      expect(document.activeElement).toBe(button)
    })

    it("should handle sections with nested focusable elements", () => {
      const section = document.createElement("div")
      section.id = "sidebar"

      const container = document.createElement("div")
      const input = document.createElement("input")

      container.appendChild(input)
      section.appendChild(container)
      document.body.appendChild(section)

      const result = focusSection("sidebar")

      expect(result).toBe(true)
      expect(document.activeElement).toBe(input)
    })

    it("should do nothing when section doesn't exist", () => {
      const result = focusSection("content-area")

      expect(result).toBe(false)
    })
  })

  describe("openSidebarAndFocusSearch", () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <input data-search-input type="text" />
        <button id="open-sidebar">Open Sidebar</button>
      `
    })

    it("should focus search input when visible", () => {
      const mockCallback = vi.fn()
      const onResult = vi.fn()

      openSidebarAndFocusSearch(mockCallback, onResult)

      expect(document.activeElement?.getAttribute("data-search-input")).toBe("")
      expect(onResult).toHaveBeenCalledWith(true)
    })

    it("should call onOpenSidebar and attempt focus", () => {
      const mockCallback = vi.fn()
      const onResult = vi.fn()

      openSidebarAndFocusSearch(mockCallback, onResult)

      expect(mockCallback).toHaveBeenCalled()
      expect(onResult).toHaveBeenCalledWith(true)
    })

    it("should call onResult with false when search input not found", () => {
      document.body.innerHTML = ""
      const mockCallback = vi.fn()
      const onResult = vi.fn()

      openSidebarAndFocusSearch(mockCallback, onResult)

      expect(onResult).toHaveBeenCalledWith(false)
    })
  })
})
