import type { ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

/**
 * Minimal email render function.
 * Uses react-dom/server directly to avoid @react-email/render's prettier dependency (~255KB).
 */
export function render(element: ReactElement): string {
  const html = renderToStaticMarkup(element)
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">${html}`
}
