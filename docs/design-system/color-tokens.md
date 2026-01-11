# Color Tokens

Semantic color token architecture, design decisions, and verification procedures.

**Date**: 2025-12-30  
**Status**: Active

## Overview

The application uses a three-tier semantic color token architecture to ensure WCAG AA accessibility compliance (4.5:1 for normal text, 3:1 for large text / UI components).

## Token Architecture

### Three-Tier System

| Tier | Token Pattern | Use Case | Target Contrast |
|------|---------------|----------|-----------------|
| Base | `--{color}` / `--{color}-foreground` | Solid buttons, high-emphasis actions | 4.5:1 (WCAG AA) |
| Muted | `--{color}-muted` / `--{color}-muted-foreground` | Badges, pills, decorative circles | 7:1+ (WCAG AAA) |
| Text-only | Use `-muted-foreground` | Destructive menu items, inline colored text | 5:1+ (WCAG AA) |

### OKLCH Color Space

We use OKLCH instead of HSL/RGB because:

- **Perceptual uniformity**: L=0.50 appears as 50% brightness to human eyes regardless of hue
- **Predictable contrast**: Equal lightness changes = equal perceived brightness changes
- **Reliable calculations**: Contrast ratios are consistent across different hues

### Dark Mode Adjustments

Applied transformations for dark mode:

1. **Lighten by 20-30%**: Compensate for inverted contrast direction (dark bg → light fg)
2. **Desaturate by 10-15%**: Prevent visual vibration and eye strain

Specific destructive color shifts:
- **Light mode**: `oklch(0.577 0.245 27.325)` - pure red, saturated
- **Dark mode**: `oklch(0.55 0.2 22)` - coral/salmon, desaturated

### No Opacity-Based Colors

Banned patterns like `bg-destructive/10` because:

- Final color depends on what's underneath (unpredictable contrast)
- Same opacity produces different perceived colors on different backgrounds
- Impossible to guarantee WCAG compliance across all contexts

## Design Rationale

### Why hue 22 (coral) instead of 27 (red) for dark mode destructive?

Pure red (hue ~27) in dark mode causes:
1. Visual vibration against dark backgrounds (eye strain)
2. Overly aggressive appearance (alarming vs informative)

Coral (hue 22):
- Still reads as "danger" semantically
- Gentler on eyes during extended use
- Achieves 5.1:1 contrast (exceeds WCAG AA)

### Why L=0.55 specifically for dark mode destructive?

Testing showed:
- **L=0.50**: 4.2:1 contrast (fails WCAG AA)
- **L=0.55**: 5.1:1 contrast (exceeds WCAG AA)
- **L=0.60**: Too washed out, loses semantic meaning

L=0.55 is the sweet spot: accessible while preserving "danger" feeling.

### Why L=0.48 for light mode muted-foreground?

Testing showed:
- **L=0.52**: 4.10:1 contrast (fails WCAG AA)
- **L=0.48**: 5.0:1 contrast (exceeds WCAG AA)
- **L=0.45**: Too dark, loses "muted" feeling

L=0.48 balances accessibility with maintaining secondary text hierarchy.

### Why not Radix Colors?

Radix Colors provides 12-step scales optimized for comprehensive design systems. Our requirements:
- Only 2-3 shades per semantic color (base, muted)
- Specific WCAG AA compliance targets
- Minimal system complexity

Custom OKLCH values give us precise control. We can adopt Radix later if complexity grows.

## Implementation

### Files

| File | Purpose |
|------|---------|
| `apps/web/src/tokens.css` | Token definitions (OKLCH values) |
| `apps/web/src/routes/dev/colors.tsx` | Visual reference page |
| `apps/web/e2e/tests/dev/colors.e2e.ts` | Automated a11y tests |

### Visual Reference

Run `bun run dev` and visit `/dev/colors` to see all tokens with live swatches in both light and dark modes.

## Verification

### Automated Testing

