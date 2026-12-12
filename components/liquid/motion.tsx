'use client'

import type { CSSProperties, ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * A checkmark that draws itself along its own stroke.
 *
 * The SVG is a single path with `pathLength="1"`, so the dash arithmetic in
 * `.tick` (globals.css) works at any size without measuring anything.
 */
export function TickCheck({ className, size = 14 }: { className?: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={cn('tick shrink-0', className)}
    >
      <path
        d="M4.5 12.6 9.6 17.6 19.5 6.6"
        pathLength={1}
        stroke="currentColor"
        strokeWidth={3.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Two glyphs in one slot, crossfaded with a scale and a blur.
 *
 * `on` picks the visible one, so a toggle reads as the icon resolving into its
 * other state rather than a picture being swapped out for a different picture.
 */
export function IconSwap({
  on,
  from,
  to,
  className,
}: {
  on: boolean
  from: ReactNode
  to: ReactNode
  className?: string
}) {
  return (
    <span className={cn('icon-swap', className)} aria-hidden="true">
      <span data-on={String(!on)} className="grid place-items-center">
        {from}
      </span>
      <span data-on={String(on)} className="grid place-items-center">
        {to}
      </span>
    </span>
  )
}

/** Just the size box + centring, for icons that only need the swap wrapper. */
export function iconSlot(className?: string): string {
  return cn('grid place-items-center', className)
}

export type OriginStyle = CSSProperties & { '--from-x'?: string; '--from-y'?: string }

/**
 * Turns an opener's bounding box into the transform origin for a surface that
 * should appear to grow out of it. Both rects are measured by the caller: the
 * opener at open time, the surface once it mounts.
 */
export function originFrom(openerRect: DOMRect | null, target: DOMRect | null): OriginStyle {
  const style: OriginStyle = {}
  if (!openerRect || !target) return style

  const width = target.width || 1
  const height = target.height || 1

  const x = ((openerRect.left + openerRect.width / 2 - target.left) / width) * 100
  const y = ((openerRect.top + openerRect.height / 2 - target.top) / height) * 100

  style['--from-x'] = `${Math.max(-20, Math.min(120, x)).toFixed(1)}%`
  style['--from-y'] = `${Math.max(-20, Math.min(120, y)).toFixed(1)}%`
  return style
}
