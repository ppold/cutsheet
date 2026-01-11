import { Keyboard } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog"
import { Kbd } from "#components/ui/kbd"
import {
  getShortcutsForContext,
  parseShortcutKeys,
  type ShortcutContext,
} from "#lib/keyboard"

function ShortcutRow({
  keys,
  description,
}: {
  keys: string[]
  description: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-muted-foreground text-sm">{description}</span>
      <div className="flex shrink-0 items-center gap-1">
        {keys.map((key, index) => (
          <Kbd key={`${index}-${key}`}>{key}</Kbd>
        ))}
      </div>
    </div>
  )
}

interface KeyboardShortcutsDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  context?: ShortcutContext | null
}

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
  context = null,
}: KeyboardShortcutsDialogProps) {
  const shortcuts = getShortcutsForContext(context)

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-5 text-muted-foreground" />
            Keyboard shortcuts
          </DialogTitle>
          <DialogDescription>
            Quick actions to navigate and interact faster.
          </DialogDescription>
        </DialogHeader>
        <div className="-mx-1 divide-y divide-border/50">
          {shortcuts.map((shortcut) => (
            <ShortcutRow
              description={shortcut.description}
              key={shortcut.id}
              keys={parseShortcutKeys(shortcut.keys)}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
