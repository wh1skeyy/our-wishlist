'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowLeft, Plus, RefreshCw, X } from 'lucide-react'

import { AddForm, type NewItemInput } from '@/components/liquid/add-form'
import { ItemRow } from '@/components/liquid/item-row'
import { IconSwap, TickCheck } from '@/components/liquid/motion'
import { charactersById, type CharacterId } from '@/lib/characters'
import {
  filterItems,
  filterOptionsFor,
  type ListTab,
  type PanelTarget,
  type WishlistItem,
} from '@/lib/wishlist'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { useRubberBand } from '@/lib/use-rubber-band'
import type { WishlistState } from '@/lib/use-wishlist'

export const TRAVELS_ACCENT = '#D3DEC4'
export const TRAVELS_GRADIENT = 'linear-gradient(145deg, #D3DEC4 0%, #A8BB98 52%, #64735C 100%)'

type PanelBodyProps = {
  target: PanelTarget
  state: WishlistState
  onClose: () => void
  /** Mobile sheet needs a grab handle; the desktop card does not. */
  layout: 'sheet' | 'card'
  /** Swaps the panel between the shared travels list and a friend's gifts. */
  onSwitchList: (to: ListTab) => void
  /** Every friend's list is editable; this flag keeps the read-only path alive. */
  canEdit: boolean
}

