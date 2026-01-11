import { Keyboard } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card"
import { Label } from "#components/ui/label"
import { Switch } from "#components/ui/switch"
import { useKeyboardPreferences } from "#lib/keyboard-preferences"

export function AccessibilitySection() {
  const { characterShortcutsEnabled, setCharacterShortcutsEnabled } =
    useKeyboardPreferences()

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Keyboard className="size-5" />
            Keyboard Shortcuts
          </CardTitle>
          <CardDescription>
            Configure keyboard shortcut behavior
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <Label htmlFor="character-shortcuts">
                Single-character shortcuts
              </Label>
              <p className="text-muted-foreground text-sm">
                Enable shortcuts like{" "}
                <kbd className="rounded border bg-muted px-1 font-mono text-xs">
                  /
                </kbd>
                ,{" "}
                <kbd className="rounded border bg-muted px-1 font-mono text-xs">
                  ?
                </kbd>
                , and{" "}
                <kbd className="rounded border bg-muted px-1 font-mono text-xs">
                  g
                </kbd>
                +key sequences. Disable if using voice input or if these
                interfere with assistive technology.
              </p>
            </div>
            <Switch
              checked={characterShortcutsEnabled}
              id="character-shortcuts"
              onCheckedChange={setCharacterShortcutsEnabled}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
