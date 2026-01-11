/**
 * Spacing System
 *
 * Spacing values and component dimensions shared across web and email.
 */
export const SPACING = {
  container: {
    /** Email container width (desktop optimal) */
    width: "465px",

    /** Email container padding */
    padding: "20px",

    /** Email container margin (centers on page) */
    margin: "40px auto",

    /** Border radius for cards/containers */
    borderRadius: "4px",

    /** Border width */
    borderWidth: "1px",
  },

  button: {
    /** Button border radius */
    borderRadius: 4,

    /** Button padding */
    padding: "12px 24px",
  },
} as const
