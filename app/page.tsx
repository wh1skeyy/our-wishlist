'use client'

import Image from 'next/image'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import { ArrowRight, Compass, Gift, Heart, Sparkles } from 'lucide-react'

import { Polaroid3D } from '@/components/liquid/polaroid-3d'
import { PanelBody } from '@/components/liquid/panel-body'
import { GlassSheet } from '@/components/liquid/glass-sheet'
import { GlassDialog } from '@/components/liquid/glass-dialog'
import { originFrom } from '@/components/liquid/motion'
import {
  characters,
  charactersById,
  type Character,
  type CharacterId,
} from '@/lib/characters'
import { useCompact } from '@/lib/use-compact'
import { LOCALES, useI18n, type Locale } from '@/lib/i18n'
import { polaroidDragRecent } from '@/lib/polaroid-drag'
import { useFriendCounts } from '@/lib/use-friend-counts'
import { useWishlist } from '@/lib/use-wishlist'
import { canEditList } from '@/lib/viewer'
import type { ListTab, PanelTarget } from '@/lib/wishlist'
import { cn } from '@/lib/utils'

const TOTAL = characters.length
const LEAVE_MS = 470
/** One gesture = one slide. The lock outlasts the 560ms slide transition so a
 *  flick (or the momentum tail of a trackpad) can never double-advance. */
const TURN_LOCK_MS = 800
/** Accumulated vertical wheel distance that counts as one deliberate scroll. */
const WHEEL_STEP = 36
/** A pause longer than this starts a fresh wheel gesture. */
const WHEEL_GESTURE_GAP_MS = 180
/** Vertical swipe distance that counts as one deliberate swipe. */
const SWIPE_STEP_PX = 56

type SlideMode = 'still' | 'leave'

/* -------------------------------------------------------------------------- */
/*  One slide: name, line, polaroid, caption, gift button                     */
/* -------------------------------------------------------------------------- */

type SlideLayerProps = {
  character: Character
  index: number
  mode: SlideMode
  flipped: boolean
  onFlip: () => void
  onOpenList: (opener: HTMLElement) => void
}

