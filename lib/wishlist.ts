import type { CharacterId } from './characters'

/**
 * Shape of a row in the `wishlists` table.
 * Gifts:    category = 'gift',     user_id = <character id>
 * Travels:  category = 'location', user_id = 'shared'
 */
export type WishlistItem = {
  id: string
  user_id: string
  category: string
  item_name: string
  link?: string | null
  image_url?: string | null
  priority?: string | null
  note?: string | null
  status?: string | null
  date_to_go?: string | null
  estimated_budget?: string | null
  activity_tags?: string | null
  locations?: { name: string; image_url?: string }[] | null
  created_at?: string | null
}

export type PanelTarget =
  | { kind: 'character'; id: CharacterId }
  | { kind: 'travels' }

export type ListTab = 'gifts' | 'travels'

export const GIFT_PRIORITIES = ['high', 'medium', 'someday'] as const
export const TRAVEL_STATUSES = ['dreaming', 'booked', 'visited'] as const

const LABELS: Record<string, string> = {
  high: 'High priority',
  medium: 'Dreaming',
  someday: 'Someday',
  dreaming: 'Dreaming',
  booked: 'Booked',
  visited: 'Visited',
}

/** 'high' -> 'High', unknown values pass through unchanged. */
export function prettyLabel(value?: string | null): string {
  if (!value) return ''
  const key = value.toLowerCase()
  return LABELS[key] ?? value
}

/** Tint used for the little status pill on each row. */
export function badgeTint(value?: string | null): { background: string; color: string; border: string } {
  const key = (value ?? '').toLowerCase()
  switch (key) {
    case 'high':
    case 'booked':
      return {
        background: 'rgba(232, 139, 153, 0.24)',
        color: '#FFE6EA',
        border: 'rgba(255, 210, 218, 0.42)',
      }
    case 'medium':
    case 'visited':
      return {
        background: 'rgba(211, 222, 196, 0.22)',
        color: '#F0F6E7',
        border: 'rgba(226, 236, 213, 0.4)',
      }
    default:
      return {
        background: 'rgba(255, 255, 255, 0.14)',
        color: 'rgba(250, 246, 234, 0.85)',
        border: 'rgba(255, 255, 255, 0.28)',
      }
  }
}

export function formatDate(value?: string | null): string {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** Filter chips change depending on which list is being viewed. The chip text
 *  is passed in so the panel can render it in the active language. */
export function filterOptionsFor(
  tab: ListTab,
  label: (value: string) => string = prettyLabel,
): { value: string; label: string }[] {
  const values = tab === 'gifts' ? GIFT_PRIORITIES : TRAVEL_STATUSES
  return [
    { value: 'all', label: label('all') },
    ...values.map((value) => ({ value, label: label(value) })),
  ]
}

export function filterItems(items: WishlistItem[], tab: ListTab, filter: string): WishlistItem[] {
  if (filter === 'all') return items
  return items.filter((item) => {
    const value = tab === 'gifts' ? item.priority : item.status
    return (value ?? '').toLowerCase() === filter
  })
}
