export const DOM_SELECTORS = {
  chatInput: "[data-chat-input]",
  searchInput: "[data-search-input]",
} as const

export function focusChatInput(): boolean {
  const input = document.querySelector<HTMLTextAreaElement>(
    DOM_SELECTORS.chatInput
  )
  if (input) {
    input.focus()
    return true
  }
  return false
}

export function focusSearchInput(): boolean {
  const input = document.querySelector<HTMLInputElement>(
    DOM_SELECTORS.searchInput
  )
  if (input) {
    input.focus()
    return true
  }
  return false
}

export function isFormElement(element: EventTarget | null): boolean {
  if (!element) {
    return false
  }
  if (!(element instanceof HTMLElement)) {
    return false
  }
  const tagName = element.tagName
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true
  }
  return element.isContentEditable === true
}

export const NAVIGATION_SECTIONS = [
  "sidebar",
  "content-area",
  "header",
] as const

export type NavigationSection = (typeof NAVIGATION_SECTIONS)[number]

export function isSectionVisible(sectionId: NavigationSection): boolean {
  const element = document.getElementById(sectionId)
  if (!element) {
    return false
  }

  const style = window.getComputedStyle(element)
  if (style.display === "none" || style.visibility === "hidden") {
    return false
  }

  if (sectionId === "sidebar") {
    const sidebarElement = element.closest("[data-state]")
    if (sidebarElement?.getAttribute("data-state") === "collapsed") {
      return false
    }
  }

  return true
}

export function getVisibleSections(): NavigationSection[] {
  return NAVIGATION_SECTIONS.filter(isSectionVisible)
}

export function focusSection(sectionId: NavigationSection): boolean {
  const element = document.getElementById(sectionId)
  if (!element) {
    return false
  }

  const focusable = element.querySelector<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )
  const target = focusable ?? element
  target.focus()
  return document.activeElement === target
}

export function openSidebarAndFocusSearch(
  onOpenSidebar: () => void,
  onResult?: (success: boolean) => void
): void {
  onOpenSidebar()
  const success = focusSearchInput()
  onResult?.(success)
}
