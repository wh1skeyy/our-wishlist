import type { CharacterId } from '@/lib/characters'

/**
 * Who is holding the phone.
 *
 * The repo has no auth wired up yet, so the demo is signed in as Bunny. The
 * ownership rule (only the owner edits their own gift list) is enforced from
 * here; swap this for the real session user once Supabase auth lands.
 */
export const VIEWER: CharacterId = 'bunny'

export function canEditList(target: { kind: 'travels' } | { kind: 'character'; id: string }) {
  if (target.kind === 'travels') return true
  return target.id === VIEWER
}
