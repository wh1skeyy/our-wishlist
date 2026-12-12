'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MoveHorizontal, RotateCw } from 'lucide-react'

import { GROUP_PHOTO, type Character } from '@/lib/characters'
import { IconSwap } from '@/components/liquid/motion'
import { notePolaroidDrag } from '@/lib/polaroid-drag'
import { cn } from '@/lib/utils'
import { useCompact } from '@/lib/use-compact'
import { useI18n } from '@/lib/i18n'

/** How far you have to drag before the card commits to a flip, as a share of
 *  the card's own width — so a small phone card and a big desktop card need
 *  the same *proportional* effort. Both directions use the same threshold. */
const FLIP_DRAG_RATIO = 0.22
const FLIP_DRAG_MIN_PX = 44
const FLIP_DRAG_MAX_PX = 104
/** A quick flick flips even if it never reached the distance threshold — but it
 *  still has to travel far enough to be a flick and not a nervous twitch. */
const FLICK_VELOCITY = 0.6 // px per ms (600 px/s)
const FLICK_MIN_PX = 34
/** Below this the gesture still counts as a tap. */
const TAP_SLOP_PX = 7
/** Rotation follows the finger at this ratio, so it feels weighted. */
const DRAG_GEARING = 0.55
/** Card thickness, split evenly either side of the paper plane. */
const FACE_Z = 2.4
const SLICES = [1.8, 0.6, -0.6, -1.8]

type Polaroid3DProps = {
  character: Character
  flipped: boolean
  onFlip: () => void
  priority?: boolean
  className?: string
}

/**
 * The centrepiece: a real two-sided polaroid on a perspective stage.
 *
 * Front carries the character's photo, the back carries the group photo. On a
 * phone, pull it sideways — either way — and it turns after your finger; on a
 * pointer layout it is a plain click. The paper lifts, the shadow tightens and
 * the card edge reads as thick stock. When nobody touches it the card floats
 * and leans towards the pointer (or the device tilt on mobile).
 */
