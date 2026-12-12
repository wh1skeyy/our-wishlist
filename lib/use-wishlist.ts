'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { createClient } from '@/lib/supabase/client'
import { DEMO_ITEMS } from '@/lib/demo-data'
import { useI18n } from '@/lib/i18n'
import type { PanelTarget } from '@/lib/wishlist'
import type { NewItemInput } from '@/components/liquid/add-form'

type WishlistRow = Record<string, unknown> & { id: string }

export type WishlistState = {
  items: WishlistRow[]
  loading: boolean
  error: string | null
  deletingId: string | null
  /** True while the UI is running on bundled sample data instead of Supabase. */
  demo: boolean
  refresh: () => Promise<void>
  addItem: (input: NewItemInput) => Promise<boolean>
  removeItem: (id: string) => Promise<void>
}

/**
 * The repo ships placeholder Supabase keys, so until real ones are dropped into
 * `.env.local` the UI would sit on an unreachable host. Detect that once and
 * fall back to the bundled demo rows — the same code paths, no network.
 */
export function isPlaceholderConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
  return url.includes('placeholder') || key.includes('placeholder') || !url || !key
}

/**
 * Single source of truth for the open panel's rows.
 *
 * Keeps the Supabase contract of the original app:
 *   gifts   -> category 'gift',     user_id = <character id>
 *   travels -> category 'location', user_id = 'shared'
 */
export function useWishlist(target: PanelTarget | null): WishlistState {
  const demo = useRef(isPlaceholderConfig()).current
  const { t } = useI18n()
  // Error fallbacks are read through a ref so switching language never
  // invalidates `refresh`/`removeItem` and re-triggers a fetch.
  const copyRef = useRef(t)
  copyRef.current = t

  const [items, setItems] = useState<WishlistRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Local echo of the demo dataset so add/delete feel live without a backend.
  const demoRows = useRef<WishlistRow[]>(DEMO_ITEMS as unknown as WishlistRow[])

  const targetRef = useRef<PanelTarget | null>(target)
  targetRef.current = target

  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null)
  function db() {
    if (!supabaseRef.current) supabaseRef.current = createClient()
    return supabaseRef.current
  }

  const matches = useCallback(
    (row: WishlistRow, current: PanelTarget) =>
      current.kind === 'travels'
        ? row.category === 'location'
        : row.user_id === current.id && row.category === 'gift',
    [],
  )

  const refresh = useCallback(async () => {
    const current = targetRef.current
    if (!current) {
      setItems([])
      return
    }

    if (demo) {
      setLoading(true)
      setError(null)
      const rows = demoRows.current
        .filter((row) => matches(row, current))
        .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
      setItems(rows.map((row) => ({ ...row })))
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      let query = db().from('wishlists').select('*')

      if (current.kind === 'travels') {
        query = query.eq('category', 'location')
      } else {
        query = query.eq('user_id', current.id).eq('category', 'gift')
      }

      const { data, error: queryError } = await query.order('created_at', { ascending: false })
      if (queryError) throw queryError
      setItems((data ?? []) as WishlistRow[])
    } catch (err) {
      setError(err instanceof Error ? err.message : copyRef.current.panel.errorLoad)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [demo, matches])

  useEffect(() => {
    if (target) void refresh()
    else setItems([])
  }, [target, refresh])

  /**
   * Optimistic on purpose. The row is in the list before the request leaves the
   * browser, so the panel answers the tap immediately instead of waiting on a
   * round trip; the insert then syncs in the background and only speaks up if
   * it actually fails.
   */
  const addItem = useCallback(
    async (input: NewItemInput): Promise<boolean> => {
      const current = targetRef.current
      if (!current) return false

      const isTravel = current.kind === 'travels'

      const row = {
        user_id: isTravel ? 'shared' : current.id,
        category: isTravel ? 'location' : 'gift',
        item_name: input.item_name.trim(),
        link: input.link.trim() || null,
        image_url: input.image_url.trim() || null,
        priority: isTravel ? null : input.priority,
        note: input.note.trim() || null,
        status: isTravel ? input.status || 'dreaming' : null,
        date_to_go: isTravel ? input.date_to_go || null : null,
        estimated_budget: isTravel ? input.estimated_budget.trim() || null : null,
        activity_tags: isTravel ? input.activity_tags.trim() || null : null,
      }

      const local = {
        ...row,
        id: `pending-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        locations: null,
        created_at: new Date().toISOString(),
      }

      // Paint first.
      if (demo) demoRows.current = [local, ...demoRows.current]
      setItems((prev) => [local, ...prev])
      setError(null)

      if (demo) return true

      // Then reconcile. Not awaited, so the caller is never held behind it.
      void (async () => {
        const { error: insertError } = await db().from('wishlists').insert(row)
        if (insertError) {
          setItems((prev) => prev.filter((entry) => entry.id !== local.id))
          setError(insertError.message)
          return
        }
        // Pick up the id and server-side defaults without a visible reload.
        await refresh()
      })()

      return true
    },
    [demo, refresh],
  )

  /**
   * Same shape on the way out: the row leaves the list at once and the delete
   * catches up. A failure puts it back exactly where it was, so nothing is
   * silently lost.
   */
  const removeItem = useCallback(
    async (id: string) => {
      let removedAt = -1
      let removedRow: WishlistRow | undefined

      setItems((prev) => {
        const index = prev.findIndex((item) => item.id === id)
        if (index === -1) return prev
        removedAt = index
        removedRow = prev[index]
        return prev.filter((item) => item.id !== id)
      })

      if (demo) {
        demoRows.current = demoRows.current.filter((row) => row.id !== id)
        return
      }

      setDeletingId(id)
      try {
        const { error: deleteError } = await db().from('wishlists').delete().eq('id', id)
        if (deleteError) throw deleteError
      } catch (err) {
        if (removedRow) {
          const restored = removedRow
          const at = removedAt
          setItems((prev) => {
            if (prev.some((item) => item.id === restored.id)) return prev
            const next = prev.slice()
            next.splice(at < 0 ? next.length : at, 0, restored)
            return next
          })
        }
        setError(err instanceof Error ? err.message : copyRef.current.panel.errorRemove)
      } finally {
        setDeletingId(null)
      }
    },
    [demo],
  )

  return { items, loading, error, deletingId, demo, refresh, addItem, removeItem }
}
