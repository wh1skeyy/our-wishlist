'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCw } from 'lucide-react'

import { GROUP_PHOTO, type Character } from '@/lib/characters'
import { cn } from '@/lib/utils'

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
 * Front carries the character's hand-drawn sprite, the back carries the group
 * photo. Drag it sideways or tap it to flip; the paper lifts, the shadow
 * tightens and the card edge reads as thick stock. When nobody touches it the
 * card floats and leans towards the pointer (or the device tilt on mobile).
 */
export function Polaroid3D({
  character,
  flipped,
  onFlip,
  priority,
  className,
}: Polaroid3DProps) {
  const tiltRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const [lifting, setLifting] = useState(false)
  const liftTimer = useRef<number | undefined>(undefined)
  const gesture = useRef({
    active: false,
    id: -1,
    startX: 0,
    moved: false,
    dx: 0,
    width: 0,
    lastX: 0,
    lastT: 0,
    vx: 0,
  })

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
  const commitFlip = useCallback(() => {
    onFlip()
    setLifting(true)
    window.clearTimeout(liftTimer.current)
    liftTimer.current = window.setTimeout(() => setLifting(false), 820)
  }, [onFlip])

  useEffect(() => () => window.clearTimeout(liftTimer.current), [])

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const width = event.currentTarget.getBoundingClientRect().width || 0
    gesture.current = {
      active: true,
      id: event.pointerId,
      startX: event.clientX,
      moved: false,
      dx: 0,
      width,
      lastX: event.clientX,
      lastT: event.timeStamp,
      vx: 0,
    }
    setDrag(0)
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current
    if (!g.active || g.id !== event.pointerId) return
    const dx = event.clientX - g.startX
    const dt = event.timeStamp - g.lastT
    if (dt > 0) g.vx = (event.clientX - g.lastX) / dt
    g.lastX = event.clientX
    g.lastT = event.timeStamp
    g.dx = dx
    if (!g.moved && Math.abs(dx) > TAP_SLOP_PX) {
      g.moved = true
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Capture is an optimisation; the gesture still works without it.
      }
    }
    if (g.moved) setDrag(dx * DRAG_GEARING)
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current
    if (!g.active || g.id !== event.pointerId) return
    gesture.current = {
      active: false,
      id: -1,
      startX: 0,
      moved: false,
      dx: 0,
      width: 0,
      lastX: 0,
      lastT: 0,
      vx: 0,
    }
    setDrag(null)
    if (!g.moved) {
      commitFlip()
      return
    }

    // Distance is judged against this card's own width, so the pull feels the
    // same on a phone card and on the desktop one; a fast flick also counts.
    const threshold = Math.min(
      FLIP_DRAG_MAX_PX,
      Math.max(FLIP_DRAG_MIN_PX, g.width * FLIP_DRAG_RATIO),
    )
    const flicked = Math.abs(g.vx) > FLICK_VELOCITY && Math.abs(g.dx) > FLICK_MIN_PX
    if (Math.abs(g.dx) > threshold || flicked) commitFlip()
  }

  const handlePointerCancel = () => {
    gesture.current = {
      active: false,
      id: -1,
      startX: 0,
      moved: false,
      dx: 0,
      width: 0,
      lastX: 0,
      lastT: 0,
      vx: 0,
    }
    setDrag(null)
  }

  const rotation = (flipped ? 180 : 0) + (drag ?? 0)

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
                ? `Flip ${character.name}'s polaroid back to the portrait`
                : `Flip ${character.name}'s polaroid to the group photo`
            }
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClick={(event) => {
              // Keyboard activation reports detail 0; pointer taps are already
              // handled on pointerup, so this keeps Space/Enter working.
              if (event.detail === 0) commitFlip()
            }}
            className="polaroid-inner relative block aspect-[3.5/4.25] w-full touch-none rounded-[10px] text-left select-none"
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
                  src={character.sprite}
                  alt={`${character.name}, drawn by hand`}
                  fill
                  sizes="(min-width: 1024px) 420px, 62vw"
                  priority={priority}
                  className="object-cover"
                />
                <span
                  className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-white/60 text-[#5d534d] backdrop-blur-[2px]"
                  aria-hidden="true"
                >
                  <RotateCw className="size-4" strokeWidth={2.2} />
                </span>
              </span>

              <span
                className="absolute flex items-center justify-center"
                style={{ left: '5.7%', right: '5.7%', bottom: '0', height: '21.1%' }}
              >
                <span className="font-handwriting -rotate-[1.2deg] text-[15px] leading-none text-[#6b615c] sm:text-[17px] lg:text-[19px]">
                  {character.frontCap}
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
                  alt="The four of them, together"
                  fill
                  sizes="(min-width: 1024px) 420px, 62vw"
                  className="object-cover"
                />
                <span
                  className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-white/60 text-[#5d534d] backdrop-blur-[2px]"
                  aria-hidden="true"
                >
                  <RotateCw className="size-4" strokeWidth={2.2} />
                </span>
              </span>

              <span
                className="absolute flex items-center justify-center px-2 text-center"
                style={{ left: '5.7%', right: '5.7%', bottom: '0', height: '21.1%' }}
              >
                <span className="font-handwriting -rotate-[1.2deg] text-[12px] leading-[1.15] text-[#6b615c] sm:text-[13px] lg:text-[15px]">
                  {character.backCaption}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
