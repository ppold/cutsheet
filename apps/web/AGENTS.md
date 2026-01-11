# Web Frontend

TanStack Start with React 19.

## Commands

```bash
bun run dev                      # Dev server (from root, runs all packages)
bun run --cwd apps/web build     # Production build
bun run --cwd apps/web test      # Unit tests
```

## Testing

Unit tests use Vitest + Testing Library. Tests are colocated with source files:

```
src/lib/utils.ts
src/lib/utils.test.ts
src/lib/time-groups.ts
src/lib/time-groups.test.ts
```

Run tests:
```bash
bun run --cwd apps/web test        # Run once
bun run --cwd apps/web test:watch  # Watch mode
```

## Routes

File-based routing in `src/routes/`:

| Pattern | Purpose | Example |
|---------|---------|---------|
| `__root.tsx` | Root layout | Providers, global styles |
| `_layout.tsx` | Nested layout | `_authenticated.tsx`, `auth.tsx` |
| `$param.tsx` | Dynamic segment | `chat.$id.tsx` |
| `name.tsx` | Static route | `chat.new.tsx`, `settings.tsx` |
| `-folder/` | Co-located files | `-chat/chat.hooks.ts`, `-settings/profile-section.tsx` |

See `routes/_authenticated/chat.$id.tsx` for a complete route example.

### Route Co-location

Routes use `-folder/` prefix for co-located components that aren't routes themselves:

| Folder | Contents |
|--------|----------|
| `-chat/` | `chat.hooks.ts`, `chat.input.tsx`, `chat.message.tsx`, `chat.view.tsx` |
| `-settings/` | `profile-section.tsx`, `security-section.tsx`, `sessions-section.tsx` |

## Components

| Location | Purpose |
|----------|---------|
| `components/ui/` | shadcn primitives + custom (`user-avatar.tsx`) |
| `components/layout/` | App shell (`app-header.tsx`) |
| `components/sidebar/` | Sidebar components (`sidebar.tsx`, `sidebar-chat-list.tsx`, `sidebar-search.tsx`) |
| `components/auth/` | Auth UI (`user-menu.tsx`, `turnstile.tsx`) |
| `components/ai-elements/` | AI chat components (`message.tsx`, `conversation.tsx`, `prompt-input.tsx`) |
| `components/avatar-upload.tsx` | Avatar upload with preview |
| `components/keyboard-shortcuts-dialog.tsx` | Keyboard shortcuts help modal |
| `components/offline-indicator.tsx` | Network status indicator |
| `components/error-boundary.tsx` | Error boundary component |

## Hooks

Custom React hooks in `src/hooks/`:

| File | Purpose |
|------|---------|
| `use-app-shortcuts.ts` | Global keyboard shortcuts (cmd+K, g h/s/n, F6, /, ?) |
| `use-channel.ts` | WebSocket channel subscription |
| `use-mobile.ts` | Mobile device detection |
| `use-password-strength.ts` | Password strength evaluation |
| `use-swipe-hint.ts` | Mobile swipe gesture hints |

## Key Files

| File | Purpose |
|------|---------|
| `lib/announcer.tsx` | `AnnouncerProvider` for screen reader announcements |
| `lib/api-client.ts` | Typed oRPC client |
| `lib/auth-client.ts` | Better Auth client, `useSession()` |
| `lib/avatar.ts` | Avatar URL utilities |
| `lib/client-logger.ts` | Frontend logging utility |
| `lib/constants.ts` | App constants |
| `lib/dom-focus.ts` | Focus management utilities |
| `lib/form.tsx` | Form utilities |
| `lib/keyboard.ts` | Keyboard event handling |
| `lib/keyboard-preferences.tsx` | `KeyboardPreferencesProvider` for accessibility |
| `lib/password-strength.ts` | Password strength scoring |
| `lib/pending-message.ts` | Pending message state handling |
| `lib/sidebar-context.tsx` | Sidebar state context |
| `lib/sidebar-state.ts` | Sidebar state management |
| `lib/theme.tsx` | Theme provider |
| `lib/time-groups.ts` | Chat time grouping utilities |
| `lib/utils.ts` | `cn()` for class merging |
| `lib/*-stub.tsx` | SSR-compatible stubs for client-only libraries |

## Styling

