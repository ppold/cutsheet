/**
 * Stub for mailchecker library.
 *
 * better-auth-harmony includes mailchecker for email validation (~949KB).
 * We validate via the email worker instead, so this stub always returns true.
 * Real validation happens in packages/email/src/worker.ts via service binding.
 */

const mailchecker = {
  isValid(_email: string): boolean {
    return true // Stub - real validation happens via email worker
  },
}

export default mailchecker