function SlideLayer({
  character,
  index,
  mode,
  flipped,
  onFlip,
  onOpenList,
}: SlideLayerProps) {
  const leaving = mode === 'leave'
  const { t } = useI18n()
  const slide = t.slides[character.id]

  return (
    <div className="absolute inset-0" aria-hidden={leaving ? 'true' : undefined}>
      {!leaving && (
        <div className="wipe-in absolute top-[11%] left-[7%] w-[74%] lg:top-[23%] lg:w-[24vw] lg:max-w-[330px]">
          <h1 className="font-handwriting text-[9vw] leading-[0.9] text-[color:var(--ink)] lg:text-[clamp(2.5rem,4.4vw,4rem)]">
            {slide.name}
          </h1>
          <p className="mt-2.5 max-w-[60vw] text-[12.5px] leading-[1.55] text-[color:var(--ink-strong)] lg:mt-3.5 lg:max-w-[30ch] lg:text-[13px]">
            {slide.body}
          </p>
        </div>
      )}

      {/* the centrepiece */}
      <div className="absolute top-1/2 left-1/2 w-[62vw] max-w-[356px] -translate-x-1/2 -translate-y-1/2 lg:w-[29vw] lg:max-w-[424px]">
        <div
          className={cn(
            'relative',
            leaving ? 'slide-actor is-leaving' : 'slide-actor is-entering',
          )}
        >
          <Polaroid3D
            character={character}
            flipped={flipped}
            onFlip={onFlip}
            priority={index === 0}
          />

          {!leaving && (
            <button
              type="button"
              onClick={(event) => onOpenList(event.currentTarget)}
              aria-label={t.chrome.openWishlist(slide.name)}
              className="press pointer-events-auto absolute right-[2%] bottom-[2%] grid size-[15vw] max-h-[122px] max-w-[122px] translate-x-[32%] translate-y-[32%] place-items-center rounded-full border border-white/45 text-[#3a2029] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_14px_34px_-10px_rgba(24,10,18,0.55)] backdrop-blur-xl backdrop-saturate-150 lg:size-[5vw] lg:max-h-[76px] lg:max-w-[76px]"
              style={{
                background: `color-mix(in srgb, ${character.accent} 66%, rgba(255,255,255,0.2))`,
              }}
            >
              <Gift className="size-[40%]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {!leaving && (
        <div className="wipe-up absolute right-[7%] bottom-[15%] flex items-center gap-3 lg:top-[41%] lg:right-[7%] lg:bottom-auto lg:gap-4">
          <div className="text-right">
            <span className="sr-only">{t.chrome.slideStatus(index + 1, TOTAL, slide.name)}</span>
            <p
              aria-hidden="true"
              className="max-w-[52vw] font-handwriting text-[15px] leading-[1.25] text-[color:var(--ink)] lg:max-w-[15ch] lg:text-[17px]"
            >
              {slide.caption.map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="glass chrome-tint flex shrink-0 flex-col items-center gap-1 rounded-full px-2 py-2.5 text-[color:var(--ink)]"
          >
            <span className="text-[11px] leading-none font-bold tabular-nums">
              {index + 1}
            </span>
            <span className="counter-rule" />
            <span className="text-[9px] leading-none tabular-nums opacity-55">
              {TOTAL}
            </span>
          </span>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Fixed glass chrome — identical on every slide                             */
/* -------------------------------------------------------------------------- */

type ChromeProps = {
  calm: boolean
  onCalm: () => void
  onMenu: () => void
  onFriends: () => void
  onNext: () => void
  onGifts: (opener: HTMLElement) => void
  onTravels: (opener: HTMLElement) => void
  menuRef: RefObject<HTMLButtonElement | null>
}

/**
 * EN | VN, as a real two-state segmented control in the glass pill. It only
 * costs a few pixels more than the old static `EN` label, so the header still
 * fits on a 390px phone without wrapping.
 */
function LanguagePill({
  locale,
  onSelect,
}: {
  locale: Locale
  onSelect: (next: Locale) => void
}) {
  const { t } = useI18n()
  return (
    <div
      role="group"
      aria-label={t.chrome.language}
      className="flex h-9 items-center gap-0.5 rounded-full border border-white/15 p-0.5"
    >
      {LOCALES.map((option) => {
        const active = option === locale
        return (
          <button
            key={option}
            type="button"
            lang={option}
            onClick={() => onSelect(option)}
            aria-pressed={active}
            aria-label={t.chrome.localeName[option]}
            className={cn(
              'press grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-[9px] font-bold tracking-[0.1em] uppercase transition-colors duration-150',
              active
                ? 'bg-white/85 text-[#3d202c]'
                : 'text-[color:var(--ink-faint)] hover:text-[color:var(--ink)]',
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}

function Chrome({
  calm,
  onCalm,
  onMenu,
  onFriends,
  onNext,
  onGifts,
  onTravels,
  menuRef,
}: ChromeProps) {
  const { t, locale, setLocale } = useI18n()

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 grid grid-cols-[auto_1fr] items-center gap-2 px-[5%] pt-[4%] lg:px-[3%] lg:pt-[2.4%]">
        <button
          ref={menuRef}
          type="button"
          data-deck-menu
          onClick={onMenu}
          aria-label={t.chrome.openMenu}
          className="glass press pointer-events-auto grid size-12 place-items-center rounded-full lg:size-[52px]"
        >
          <span aria-hidden="true" className="flex flex-col items-end gap-[4px]">
            <span className="h-[1.5px] w-[18px] rounded-full bg-[color:var(--ink)]" />
            <span className="h-[1.5px] w-[12px] rounded-full bg-[color:var(--ink)]" />
            <span className="h-[1.5px] w-[6px] rounded-full bg-[color:var(--ink)]" />
          </span>
        </button>

        <div className="glass chrome-tint pointer-events-auto flex items-center gap-0.5 justify-self-end rounded-full p-1">
          <button
            type="button"
            onClick={onFriends}
            className="press h-9 rounded-full px-3 text-[10px] font-bold tracking-[0.16em] text-[color:var(--ink)] uppercase"
          >
            {t.chrome.allFriends}
          </button>
          <LanguagePill locale={locale} onSelect={setLocale} />
          <button
            type="button"
            onClick={onCalm}
            aria-pressed={calm}
            aria-label={calm ? t.chrome.calmOff : t.chrome.calmOn}
            className="press grid size-9 place-items-center rounded-full text-[color:var(--ink)]"
          >
            <span aria-hidden="true" className="flex items-end gap-[2.5px]">
              {[10, 15, 7, 12].map((height, i) => (
                <span
                  key={i}
                  className={cn(
                    'w-[1.5px] rounded-full bg-current transition-opacity duration-200',
                    calm ? 'opacity-35' : 'opacity-100',
                  )}
                  style={{ height }}
                />
              ))}
            </span>
          </button>
        </div>
      </header>

      <button
        type="button"
        data-deck-next
        onClick={onNext}
        aria-label={t.chrome.nextSlide}
        className="glass press pointer-events-auto fixed bottom-[4.5%] left-1/2 z-40 flex h-12 w-8 -translate-x-1/2 flex-col items-center rounded-full pt-2.5"
      >
        <span
          aria-hidden="true"
          className="scroll-dot size-1.5 rounded-full bg-[color:var(--ink)]"
        />
      </button>

      <div className="pointer-events-auto fixed bottom-[4%] left-[3%] z-40 hidden items-center gap-1.5 lg:flex">
        <button
          type="button"
          onClick={(event) => onGifts(event.currentTarget)}
          className="glass press-tall h-11 rounded-full px-5 text-[10px] font-bold tracking-[0.16em] text-[color:var(--ink)] uppercase"
        >
          {t.chrome.gifts}
        </button>
        <button
          type="button"
          onClick={(event) => onTravels(event.currentTarget)}
          className="glass press-tall h-11 rounded-full px-5 text-[10px] font-bold tracking-[0.16em] text-[color:var(--ink)] uppercase"
        >
          {t.chrome.travels}
        </button>
      </div>

      <p className="pointer-events-none fixed right-[3%] bottom-[4.6%] z-40 hidden text-[9px] font-bold tracking-[0.22em] text-[color:var(--ink-faint)] uppercase lg:block">
        {t.chrome.madeBy}
      </p>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*  Deck                                                                      */
/* -------------------------------------------------------------------------- */

export default function DeckPage() {
  const [current, setCurrent] = useState(0)
  const [leaving, setLeaving] = useState<number | null>(null)
  /**
   * Flip belongs to the slide that is on screen, not to the deck. Every slide
   * change hands the current face to the outgoing copy and starts the incoming
   * slide portrait, so a flip can never leak forward.
   */
  const [flipped, setFlipped] = useState(false)
  const [leavingFlip, setLeavingFlip] = useState(false)
  const [target, setTarget] = useState<PanelTarget | null>(null)
  const [lastFriend, setLastFriend] = useState<CharacterId>('bunny')
  const [menuOpen, setMenuOpen] = useState(false)
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [calm, setCalm] = useState(false)

  const currentRef = useRef(0)
  const flipRef = useRef(false)
  const leaveTimer = useRef<number | undefined>(undefined)
  const ringRef = useRef<HTMLDivElement | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  /** Cold copy of the opener box, taken before the panel mounts. */
  const openerRectRef = useRef<DOMRect | null>(null)
  const menuRef = useRef<HTMLButtonElement | null>(null)

  const isCompact = useCompact()
  const { t } = useI18n()
  const wishlist = useWishlist(target)
  const counts = useFriendCounts()

  const character = characters[current]

  /* -- navigation ---------------------------------------------------------- */

  /** Only the on-screen slide can be flipped, and only ever one gesture back. */
  const toggleFlip = useCallback(() => {
    flipRef.current = !flipRef.current
    setFlipped(flipRef.current)
  }, [])

  const goTo = useCallback((next: number) => {
    const from = currentRef.current
    const to = ((next % TOTAL) + TOTAL) % TOTAL
    if (to === from) return

    // Hand the current face to the outgoing copy, then start the new slide
    // face-up. Nothing about the card carries across a slide change.
    setLeavingFlip(flipRef.current)
    flipRef.current = false
    setFlipped(false)
    setLeaving(from)
    setCurrent(to)
    currentRef.current = to
    window.clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => {
      setLeaving(null)
      setLeavingFlip(false)
    }, LEAVE_MS)
  }, [])

  const step = useCallback(
    (direction: number) => goTo(currentRef.current + direction),
    [goTo],
  )

  useEffect(() => () => window.clearTimeout(leaveTimer.current), [])

  // Wheel, swipe and arrow keys turn the deck — but never a form or a list.
  useEffect(() => {
    let lock = 0
    /** Vertical distance banked in the current gesture. */
    let wheelTotal = 0
    /** Direction of the gesture, so a reversal starts clean. */
    let wheelSign = 0
    let wheelAt = 0
    /** False once this gesture has already turned a page. */
    let wheelArmed = true

    const guarded = (node: EventTarget | null) => {
      const element = node instanceof Element ? node : null
      if (
        element?.closest(
          '[role="dialog"], input, textarea, select, [data-deck-next]',
        )
      ) {
        return true
      }
      // With a list on screen the deck holds still, so the list can scroll.
      return target !== null || menuOpen || friendsOpen
    }

    const turn = (direction: number) => {
      const now = Date.now()
      if (now < lock) return
      lock = now + TURN_LOCK_MS
      step(direction)
    }

    const onWheel = (event: WheelEvent) => {
      if (guarded(event.target)) return
      // Only vertical intent turns the page. Horizontal trackpad swipes and
      // shift-scroll are ignored instead of being read as "next slide".
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return

      const now = Date.now()
      const sign = event.deltaY > 0 ? 1 : -1
      // A pause, or a change of direction, starts a fresh gesture.
      if (now - wheelAt > WHEEL_GESTURE_GAP_MS || sign !== wheelSign) {
        wheelTotal = 0
        wheelSign = sign
        wheelArmed = true
      }
      wheelAt = now
      if (!wheelArmed) return

      wheelTotal += event.deltaY
      if (Math.abs(wheelTotal) < WHEEL_STEP) return

      // This gesture is spent: the rest of the flick's momentum is swallowed.
      wheelArmed = false
      wheelTotal = 0
      turn(sign)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (guarded(event.target)) return
      const next = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.key)
      const prev = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)
      if (!next && !prev) return
      event.preventDefault()
      turn(next ? 1 : -1)
    }

    let startX = 0
    let startY = 0
    let tracking = false
    let fromControls = false

    const onTouchStart = (event: TouchEvent) => {
      const node = event.target instanceof Element ? event.target : null
      // Anything inside a dialog, a form or the sheet belongs to that surface.
      fromControls = Boolean(
        node?.closest('[role="dialog"], input, textarea, select'),
      )
      tracking = !guarded(event.target) && event.touches.length === 1
      if (!tracking) return
      startX = event.touches[0].clientX
      startY = event.touches[0].clientY
    }

    const onTouchEnd = (event: TouchEvent) => {
      if (!tracking) return
      tracking = false
      if (fromControls) return
      // A card that was just pulled sideways owns that gesture, even if the
      // finger wandered downwards before lifting.
      if (polaroidDragRecent()) return
      const touch = event.changedTouches[0]
      if (!touch) return
      // Swipes are vertical-only. A sideways drag — on the polaroid or anywhere
      // else — is a flip or a stray gesture, never a slide change.
      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      if (Math.abs(dy) <= Math.abs(dx)) return
      if (Math.abs(dy) < SWIPE_STEP_PX) return
      turn(dy < 0 ? 1 : -1)
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })

    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [step, target, menuOpen, friendsOpen])

  // The accent cursor: a thin ring that fills on anything tappable.
  useEffect(() => {
    const ring = ringRef.current
    if (!ring) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    let frame = 0
    let x = 0
    let y = 0

    const paint = () => {
      frame = 0
      ring.style.setProperty('--cx', `${x}px`)
      ring.style.setProperty('--cy', `${y}px`)
    }

    const insideDialog = (node: EventTarget | null) =>
      node instanceof Element && Boolean(node.closest('[role="dialog"]'))

    const onMove = (event: MouseEvent) => {
      x = event.clientX
      y = event.clientY
      ring.classList.toggle('is-on', !insideDialog(event.target))
      if (!frame) frame = window.requestAnimationFrame(paint)
    }

    const onOver = (event: MouseEvent) => {
      const element = event.target instanceof Element ? event.target : null
      const hot = element?.closest(
        'button, a[href], [role="button"], [role="tab"], input, select, textarea',
      )
      ring.classList.toggle('is-hot', Boolean(hot) && !insideDialog(event.target))
    }

    const onLeave = () => ring.classList.remove('is-on', 'is-hot')

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseover', onOver)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseleave', onLeave)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  /* -- panels -------------------------------------------------------------- */

  const openPanel = useCallback((next: PanelTarget, opener?: HTMLElement | null) => {
    const source =
      opener ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    openerRef.current = source
    // Measured now, while the opener is still the thing on screen: the panel
    // grows from this point instead of arriving from nowhere.
    openerRectRef.current = source ? source.getBoundingClientRect() : null
    setTarget(next)
    if (next.kind === 'character') setLastFriend(next.id)
    setMenuOpen(false)
    setFriendsOpen(false)
  }, [])

  const closePanel = useCallback(() => {
    setTarget(null)
    window.setTimeout(() => {
      const opener = openerRef.current
      const fallback =
        opener && opener.isConnected ? opener : menuRef.current
      fallback?.focus({ preventScroll: true })
      openerRef.current = null
      openerRectRef.current = null
    }, 60)
  }, [])

  /**
   * The panel grows from the capsule that opened it: the opener rect was
   * captured at open time, this rect is the surface it became. Writing the two
   * custom properties in the ref callback lands them before the first paint, so
   * the expansion starts from the right corner instead of jumping.
   */
  const setPanelNode = useCallback((node: HTMLElement | null) => {
    if (!node) return
    const origin = originFrom(openerRectRef.current, node.getBoundingClientRect())
    if (origin['--from-x']) node.style.setProperty('--from-x', origin['--from-x'])
    if (origin['--from-y']) node.style.setProperty('--from-y', origin['--from-y'])
  }, [])

  const switchList = useCallback(
    (to: ListTab) => {
      setTarget(
        to === 'travels' ? { kind: 'travels' } : { kind: 'character', id: lastFriend },
      )
    },
    [lastFriend],
  )

  // Escape closes the floating desktop list; the sheet and dialogs handle
  // their own dismissal through Radix.
  useEffect(() => {
    if (target === null || isCompact) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      closePanel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [target, isCompact, closePanel])

  const sheetLabel =
    target?.kind === 'travels'
      ? t.panel.travelsHeading
      : target?.kind === 'character'
        ? t.panel.characterWishlist(t.slides[target.id].name)
        : t.panel.wishlistName

  /* -- render -------------------------------------------------------------- */

  return (
    <div
      className={cn(
        'deck-root relative h-svh w-full overflow-hidden',
        calm && 'motion-calm',
      )}
      style={{ '--accent': character.accent } as CSSProperties}
    >
      {/* the colour the glass refracts */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {characters.map((slide, index) => (
          <div
            key={slide.id}
            className={cn('wash', index === current && 'is-live')}
            style={{
              background: `linear-gradient(155deg, ${slide.wash.from} 0%, ${slide.wash.via} 52%, ${slide.wash.to} 100%)`,
            }}
          />
        ))}
      </div>

      <div className="absolute inset-0 z-10">
        {leaving !== null && (
          <SlideLayer
            key={`leave-${leaving}`}
            character={characters[leaving]}
            index={leaving}
            mode="leave"
            flipped={leavingFlip}
            onFlip={() => undefined}
            onOpenList={() => undefined}
          />
        )}
        <SlideLayer
          key={`still-${current}`}
          character={character}
          index={current}
          mode="still"
          flipped={flipped}
          onFlip={toggleFlip}
          onOpenList={(opener) => openPanel({ kind: 'character', id: character.id }, opener)}
        />
      </div>

      <Chrome
        calm={calm}
        onCalm={() => setCalm((value) => !value)}
        onMenu={() => setMenuOpen(true)}
        onFriends={() => setFriendsOpen(true)}
        onNext={() => step(1)}
        onGifts={(opener) => openPanel({ kind: 'character', id: character.id }, opener)}
        onTravels={(opener) => openPanel({ kind: 'travels' }, opener)}
        menuRef={menuRef}
      />

      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />

      <p aria-live="polite" className="sr-only">
        {t.chrome.slideStatus(current + 1, TOTAL, t.slides[character.id].name)}
      </p>

      {/* wishlist — sheet on phones, floating panel on desktop */}
      {isCompact && (
        <GlassSheet
          open={target !== null}
          onOpenChange={(open) => {
            if (!open) closePanel()
          }}
          label={sheetLabel}
        >
          {target && (
            <PanelBody
              target={target}
              state={wishlist}
              onClose={closePanel}
              layout="sheet"
              onSwitchList={switchList}
              canEdit={canEditList(target)}
            />
          )}
        </GlassSheet>
      )}

      {/* Focus staging for the floating desktop list. The layer under the panel
          recesses — blurred and just barely tinted, never greyed — so the panel
          is the only sharp thing on screen. It sits under the panel (z-40) and
          the fixed chrome (z-40) but over the slide, so tapping the headline or
          the wash behind the list still closes it, same as the sheet. */}
      {!isCompact && target && (
        <div
          aria-hidden="true"
          onClick={closePanel}
          className="deck-scrim fixed inset-0 z-30 hidden cursor-default lg:block"
        />
      )}

      {!isCompact && target && (
        <aside
          data-deck-panel
          ref={setPanelNode}
          className="expand-from fixed top-[11vh] right-4 bottom-[11vh] z-40 hidden w-[min(400px,32vw)] lg:block"
        >
          <div className="glass-sheet flex h-full flex-col overflow-hidden rounded-[28px] shadow-[0_28px_70px_-18px_rgba(12,4,10,0.7)]">
            <PanelBody
              target={target}
              state={wishlist}
              onClose={closePanel}
              layout="card"
              onSwitchList={switchList}
              canEdit={canEditList(target)}
            />
          </div>
        </aside>
      )}

      {/* ALL FRIENDS — four small polaroids */}
      <GlassDialog
        open={friendsOpen}
        onOpenChange={setFriendsOpen}
        title={t.dialogs.friendsTitle}
        description={t.dialogs.friendsBody}
      >
        <div className="grid grid-cols-2 gap-3">
          {characters.map((friend, index) => {
            const count = counts?.[friend.id]
            const copy = t.slides[friend.id]
            return (
              <button
                key={friend.id}
                type="button"
                onClick={() => {
                  goTo(index)
                  setFriendsOpen(false)
                }}
                className="press group flex flex-col gap-2 rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="relative block aspect-[3.5/4.25] w-full overflow-hidden rounded-[10px] bg-[#fbf7ee] p-[5.7%] pb-[21%] shadow-[0_10px_24px_-10px_rgba(20,8,14,0.55)]">
                  <span className="relative block h-full w-full overflow-hidden rounded-[3px] bg-white/40">
                    <Image
                      src={friend.thumb}
                      alt=""
                      fill
                      sizes="140px"
                      className="object-cover"
                    />
                  </span>
                  <span className="absolute inset-x-[5.7%] bottom-[4.5%] font-handwriting text-[12px] leading-none text-[#6b615c]">
                    {copy.frontCap}
                  </span>
                </span>
                <span className="glass-card block rounded-xl px-2.5 py-2">
                  <span className="block text-[12px] leading-tight font-bold text-[color:var(--ink)]">
                    {copy.name}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-tight text-[color:var(--ink-muted)]">
                    {count ? t.dialogs.counts(count.gifts, count.travels) : '\u00a0'}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </GlassDialog>

      {/* hamburger menu */}
      <GlassDialog
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title={t.dialogs.whereTitle}
        description={t.dialogs.whereBody}
      >
        {/* Four destinations, one glance. The shared travels list used to sit in
            the same stack, which made the menu a five-way choice; it now lives
            below a rule as a single secondary action. */}
        <ul className="space-y-1.5">
          {characters.map((friend, index) => (
            <li key={friend.id}>
              <button
                type="button"
                onClick={() => {
                  goTo(index)
                  setMenuOpen(false)
                }}
                className={cn(
                  'press flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left',
                  index === current ? 'bg-white/16' : 'hover:bg-white/10',
                )}
              >
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full text-[12px] font-bold text-[#fbf7ee] ring-1 ring-white/25"
                  style={{ background: friend.gradient }}
                >
                  {t.slides[friend.id].name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] leading-tight font-bold text-[color:var(--ink)]">
                    {t.slides[friend.id].name}
                  </span>
                  <span className="block truncate text-[11px] text-[color:var(--ink-muted)]">
                    {t.slides[friend.id].tagline}
                  </span>
                </span>
                <Heart
                  aria-hidden="true"
                  className={cn(
                    'size-3.5 shrink-0',
                    index === current ? 'opacity-100' : 'opacity-0',
                  )}
                  style={{ color: friend.accent }}
                />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-2.5 border-t border-white/12 pt-2.5">
          <button
            type="button"
            onClick={(event) => openPanel({ kind: 'travels' }, event.currentTarget)}
            className="press flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-[color:var(--ink-muted)] transition-colors duration-150 hover:bg-white/8 hover:text-[color:var(--ink)]"
          >
            <Compass className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-[11px] font-bold tracking-[0.1em] uppercase">
              {t.dialogs.groupList}
            </span>
            <ArrowRight className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-2xl border border-white/12 px-3 py-2.5 text-[11px] leading-relaxed text-[color:var(--ink-muted)]">
          <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{isCompact ? t.dialogs.hintTouch : t.dialogs.hintPointer}</span>
        </p>
      </GlassDialog>
    </div>
  )
}