Tailwind CSS 4 with CSS variables. Use `cn()` for conditional classes.

## Route Context Pattern

Routes use `beforeLoad` and route context for session management:

- `__root.tsx` creates context with `createRootRouteWithContext<{ queryClient, session, timezone }>()`
- Child routes access via `Route.useRouteContext()`

## Dev Routes

Development routes at `/dev/` and `/dev/colors` for design token showcase.

---

## UX Patterns

See `CONVENTIONS.md` for decision rules. This section covers implementation.

### Forms

| Component | Purpose | File |
|-----------|---------|------|
| `FormField` | Input with label, validation, animated error display | `lib/form.tsx` |
| `LoadingButton` | Submit button with loading/success states | `components/ui/loading-button.tsx` |
| `FormError` | Form-level error alert | `components/ui/form-error.tsx` |
| `PasswordInput` | Password with visibility toggle and strength meter | `components/ui/password-input.tsx` |

**Pattern:**

```typescript
const form = useForm({
  defaultValues: { email: "" },
  onSubmit: async ({ value }) => {
    const result = await doSomething(value)
    result.error ? setError(result.error.message) : toast.success("Done!")
  },
})
const isSubmitting = useStore(form.store, (s) => s.isSubmitting)

<form.Field name="email" validators={fieldValidators.email}>
  {(field) => <FormField field={field} label="Email" type="email" />}
</form.Field>
{error && <FormError message={error} />}
<LoadingButton isLoading={isSubmitting} loadingText="Saving..." minDisplayMs={400}>
  Submit
</LoadingButton>
```

**Validators:** `fieldValidators.email`, `.password`, `.currentPassword`, `.name`

See `routes/auth/sign-in.tsx` for complete example.

### Loading States

**Skeletons:** (`components/ui/skeleton.tsx`)

| Component | Use Case |
|-----------|----------|
| `Skeleton` / `Skeleton shimmer` | Generic / prominent areas |
| `SkeletonText`, `SkeletonMessage` | Text / chat messages |
| `SkeletonAvatar`, `SkeletonButton`, `SkeletonInput` | UI elements |

**Route Loading:**

```typescript
export const Route = createFileRoute("/_authenticated/settings")({
  pendingComponent: () => <div><Skeleton className="h-10 w-96" /><SkeletonInput /></div>,
})
```

**Suspense:** Use `useSuspenseQuery` for required data, wrap in `<Suspense fallback={...}>`.

### Optimistic Updates

**Pattern:** (see `CONVENTIONS.md` for when to use)

```typescript
useMutation({
  mutationFn: (data) => client.entity.update(data),
  onMutate: async (newData) => {
    await queryClient.cancelQueries({ queryKey })
    const previous = queryClient.getQueryData(queryKey)
    queryClient.setQueryData(queryKey, (old) => ({ ...old, ...newData }))
    return { previous }
  },
  onError: (_err, _vars, ctx) => {
    ctx?.previous && queryClient.setQueryData(queryKey, ctx.previous)
    toast.error("Failed to update")
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey }),
})
```

See `routes/_authenticated/-chat/chat.hooks.ts` for examples.

### Error Handling

**Route errors:** Define `errorComponent` on route with retry/home buttons. See `chat.$id.tsx`.

**Form errors:** `{error && <FormError message={error} />}` for auth/server errors.

**Field errors:** Handled by `FormField` automatically (animated reveal after blur).

### Accessibility

**Announcements:** `useAnnounce()` from `lib/announcer.tsx` for screen reader notifications.

**Focus:** `focusChatInput()`, `focusSearchInput()`, `focusSection()` from `lib/dom-focus.ts`. Use `data-chat-input`, `data-search-input` attributes.

**Keyboard:** Global shortcuts in `lib/keyboard.ts`, implemented via `use-app-shortcuts.ts`.

### Data Fetching

| Hook | Use Case |
|------|----------|
| `useSuspenseQuery` | Required data (page can't render without it) |
| `useQuery` | Optional data (`enabled: !!condition`) |

**Prefetch in loaders:**

```typescript
loader: ({ context: { queryClient }, params }) => {
  queryClient.prefetchQuery(chatQueryOptions(params.id))
}
```

**Empty states:** `<EmptyState icon={Search} title="No results" />`

**Invalidation:** `queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() })`