export function PanelBody({
  target,
  state,
  onClose,
  layout,
  onSwitchList,
  canEdit,
}: PanelBodyProps) {
  const { t, label } = useI18n()
  const isTravels = target.kind === 'travels'
  const character =
    target.kind === 'character' ? charactersById[target.id as CharacterId] : null

  // Derived, not stored: the panel always mirrors the step you are standing on.
  const tab: ListTab = isTravels ? 'travels' : 'gifts'

  const identity = isTravels
    ? {
        name: t.panel.travelsName,
        heading: t.panel.travelsHeading,
        tagline: t.panel.travelsTagline,
        accent: TRAVELS_ACCENT,
        gradient: TRAVELS_GRADIENT,
        image: '/portraits/golden-sm.jpg',
        eyebrow: t.panel.sharedList,
        ownership: canEdit ? t.panel.ownershipAnyone : t.panel.ownershipReadOnly,
      }
    : {
        name: t.slides[character!.id].name,
        heading: t.panel.characterWishlist(t.slides[character!.id].name),
        tagline: t.slides[character!.id].tagline,
        accent: character!.accent,
        gradient: character!.gradient,
        image: character!.image,
        eyebrow: t.panel.personalList,
        ownership: canEdit ? t.panel.ownershipOpen : t.panel.ownershipOnlyThem,
      }

  const [filter, setFilter] = useState('all')
  const [adding, setAdding] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  const savedTimer = useRef<number | undefined>(undefined)
  const listRef = useRef<HTMLDivElement | null>(null)

  // A pull past either end of the list gives a little and springs back.
  useRubberBand(listRef)

  const options = useMemo(() => filterOptionsFor(tab, label), [tab, label])
  const items = state.items as unknown as WishlistItem[]

  const visible = useMemo(() => {
    const scoped = items.filter((item) =>
      tab === 'travels' ? item.category === 'location' : item.category !== 'location',
    )
    return filterItems(scoped, tab, filter)
  }, [items, tab, filter])

  useEffect(() => () => window.clearTimeout(savedTimer.current), [])

  // Opening the form scrolls it fully into view, so the last field row is never
  // parked behind the sticky footer bar.
  useEffect(() => {
    if (!adding) return
    const list = listRef.current
    if (!list) return
    const frame = window.requestAnimationFrame(() => {
      list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [adding])

  async function handleAdd(input: NewItemInput) {
    const name = input.item_name.trim()
    const ok = await state.addItem(input)
    if (!ok) return
    setAdding(false)
    setSaved(t.panel.saved(name))
    window.clearTimeout(savedTimer.current)
    savedTimer.current = window.setTimeout(() => setSaved(null), 2600)
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col">
      {/* ------------------------------- header ------------------------------- */}
      <div className="shrink-0 px-5 pt-1 pb-3 sm:px-7 sm:pt-2">
        <div className={cn('flex items-start gap-3', layout === 'sheet' && 'pt-1')}>
          <div
            className="relative size-12 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/25"
            style={{ background: identity.gradient }}
          >
            <Image src={identity.image} alt="" fill sizes="48px" className="object-cover" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold tracking-[0.16em] text-[color:var(--ink-muted)] uppercase">
              {identity.eyebrow}
            </p>
            <h2 className="t-headline mt-0.5 text-balance text-[color:var(--ink-strong)]">
              {identity.heading}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void state.refresh()}
              aria-label={t.panel.refresh}
              className="grid size-11 place-items-center rounded-full text-[color:var(--ink-muted)] transition-colors duration-150 hover:bg-white/10 hover:text-[color:var(--ink-strong)]"
            >
              <RefreshCw
                className={cn('size-4', state.loading && 'animate-spin')}
                aria-hidden="true"
              />
            </button>

            {layout === 'card' && (
              /* The dismiss target is a real button at rest, not a ghost glyph:
                 a solid ring and full-strength ink make it easy to hit without
                 aiming, and it sits where the panel grew from. */
              <button
                type="button"
                onClick={onClose}
                aria-label={t.panel.closePanel}
                className="press grid size-12 place-items-center rounded-full border border-white/30 bg-white/12 text-[color:var(--ink-strong)] transition-colors duration-150 hover:bg-white/22"
              >
                <X className="size-[18px]" strokeWidth={2.4} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-[11px] leading-relaxed text-[color:var(--ink-muted)]">
          <span className="font-semibold text-[color:var(--ink)]">{identity.tagline}</span>
          <span className="mx-1.5 opacity-40">·</span>
          {identity.ownership}
        </p>

        {/* ------------------------- shared / personal ------------------------- */}
        <div
          role="tablist"
          aria-label={t.panel.whichList}
          className="glass-field relative mt-3 flex gap-1 rounded-full p-0.5"
        >
          {/* The white pill slides between the two tabs instead of snapping.
              Kept short: switching lists is a frequent, exploratory tap, so it
              should feel like a shift of attention, not a performance. */}
          <span
            aria-hidden="true"
            className="glass-selected pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-4px)] rounded-full transition-transform duration-[260ms] ease-[cubic-bezier(0.34,1.16,0.3,1)]"
            style={{ transform: isTravels ? 'translateX(calc(100% + 4px))' : 'translateX(0)' }}
          />
          <button
            role="tab"
            type="button"
            id="panel-tab-gifts"
            aria-controls="panel-list"
            aria-selected={!isTravels}
            onClick={() => onSwitchList('gifts')}
            className={cn(
              'relative z-10 h-11 min-w-0 flex-1 truncate rounded-full px-2 text-[11px] font-bold tracking-[0.1em] uppercase',
              'transition-colors duration-300 ease-out',
              !isTravels
                ? 'text-[#3d202c]'
                : 'text-[color:var(--ink-muted)] hover:text-[color:var(--ink)]',
            )}
          >
            {t.panel.tabGifts}
          </button>
          <button
            role="tab"
            type="button"
            id="panel-tab-travels"
            aria-controls="panel-list"
            aria-selected={isTravels}
            onClick={() => onSwitchList('travels')}
            className={cn(
              'relative z-10 h-11 min-w-0 flex-1 truncate rounded-full px-2 text-[11px] font-bold tracking-[0.1em] uppercase',
              'transition-colors duration-300 ease-out',
              isTravels
                ? 'text-[#3d202c]'
                : 'text-[color:var(--ink-muted)] hover:text-[color:var(--ink)]',
            )}
          >
            {t.panel.tabTravels}
          </button>
        </div>

        {/* ------------------------------ filters ----------------------------- */}
        {/* Chips wrap instead of scrolling sideways: at a narrow panel width a
            hidden-overflow row cut the last chip in half with nothing to hint
            that it scrolled. */}
        <div key={`filters-${tab}`} className="wipe-up wipe-quick mt-2.5 flex flex-wrap gap-1.5">
          {options.map((option) => {
            const active = filter === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                aria-pressed={active}
                className={cn(
                  'h-9 rounded-full border px-3.5 text-[10px] font-bold tracking-[0.1em] whitespace-nowrap uppercase transition-all duration-150',
                  active
                    ? 'border-white/50 bg-white/22 text-[color:var(--ink-strong)]'
                    : 'border-white/16 text-[color:var(--ink-muted)] hover:border-white/30 hover:bg-white/8',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* -------------------------------- list -------------------------------- */}
      <div
        ref={listRef}
        id="panel-list"
        role="tabpanel"
        aria-labelledby={isTravels ? 'panel-tab-travels' : 'panel-tab-gifts'}
        tabIndex={0}
        className="panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] sm:px-7"
      >
        {state.error && (
          <p
            role="alert"
            className="mb-3 rounded-xl border border-[rgba(232,104,122,0.4)] bg-[rgba(232,104,122,0.14)] px-3 py-2 text-[11px] leading-relaxed text-[#FFD5DB]"
          >
            {state.error}
          </p>
        )}

        {state.loading && items.length === 0 ? (
          <ul className="space-y-2.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="glass-card h-[76px] animate-pulse rounded-2xl" />
            ))}
          </ul>
        ) : visible.length === 0 ? (
          <div key={`empty-${tab}-${filter}`} className="wipe-scale wipe-quick">
            <EmptyState
              tab={tab}
              filtered={filter !== 'all'}
              canEdit={canEdit}
              onReset={() => setFilter('all')}
              onAdd={() => setAdding(true)}
            />
          </div>
        ) : (
          <div key={`${tab}-${filter}`} className="wipe-up wipe-quick">
            <p className="mb-2 text-[10px] font-bold tracking-[0.14em] text-[color:var(--ink-muted)] uppercase">
              {t.panel.count(visible.length)}
              {filter !== 'all' && ` \u00b7 ${label(filter)}`}
            </p>
            <ul className="space-y-2.5">
              {visible.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  canDelete={canEdit}
                  onDelete={state.removeItem}
                  deleting={state.deletingId === item.id}
                />
              ))}
            </ul>
          </div>
        )}

        {adding && canEdit ? (
          <div data-add-card className="glass-card mt-3 rounded-2xl p-3.5">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[10px] font-bold tracking-[0.14em] text-[color:var(--ink-muted)] uppercase">
                {tab === 'travels' ? t.panel.newDestination : t.panel.newGift}
              </p>
              <button
                type="button"
                onClick={() => setAdding(false)}
                aria-label={t.panel.discard}
                className="press grid size-11 place-items-center rounded-full border border-white/22 bg-white/8 text-[color:var(--ink-muted)] transition-colors duration-150 hover:bg-white/18 hover:text-[color:var(--ink-strong)]"
              >
                <X className="size-4" strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
            <AddForm tab={tab} onSubmit={handleAdd} onCancel={() => setAdding(false)} />
          </div>
        ) : null}
      </div>

      {/* -------------------------------- footer ------------------------------- */}
      <div className="shrink-0 border-t border-white/12 px-5 py-3 sm:px-7">
        {saved && (
          <p
            role="status"
            className="wipe-up wipe-quick mb-2.5 flex items-center gap-2 rounded-xl border border-[rgba(211,222,196,0.45)] bg-[rgba(211,222,196,0.16)] px-3 py-2 text-[11px] leading-none font-semibold text-[color:var(--ink-strong)]"
          >
            {/* The badge pulses once and the tick draws itself in, so the row
                arrives as a small event rather than a swap of text. */}
            <span className="confirm-pop grid size-4 shrink-0 place-items-center rounded-full bg-[rgba(211,222,196,0.9)] text-[#2f3b2a]">
              <TickCheck size={11} />
            </span>
            {saved}
          </p>
        )}
        {state.demo && (
          <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-[color:var(--ink-faint)] uppercase">
            <span className="size-1.5 rounded-full bg-[color:var(--golden-accent)]" aria-hidden="true" />
            {t.panel.demoNote}
          </p>
        )}
        <div className="flex items-center gap-2">
          {canEdit ? (
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              aria-expanded={adding}
              className="press flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[color:var(--ink)] px-3 text-[12px] font-bold tracking-[0.1em] text-[#3d202c] uppercase transition-colors duration-150 hover:opacity-90"
            >
              {/* The two glyphs coexist in one box and crossfade, so the button
                  never blinks between pictures. */}
              <IconSwap
                on={adding}
                className="size-4 shrink-0"
                from={<Plus className="size-4" strokeWidth={2.6} aria-hidden="true" />}
                to={<X className="size-4" strokeWidth={2.6} aria-hidden="true" />}
              />
              <span className="truncate">
                {adding
                  ? tab === 'travels'
                    ? t.panel.cancelNewDestination
                    : t.panel.cancelNewGift
                  : tab === 'travels'
                    ? t.panel.addDestination
                    : t.panel.addGift}
              </span>
            </button>
          ) : (
            <p className="flex h-12 flex-1 items-center justify-center rounded-full border border-white/16 px-4 text-center text-[10px] font-bold tracking-[0.1em] text-[color:var(--ink-muted)] uppercase">
              {t.panel.readOnly}
            </p>
          )}
          {layout === 'sheet' && (
            <button
              type="button"
              onClick={onClose}
              className="press grid h-12 w-12 place-items-center rounded-full border border-white/20 text-[color:var(--ink-muted)] transition-colors duration-150 hover:bg-white/10 hover:text-[color:var(--ink)]"
              aria-label={t.panel.backToFriends}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function EmptyState({
  tab,
  filtered,
  canEdit,
  onReset,
  onAdd,
}: {
  tab: ListTab
  filtered: boolean
  canEdit: boolean
  onReset: () => void
  onAdd: () => void
}) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="glass-card grid size-14 place-items-center rounded-2xl">
        <Plus className="size-5 text-[color:var(--ink-muted)]" aria-hidden="true" />
      </div>
      <p className="mt-3 text-[13px] font-semibold text-[color:var(--ink)]">
        {filtered
          ? t.empty.nothingHere
          : tab === 'travels'
            ? t.empty.noTrips
            : t.empty.noGifts}
      </p>
      <p className="mt-1 max-w-[24ch] text-[11px] leading-relaxed text-[color:var(--ink-muted)]">
        {filtered
          ? t.empty.tryFilter
          : !canEdit
            ? t.empty.readOnlyNote
            : tab === 'travels'
              ? t.empty.firstTrip
              : t.empty.firstGift}
      </p>
      {(filtered || canEdit) && (
        <button
          type="button"
          onClick={filtered ? onReset : onAdd}
          className="press mt-4 h-11 rounded-full border border-white/25 px-5 text-[11px] font-bold tracking-[0.1em] text-[color:var(--ink)] uppercase transition-colors duration-150 hover:bg-white/10"
        >
          {filtered ? t.empty.showAll : t.empty.addOne}
        </button>
      )}
    </div>
  )
}
