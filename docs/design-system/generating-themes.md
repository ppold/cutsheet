# Generating Themes

Guide for creating and updating color themes across web and email.

**Date**: 2025-12-30  
**Status**: Active

## Quick Start

**Use [tweakcn.com](https://tweakcn.com/)** to generate shadcn/ui themes with OKLCH support.

1. Visit [tweakcn.com/editor/theme](https://tweakcn.com/editor/theme)
2. Customize colors using the visual editor
3. Preview across real shadcn components
4. Export to OKLCH/HSL/hex formats
5. Apply to codebase (see workflow below)

---

## Why tweakcn?

- ✅ Native OKLCH support (perceptually uniform colors)
- ✅ Real-time preview with actual shadcn components
- ✅ Includes sidebar, chart, and all semantic tokens
- ✅ Free, no signup, open source (8.7k GitHub stars)
- ✅ Exports in multiple formats

**Alternative tools:**
- [OKLCH.com](https://oklch.com/) by Evil Martians - Best for OKLCH fundamentals and color picking
- [Palettt.com](https://palettt.com/) - AI-powered palette generation
- [Atmos Playground](https://atmos.style/playground) - Best for generating complete shade scales

---

## Workflow: From tweakcn to Codebase

### Step 1: Generate Theme in tweakcn

1. Open [tweakcn.com/editor/theme](https://tweakcn.com/editor/theme)
2. Try presets or customize manually
3. Focus on these key colors:
   - **Primary** - Brand color (buttons, links)
   - **Destructive** - Error states, delete actions
   - **Success** - Success states (add if needed)
   - **Muted** - Secondary backgrounds
   - **Foreground** - Main text color
   - **Border** - Divider lines

4. Use OKLCH format when customizing (perceptually uniform)
5. Test light + dark modes
6. Preview across Dashboard, Mail, Components tabs

### Step 2: Export OKLCH Values

Click "Code" button in tweakcn and copy the OKLCH values for:
- `--primary`
- `--destructive`
- `--foreground`
- `--muted-foreground`
- `--border`

Example output:
```css
--primary: oklch(0.52 0.209 17.087);
--destructive: oklch(0.577 0.245 27.325);
--foreground: oklch(0.145 0 0);
```

### Step 3: Update Web Tokens

Paste OKLCH values into `apps/web/src/tokens.css`:

```css
/* apps/web/src/tokens.css */

/* Light mode */
:root {
  --primary: oklch(0.52 0.209 17.087);
  --destructive: oklch(0.577 0.245 27.325);
  /* ... other colors */
}

/* Dark mode */
.dark {
  --primary: oklch(0.52 0.209 17.087);
  --destructive: oklch(0.55 0.2 22);
  /* ... other colors */
}
```

**Dark mode adjustments** (apply manually):
- Lighten by 20-30% (increase L value)
- Desaturate by 10-15% (decrease C value)
- Shift reds: hue 27 → 22 (coral instead of pure red)

See [color-tokens.md](./color-tokens.md) for the philosophy behind these adjustments.

### Step 4: Convert OKLCH to Hex for Email

Email clients don't support OKLCH. Convert base colors to hex for `@cutsheet/design-tokens`.

**Conversion script:**
```bash
node << 'EOF'
function oklchToRgb(l, c, h) {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const r = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bl = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  function toSrgb(c) {
    return c > 0.0031308 ? 1.055 * Math.pow(c, 1 / 2.4) - 0.055 : 12.92 * c;
  }

  const rSrgb = toSrgb(r);
  const gSrgb = toSrgb(g);
  const bSrgb = toSrgb(bl);

  const clamp = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
  
  const rHex = clamp(rSrgb).toString(16).padStart(2, '0');
  const gHex = clamp(gSrgb).toString(16).padStart(2, '0');
  const bHex = clamp(bSrgb).toString(16).padStart(2, '0');

  return `#${rHex}${gHex}${bHex}`;
}

// Example: oklch(0.52 0.209 17.087)
console.log(oklchToRgb(0.52, 0.209, 17.087));
EOF
```

**Or use online converter:**
- [OKLCH.com](https://oklch.com/) - Paste OKLCH, copy hex

### Step 5: Update Design Tokens Package

Update hex values in `packages/design-tokens/src/colors.ts`:

```typescript
export const COLORS = {
  brand: "#c4003a",           // From primary OKLCH
  foreground: "#262626",      // From foreground OKLCH
  foregroundMuted: "#737373", // From muted-foreground OKLCH
  background: "#ffffff",
  border: "#eaeaea",          // From border OKLCH
} as const
```

These tokens are used by:
- Email templates (`@cutsheet/email`)
- Any future packages needing static hex values

### Step 6: Verify Changes

```bash
# Typecheck
bun run typecheck

# Preview web app
bun run dev

# Preview email templates
bun run --cwd packages/email preview
```

Check these pages in light + dark mode:
- `/dev/colors` - All color tokens with live swatches
- Settings → Sessions - Badge colors
- Any destructive buttons (delete account, sign out menu)

Run E2E accessibility tests:
```bash
bun run test:e2e tests/dev/colors.e2e.ts
```

---

## Our Design Philosophy

See [color-tokens.md](./color-tokens.md) for detailed rationale, but key principles:

### Three-Tier Semantic Tokens

| Tier | Use Case | Target Contrast |
|------|----------|-----------------|
| Base | Solid buttons, high-emphasis | 4.5:1 (WCAG AA) |
| Muted | Badges, pills, backgrounds | 7:1+ (WCAG AAA) |
| Text-only | Menu items, inline text | 5:1+ (WCAG AA) |

### Why OKLCH?

- **Perceptual uniformity** - L=0.50 looks 50% bright regardless of hue
- **Predictable contrast** - Equal lightness changes = equal perceived brightness
- **Better than HSL** - HSL yellow at 50% lightness is brighter than HSL blue at 50%

### Dark Mode Strategy

Applied automatically to destructive colors:
1. Lighten by 20-30% (compensate for dark background)
2. Desaturate by 10-15% (prevent eye strain)
3. Hue shift for reds: 27 → 22 (coral/salmon instead of pure red)

### No Opacity-Based Colors

Never use `bg-destructive/10` patterns:
- Final color depends on background (unpredictable)
- Impossible to guarantee WCAG compliance
- Use explicit muted variants instead

---

## Tips & Best Practices

### Starting Point

If starting from scratch, try these tweakcn presets:
- **Modern Minimal** - Clean, professional
- **Claude** - Warm, approachable (similar to Anthropic's design)
- **Catppuccin** - Popular developer favorite

### Color Selection

**Primary (brand) color:**
- Should work on white background (light mode)
- Test button legibility (white text on primary)
- Avoid pure red/green/blue (hard to make accessible)
- Pink/magenta range often works well (#c4003a is our current)

**Destructive color:**
- Light mode: Saturated red (hue ~27)
- Dark mode: Desaturated coral (hue ~22)
- Must pass WCAG AA on both backgrounds

**Text colors:**
- Foreground: Not pure black (#262626 instead of #000000)
- Pure black is harsh, dark gray is more readable
- Muted: Minimum 4.5:1 contrast on background

### Testing Checklist

- [ ] All colors pass WCAG AA (4.5:1 normal text, 3:1 large text)
- [ ] Destructive colors distinguishable from success colors (colorblind test)
- [ ] Light mode: No harsh pure blacks or saturated colors
- [ ] Dark mode: No visual vibration (especially reds)
- [ ] Sidebar has clear visual hierarchy
- [ ] Button states have clear hover/active feedback

### Common Mistakes

**❌ Don't:**
- Copy HSL values from old design tools (not perceptually uniform)
- Use pure `#000000` or `#ffffff` for text
- Forget to test dark mode
- Skip accessibility verification
- Use opacity for semantic colors

**✅ Do:**
- Start with OKLCH values from tweakcn
- Convert to hex only for email/static contexts
- Test across real components before committing
- Verify WCAG compliance
- Document the "why" behind color choices

---

## Email Limitations

Email templates use static hex values from `@cutsheet/design-tokens` because:

- Email clients don't support CSS variables
- No OKLCH support in most email clients
- No reliable dark mode support
- Inline styles only (best practice)

**Email strategy:** Design for light mode, use colors that won't break if auto-inverted by client.

See `packages/email/AGENTS.md` for email-specific constraints.

---

## File Locations

| Location | Purpose | Format |
|----------|---------|--------|
| `apps/web/src/tokens.css` | Web app colors (light + dark) | OKLCH CSS variables |
| `packages/design-tokens/src/colors.ts` | Shared static colors | Hex values |
| `docs/design-system/color-tokens.md` | Philosophy and verification | Documentation |
| `apps/web/src/routes/dev/colors.tsx` | Visual reference page | Live preview |

---

## References

- [tweakcn.com](https://tweakcn.com/) - shadcn/ui theme generator
- [OKLCH.com](https://oklch.com/) - OKLCH color picker by Evil Martians
- [Why OKLCH is Better](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl) - Deep dive article
- [WCAG Contrast Requirements](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)
- [Palettt.com](https://palettt.com/) - AI palette generation
- [Atmos Playground](https://atmos.style/playground) - Design system color scales

---

## Future Improvements

Consider if colors change frequently:

- Build CLI tool to automate OKLCH → hex conversion
- Generate muted variants automatically based on base colors
- Script to validate all contrast ratios before commit
- Pre-commit hook to check WCAG compliance

For now, manual process documented here is sufficient.