export function Polaroid3D({
  character,
  flipped,
  onFlip,
  priority,
  className,
}: Polaroid3DProps) {
  const tiltRef = useRef<HTMLDivElement>(null)
  const compact = useCompact()
  const { t } = useI18n()
  const slideCopy = t.slides[character.id]
  /** Touch layouts drag the card; pointer layouts click it. The choice follows
   *  the layout, not the input device, so a touchscreen laptop on the wide
   *  layout still flips with a click. */
  const dragMode = compact
  const dragModeRef = useRef(dragMode)
  dragModeRef.current = dragMode

  const [drag, setDrag] = useState<number | null>(null)
  const [lifting, setLifting] = useState(false)
  const liftTimer = useRef<number | undefined>(undefined)
  /** A tap on the card in drag mode is not a flip; it wakes the drag hint. */
  const [nudged, setNudged] = useState(false)
  const nudgeTimer = useRef<number | undefined>(undefined)
  const gesture = useRef({
    active: false,
    id: -1,
    startX: 0,
    startY: 0,
    moved: false,
    dx: 0,
    dy: 0,
    width: 0,
    lastX: 0,
    lastT: 0,
    vx: 0,
  })

  /* --------------------------- which face is up --------------------------- */
  /** Rotation is a count of half-turns, not a boolean, so a flip always
   *  continues *forward* from wherever the card is: drag left and the card
   *  finishes rotating left instead of swinging all the way back around.
   *  Even counts show the portrait, odd counts the group photo. */
  const [turn, setTurn] = useState(0)
  const turnRef = useRef(0)

  useEffect(() => {
    // The parent owns `flipped`; when it says something else (a new slide, a
    // reset), nudge the half-turn count to the nearest matching face.
    const want = flipped ? 1 : 0
    const parity = ((turnRef.current % 2) + 2) % 2
    if (parity === want) return
    const next = turnRef.current + (want === 1 ? 1 : -1)
    turnRef.current = next
    setTurn(next)
  }, [flipped])

  /* ------------------------------- parallax ------------------------------- */
  useEffect(() => {
    const node = tiltRef.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    let frame = 0
    let next = { x: 0, y: 0 }

    const paint = () => {
      frame = 0
      node.style.setProperty('--tilt-x', `${next.x.toFixed(2)}deg`)
      node.style.setProperty('--tilt-y', `${next.y.toFixed(2)}deg`)
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(paint)
    }

    const onMove = (event: PointerEvent) => {
      const nx = (event.clientX / window.innerWidth) * 2 - 1
      const ny = (event.clientY / window.innerHeight) * 2 - 1
      next = { x: -ny * 6, y: nx * 8 }
      queue()
    }

    const onTilt = (event: DeviceOrientationEvent) => {
      const gamma = event.gamma ?? 0
      const beta = event.beta ?? 0
      next = {
        x: Math.max(-6, Math.min(6, (beta - 40) * 0.16)),
        y: Math.max(-8, Math.min(8, gamma * 0.2)),
      }
      queue()
    }

    if (fine) window.addEventListener('pointermove', onMove, { passive: true })
    else window.addEventListener('deviceorientation', onTilt)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [])

  /* --------------------------------- flip --------------------------------- */
  /** `direction` is +1 for a turn to the right, -1 to the left, 0 for
   *  whichever way is shorter. Both signs land on the other face, so a drag
   *  in either direction flips, and the card finishes the way it was pushed
   *  instead of swinging back around. */
  const commitFlip = useCallback(
    (direction: 1 | -1 | 0 = 0) => {
      const step = direction === 0 ? 1 : direction
      const next = turnRef.current + step
      turnRef.current = next
      setTurn(next)
      notePolaroidDrag()
      onFlip()
      setLifting(true)
      window.clearTimeout(liftTimer.current)
      liftTimer.current = window.setTimeout(() => setLifting(false), 660)
    },
    [onFlip],
  )

  useEffect(
    () => () => {
      window.clearTimeout(liftTimer.current)
      window.clearTimeout(nudgeTimer.current)
    },
    [],
  )

  const resetGesture = () => {
    gesture.current = {
      active: false,
      id: -1,
      startX: 0,
      startY: 0,
      moved: false,
      dx: 0,
      dy: 0,
      width: 0,
      lastX: 0,
      lastT: 0,
      vx: 0,
    }
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const width = event.currentTarget.getBoundingClientRect().width || 0
    gesture.current = {
      active: true,
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      dx: 0,
      dy: 0,
      width,
      lastX: event.clientX,
      lastT: event.timeStamp,
      vx: 0,
    }
    // Only the drag surface previews rotation on touch; a click on desktop
    // leaves the card resting until the tap completes.
    setDrag(dragModeRef.current ? turnRef.current * 180 : null)
    setNudged(false)
    if (!dragModeRef.current) {
      // The card leans towards the cursor while you hover, so the paper can
      // shift a hair between press and release. Holding the pointer keeps the
      // release — and therefore the click — on the card instead of dropping it
      // on whatever slid underneath.
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Capture is an optimisation; a plain click still works without it.
      }
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current
    if (!g.active || g.id !== event.pointerId) return

    const dx = event.clientX - g.startX
    const dy = event.clientY - g.startY
    const dt = event.timeStamp - g.lastT
    if (dt > 0) g.vx = (event.clientX - g.lastX) / dt
    g.lastX = event.clientX
    g.lastT = event.timeStamp
    g.dx = dx
    g.dy = dy

    // A mouse drags nothing on desktop: the card is a click target there. The
    // distance is still recorded above so pointerup can tell a click from a
    // mouse-down-and-sweep, which must not flip.
    if (!dragModeRef.current) return

    // A drag is claimed only once it is clearly sideways: a finger that moves
    // mostly up or down is swiping the deck, and must not grab the card.
    if (!g.moved && Math.abs(dx) > TAP_SLOP_PX && Math.abs(dx) > Math.abs(dy)) {
      g.moved = true
      notePolaroidDrag()
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Capture is an optimisation; the gesture still works without it.
      }
    }
    if (!g.moved) return
    notePolaroidDrag()
    // The half-turn the card is already on is the origin, so pulling the group
    // photo to the left continues in the direction of the finger.
    setDrag(turnRef.current * 180 + dx * DRAG_GEARING)
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current
    if (!g.active || g.id !== event.pointerId) return
    resetGesture()
    setDrag(null)
    const tapped = Math.abs(g.dx) <= TAP_SLOP_PX && Math.abs(g.dy) <= TAP_SLOP_PX

    // ---- desktop: a click flips, and only a click ----
    if (!dragModeRef.current) {
      if (tapped) commitFlip()
      return
    }

    // ---- touch: the card flips when the finger has actually pulled it ----
    if (!g.moved) {
      // Tapping the card on a phone is a gentle nudge, not a flip — the hint
      // on the badge teaches the drag instead of a stray tap hiding it.
      if (!tapped) return
      setNudged(true)
      window.clearTimeout(nudgeTimer.current)
      nudgeTimer.current = window.setTimeout(() => setNudged(false), 1100)
      return
    }

    // Distance is judged against this card's own width, so the pull feels the
    // same on a small phone card and on a large one; a fast flick also counts.
    const threshold = Math.min(
      FLIP_DRAG_MAX_PX,
      Math.max(FLIP_DRAG_MIN_PX, g.width * FLIP_DRAG_RATIO),
    )
    const flicked = Math.abs(g.vx) > FLICK_VELOCITY && Math.abs(g.dx) > FLICK_MIN_PX
    if (Math.abs(g.dx) > threshold || flicked) {
      // Pull left → the card finishes turning left; pull right → it turns back
      // the other way. Either sign surfaces the next face.
      commitFlip(g.dx < 0 ? -1 : 1)
    }
  }

  const handlePointerCancel = () => {
    resetGesture()
    setDrag(null)
  }

  const rotation = drag ?? turn * 180

  return (
    <div className={cn('polaroid-stage w-full', lifting && 'is-lifting', className)}>
      <div className="polaroid-shadow" aria-hidden="true" />

      <div className="polaroid-bob">
        <div className="polaroid-tilt" ref={tiltRef}>
          <button
            type="button"
            data-polaroid=""
            aria-pressed={flipped}
            aria-label={
              flipped
                ? t.polaroid.flipToFront(slideCopy.name)
                : t.polaroid.flipToBack(slideCopy.name)
            }
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClick={(event) => {
              // Keyboard activation reports detail 0; pointer taps are already
              // handled on pointerup, so this keeps Space/Enter working on
              // every layout — a keyboard user cannot be expected to drag.
              if (event.detail === 0) commitFlip()
            }}
            className={cn(
              'polaroid-inner relative block aspect-[3.5/4.25] w-full rounded-[10px] text-left select-none',
              nudged && 'is-nudged',
            )}
            style={{
              transform: `rotateY(${rotation}deg)`,
              transition: drag === null ? undefined : 'none',
            }}
          >
            {/* ---- paper thickness, visible only while the card turns ---- */}
            <span className="polaroid-stack" aria-hidden="true">
              {SLICES.map((z) => (
                <span key={z} className="polaroid-sheet" style={{ transform: `translateZ(${z}px)` }} />
              ))}
            </span>

            {/* ------------------------------ front ------------------------------ */}
            <span
              className="polaroid-face polaroid-paper absolute inset-0 block overflow-hidden rounded-[10px]"
              style={{ transform: `translateZ(${FACE_Z}px)` }}
            >
              <span
                className="absolute block overflow-hidden bg-[#e7ded1]"
                style={{ left: '5.7%', right: '5.7%', top: '5.9%', aspectRatio: '1 / 1' }}
              >
                <Image
                  src={character.photo}
                  alt={t.polaroid.portraitAlt(slideCopy.name)}
                  fill
                  sizes="(min-width: 1024px) 420px, 62vw"
                  priority={priority}
                  className="object-cover"
                />
                <span
                  className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-white/60 text-[#5d534d] backdrop-blur-[2px] transition-colors duration-300"
                  aria-hidden="true"
                >
                  <IconSwap
                    on={dragMode}
                    className="size-4"
                    from={<RotateCw className="size-4" strokeWidth={2.2} />}
                    to={<MoveHorizontal className="size-4" strokeWidth={2.4} />}
                  />
                </span>
              </span>

              <span
                className="absolute flex items-center justify-center"
                style={{ left: '5.7%', right: '5.7%', bottom: '0', height: '21.1%' }}
              >
                <span className="font-handwriting -rotate-[1.2deg] text-[15px] leading-none text-[#6b615c] sm:text-[17px] lg:text-[19px]">
                  {slideCopy.frontCap}
                </span>
              </span>
            </span>

            {/* ------------------------------- back ------------------------------- */}
            <span
              className="polaroid-face polaroid-paper polaroid-back block overflow-hidden rounded-[10px]"
              style={{ transform: `rotateY(180deg) translateZ(${FACE_Z}px)` }}
            >
              <span
                className="absolute block overflow-hidden bg-[#e7ded1]"
                style={{ left: '5.7%', right: '5.7%', top: '5.9%', aspectRatio: '1 / 1' }}
              >
                <Image
                  src={GROUP_PHOTO}
                  alt={t.polaroid.groupAlt}
                  fill
                  sizes="(min-width: 1024px) 420px, 62vw"
                  className="object-cover"
                />
                <span
                  className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-white/60 text-[#5d534d] backdrop-blur-[2px] transition-colors duration-300"
                  aria-hidden="true"
                >
                  <IconSwap
                    on={dragMode}
                    className="size-4"
                    from={<RotateCw className="size-4" strokeWidth={2.2} />}
                    to={<MoveHorizontal className="size-4" strokeWidth={2.4} />}
                  />
                </span>
              </span>

              <span
                className="absolute flex items-center justify-center px-2 text-center"
                style={{ left: '5.7%', right: '5.7%', bottom: '0', height: '21.1%' }}
              >
                <span className="font-handwriting -rotate-[1.2deg] text-[12px] leading-[1.15] text-[#6b615c] sm:text-[13px] lg:text-[15px]">
                  {slideCopy.backCaption}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
