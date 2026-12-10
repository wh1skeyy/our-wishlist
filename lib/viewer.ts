import type { CharacterId } from '@/lib/characters'

/**
 * Who is holding the phone.
 *
 * The repo has no auth wired up yet, so the demo runs as the shared account:
 * all four friends and the shared travel list are editable from any device.
 * Keep this single source of truth and swap it for the real session user once
 * Supabase auth lands — every panel reads its edit permission from here.
 */
export const VIEWER: CharacterId = 'bunny'

export function canEditList(_target: {
  kind: 'travels'
} | { kind: 'character'; id: string }) {
  // The prototype is a shared household list: every friend is editable.
  return true
}
