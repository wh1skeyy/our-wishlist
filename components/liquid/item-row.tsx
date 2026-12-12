'use client'

import Image from 'next/image'
import { ArrowUpRight, CalendarDays, Trash2, Wallet } from 'lucide-react'

import { badgeTint, type WishlistItem } from '@/lib/wishlist'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

type ItemRowProps = {
  item: WishlistItem
  /** Reveals the delete affordance; travels list is shared, gifts are personal. */
  canDelete: boolean
  onDelete: (id: string) => void
  deleting: boolean
}

export function ItemRow({ item, canDelete, onDelete, deleting }: ItemRowProps) {
  const { t, label, formatDate } = useI18n()
  const isTravel = item.category === 'location'
  const badgeValue = isTravel ? item.status : item.priority
  const tint = badgeTint(badgeValue)

  const meta = isTravel
    ? [formatDate(item.date_to_go), item.estimated_budget, item.activity_tags]
        .filter((part): part is string => Boolean(part))
        .join(' \u00b7 ')
    : item.note ?? ''

  return (
    <li
      className={cn(
        'glass-card group relative flex items-center gap-3 rounded-2xl p-2.5 transition-colors duration-150',
        deleting && 'pointer-events-none opacity-50',
      )}
    >
      {/* thumbnail */}
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white/10">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt=""
            fill
            sizes="56px"
            className="object-cover"
            unoptimized
          />
        ) : (
          <div
            aria-hidden="true"
            className="grid size-full place-items-center bg-[linear-gradient(150deg,rgba(255,255,255,0.2),rgba(255,255,255,0.04))]"
          >
            <span className="font-handwriting text-lg text-[color:var(--ink-faint)]">
              {item.item_name.slice(0, 1).toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* body */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] leading-snug font-semibold text-[color:var(--ink-strong)]">
          {item.item_name}
        </p>

        <div className="mt-1 flex items-center gap-x-2">
          {badgeValue && (
            <span
              className="shrink-0 rounded-full border px-2 py-[3px] text-[10px] leading-none font-bold tracking-[0.08em] uppercase"
              style={tint}
            >
              {label(badgeValue)}
            </span>
          )}

          {meta && (
            <p className="flex min-w-0 items-center gap-1 truncate text-[11px] leading-relaxed text-[color:var(--ink-muted)]">
              {isTravel && (
                <CalendarDays className="size-3 shrink-0 opacity-70" aria-hidden="true" />
              )}
              <span className="truncate">{meta}</span>
            </p>
          )}
        </div>
      </div>

      {/* actions — both are 44px circles sitting on the row's own edge, so the
          thumb lands on them without aiming; the destructive one only warms to
          red under the pointer, which keeps the pair visually calm until it is
          actually the thing you reached for. */}
      <div className="-my-1.5 flex shrink-0 items-center gap-1">
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.item.openLink(item.item_name)}
            className="press grid size-11 place-items-center rounded-full text-[color:var(--ink-muted)] transition-colors duration-150 hover:bg-white/10 hover:text-[color:var(--ink-strong)]"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            disabled={deleting}
            aria-label={t.item.remove(item.item_name)}
            className="press grid size-11 place-items-center rounded-full text-[color:var(--ink-muted)] transition-colors duration-150 hover:bg-[rgba(232,104,122,0.2)] hover:text-[#FFD5DB] focus-visible:text-[#FFD5DB]"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  )
}

export function TravelHint({ budget }: { budget?: string | null }) {
  if (!budget) return null
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-[color:var(--ink-muted)]">
      <Wallet className="size-3" aria-hidden="true" />
      {budget}
    </span>
  )
}
