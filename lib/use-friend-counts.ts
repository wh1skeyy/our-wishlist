'use client'

import { useEffect, useState } from 'react'

import { characters, type CharacterId } from '@/lib/characters'
import { DEMO_ITEMS } from '@/lib/demo-data'
import { createClient } from '@/lib/supabase/client'
import { isPlaceholderConfig } from '@/lib/use-wishlist'

export type FriendCounts = Record<CharacterId, { gifts: number; travels: number }>

type CountRow = { user_id?: string | null; category?: string | null }

function tally(rows: CountRow[]): FriendCounts {
  const counts = {} as FriendCounts
  for (const character of characters) counts[character.id] = { gifts: 0, travels: 0 }

  const travelRows = rows.filter((row) => row.category === 'location')
  for (const row of rows) {
    if (row.category !== 'gift' || !row.user_id) continue
    const owner = row.user_id as CharacterId
    if (owner in counts) counts[owner].gifts += 1
  }
  // The travels list is shared, so every friend card reports the same page.
  for (const character of characters) counts[character.id].travels = travelRows.length

  return counts
}

/**
 * Gift + travel counts for the ALL FRIENDS grid.
 *
 * `useWishlist` only ever serves one list at a time, so the grid reads the whole
 * table once instead: bundled sample rows while the Supabase keys are still
 * placeholders, one aggregate select once real ones are in `.env.local`.
 * Returns null until the numbers are known, so the grid never claims "0".
 */
export function useFriendCounts(): FriendCounts | null {
  const [counts, setCounts] = useState<FriendCounts | null>(() =>
    isPlaceholderConfig() ? tally(DEMO_ITEMS as CountRow[]) : null,
  )

  useEffect(() => {
    if (isPlaceholderConfig()) return
    let alive = true

    void (async () => {
      try {
        const { data, error } = await createClient()
          .from('wishlists')
          .select('user_id, category')
        if (!alive || error || !data) return
        setCounts(tally(data as CountRow[]))
      } catch {
        // The grid simply omits the numbers if the table is unreachable.
      }
    })()

    return () => {
      alive = false
    }
  }, [])

  return counts
}
