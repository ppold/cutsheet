import { createFileRoute } from "@tanstack/react-router"
import { Check } from "lucide-react"

export const Route = createFileRoute("/dev/colors")({
  beforeLoad: () => {
    if (import.meta.env.PROD) {
      throw new Error("Dev routes are not available in production")
    }
  },
  component: ColorsPage,
})

function ColorsPage() {
  return (
    <div className="container mx-auto max-w-6xl space-y-12 p-8">
      <div className="space-y-2">
        <h1 className="font-bold text-4xl tracking-tight">Color System</h1>
        <p className="text-lg text-muted-foreground">
          Visual reference for all semantic color tokens. Toggle theme to see
          dark mode values.
        </p>
        <p className="text-muted-foreground text-sm">
          For design rationale and testing procedures, see{" "}
          <code className="rounded bg-muted px-1 py-0.5">
            docs/design-system/color-tokens.md
          </code>{" "}
          in the repository.
        </p>
      </div>

      <section className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-semibold text-2xl">Base Colors</h2>
          <p className="text-muted-foreground text-sm">
            Primary semantic colors for buttons, high-emphasis UI components.
            Target: 4.5:1 contrast ratio (WCAG AA).
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <ColorSwatch
            bg="bg-destructive"
            contrastTarget="4.5:1"
            description="Delete actions, danger buttons"
            fg="text-destructive-foreground"
            name="Destructive"
          />
          <ColorSwatch
            bg="bg-primary"
            contrastTarget="4.5:1"
            description="Main CTA buttons, key actions"
            fg="text-primary-foreground"
            name="Primary"
          />
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-semibold text-2xl">Muted Variants</h2>
          <p className="text-muted-foreground text-sm">
            Lower-emphasis versions for badges, pills, text-only destructive
            actions. Target: 4.5:1 contrast ratio (WCAG AA).
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <ColorSwatch
            bg="bg-destructive-muted"
            contrastTarget="4.5:1"
            description="Destructive menu items, delete text"
            fg="text-destructive-muted-foreground"
            name="Destructive Muted"
          />
          <ColorSwatch
            bg="bg-success-muted"
            contrastTarget="4.5:1"
            description="Success badges, verified pills"
            fg="text-success-muted-foreground"
            name="Success Muted"
          />
          <ColorSwatch
            bg="bg-warning-muted"
            contrastTarget="4.5:1"
            description="Warning badges (future use)"
            fg="text-warning-muted-foreground"
            name="Warning Muted"
          />
          <ColorSwatch
            bg="bg-info-muted"
            contrastTarget="4.5:1"
            description="Info badges (future use)"
            fg="text-info-muted-foreground"
            name="Info Muted"
          />
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-semibold text-2xl">Decorative Status Colors</h2>
          <p className="text-muted-foreground text-sm">
            Icon-only decorative circles. Icons should use muted-foreground
            variants for proper contrast against card backgrounds.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <DecorativeCircle
            bg="bg-success-muted"
            description="Success state icon backgrounds"
            iconColor="text-success-muted-foreground"
            name="Success Icon Circle"
          />
          <DecorativeCircle
            bg="bg-destructive-muted"
            description="Error state icon backgrounds"
            iconColor="text-destructive-muted-foreground"
            name="Destructive Icon Circle"
          />
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-semibold text-2xl">UI Foundation</h2>
          <p className="text-muted-foreground text-sm">
            Core UI colors for backgrounds, borders, text hierarchy.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <ColorSwatch
            bg="bg-background"
            contrastTarget="4.5:1"
            description="Page background"
            fg="text-foreground"
            name="Background"
          />
          <ColorSwatch
            bg="bg-card"
            contrastTarget="4.5:1"
            description="Elevated surfaces"
            fg="text-card-foreground"
            name="Card"
          />
          <ColorSwatch
            bg="bg-muted"
            contrastTarget="4.5:1"
            description="Secondary text, subtle backgrounds"
            fg="text-muted-foreground"
            name="Muted"
          />
          <ColorSwatch
            bg="bg-accent"
            contrastTarget="3:1"
            description="Hover states, highlights"
            fg="text-accent-foreground"
            name="Accent"
          />
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-semibold text-2xl">Testing & Design Rationale</h2>
          <p className="text-muted-foreground text-sm">
            Complete documentation (design decisions, WCAG targets, verification
            procedures):{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              docs/design-system/color-tokens.md
            </code>
          </p>
        </div>
        <div className="rounded-lg border bg-card p-6 text-sm">
          <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              <strong>Design decisions:</strong> Why OKLCH? Why hue 22 instead
              of 27 for dark mode? Why L=0.48?
            </li>
            <li>
              <strong>Contrast verification:</strong> Chrome DevTools and Axe
              DevTools instructions
            </li>
            <li>
              <strong>Colorblind testing:</strong> Chrome emulation and online
              simulator methods
            </li>
            <li>
              <strong>Token reference:</strong> Complete list of OKLCH values
              for light/dark modes
            </li>
            <li>
              <strong>Three-tier architecture:</strong> Base vs muted vs
              text-only usage
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}

interface ColorSwatchProps {
  name: string
  bg: string
  fg: string
  description: string
  contrastTarget: string
}

function ColorSwatch({
  name,
  bg,
  fg,
  description,
  contrastTarget,
}: ColorSwatchProps) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className={`flex h-32 items-center justify-center p-6 ${bg}`}>
        <span className={`font-semibold text-lg ${fg}`}>{name}</span>
      </div>
      <div className="space-y-1 bg-card p-4">
        <p className="font-medium text-sm">{name}</p>
        <p className="text-muted-foreground text-xs">{description}</p>
        <p className="font-mono text-muted-foreground text-xs">
          Target: {contrastTarget}
        </p>
        <div className="flex gap-2 pt-1 font-mono text-xs">
          <code className="text-muted-foreground">{bg}</code>
          <code className="text-muted-foreground">{fg}</code>
        </div>
      </div>
    </div>
  )
}

interface DecorativeCircleProps {
  name: string
  bg: string
  iconColor: string
  description: string
}

function DecorativeCircle({
  name,
  bg,
  iconColor,
  description,
}: DecorativeCircleProps) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex h-32 items-center justify-center bg-card p-6">
        <div
          className={`flex size-16 items-center justify-center rounded-full ${bg}`}
        >
          <Check className={`size-8 ${iconColor}`} />
        </div>
      </div>
      <div className="space-y-1 bg-card p-4">
        <p className="font-medium text-sm">{name}</p>
        <p className="text-muted-foreground text-xs">{description}</p>
        <div className="flex gap-2 pt-1 font-mono text-xs">
          <code className="text-muted-foreground">{bg}</code>
          <code className="text-muted-foreground">{iconColor}</code>
        </div>
      </div>
    </div>
  )
}