```typescript
// apps/web/e2e/tests/dev/colors.e2e.ts
test("colors page has no a11y violations", async ({ page, goto }) => {
  await goto({ to: "/dev/colors" })
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})
```

E2E tests run on sign-in/sign-up pages, home page, settings, and chat pages.

### Manual Testing Checklist

#### Light Mode

**Success Badges** (verified/current pills):
- [ ] Settings → Sessions: Check the green "Current" badge
- [ ] Settings → Profile: Check the green "Verified" badge (if email verified)
- [ ] **Expected**: Dark green text on very light green background (contrast ≥ 7:1)

**Destructive Buttons**:
- [ ] Settings → Security: Find the red "Delete account" button
- [ ] **Expected**: White text on red background (contrast ≥ 4.5:1)

#### Dark Mode

Switch to dark mode via system settings or theme toggle.

**Settings Tabs**:
- [ ] Navigate to Settings, click between Profile/Security/Sessions tabs
- [ ] **Expected**: Active tab has clear visual distinction from inactive tabs

**Danger Buttons in Modals**:
- [ ] Settings → Security → Click "Delete account" (opens modal)
- [ ] **Expected**: Modal button shows lighter red background with white text (contrast ≥ 5:1)

**Delete Menu Items**:
- [ ] In sidebar, click "..." menu on a chat item
- [ ] **Expected**: "Delete" shows lighter coral/salmon red text (contrast ≥ 5:1)

**Sign Out Menu**:
- [ ] Click user avatar/menu, hover over "Sign out"
- [ ] **Expected**: Text changes to lighter red on focus, maintaining readability

**Success Badges** (dark mode):
- [ ] Settings → Sessions: Check the green "Current" badge
- [ ] **Expected**: Light green text on very dark green background (contrast ≥ 6.5:1)

#### What to Look For

**Good Contrast:**
- Text is immediately readable without squinting
- Colors feel comfortable, not harsh or vibrating
- Reds in dark mode appear coral/salmon (slightly orange), not pure red

**Poor Contrast (report if you see this):**
- Text blends into background
- Colors "vibrate" or cause eye strain
- Pure saturated reds in dark mode
- White text disappearing into light backgrounds

### Browser DevTools

#### Chrome DevTools Contrast Checker

1. Right-click element → Inspect
2. In Styles panel, click the color swatch next to a color property
3. Contrast ratio appears at bottom of color picker
4. Look for ✓ checkmark next to "AA" or "AAA" labels

#### Axe DevTools Extension

1. Install [axe DevTools](https://www.deque.com/axe/devtools/)
2. Open DevTools → axe DevTools tab
3. Click "Scan ALL of my page"
4. Review "Color contrast" violations (should be none)

### Colorblind Verification

Test that colors remain distinguishable for users with color vision deficiencies.

**Chrome DevTools Method:**
1. Open Chrome DevTools (F12)
2. Open Rendering tab (⋮ menu → More tools → Rendering)
3. Scroll to "Emulate vision deficiencies"
4. Test each type: Protanopia, Deuteranopia, Tritanopia, Achromatopsia
5. Verify destructive (red) and success (green) remain distinguishable

**Online Simulator:**
1. Take screenshot of the interface
2. Upload to [Coblis Color Blindness Simulator](https://www.color-blindness.com/coblis-color-blindness-simulator/)
3. View in all colorblind types simultaneously

**Why this works:** Destructive uses L=0.577 vs Success L=0.627. Even without color perception, the brightness difference remains visible.

## References

- [WCAG 2.1 Contrast Requirements](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)
- [OKLCH Color Space Explainer](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- [Radix Colors](https://www.radix-ui.com/colors) (alternative considered)

## Future Considerations

- Consider adopting Radix Colors if we need 5+ shades per semantic color
- Add automated contrast ratio testing in CI (not just accessibility violations)
- Explore automated OKLCH value generation based on target contrast ratios
- Consider extending muted variants to additional colors (secondary, accent)
