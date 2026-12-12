'use client'

import { useEffect, type RefObject } from 'react'

/**
 * Past-the-end resistance for a scroll container.
 *
 * Native `overscroll-behavior: contain` quietly swallows the extra delta, which
 * feels like the surface went dead at the edge. This hooks the same gesture and
 * gives it a little travel instead: every further pixel moves the container a
 * fraction of the way, capped, and the moment the gesture stops the spring
 * curve carries it back to rest.
 *
 * The pull is written to `--rubber` on the container itself; `.rubber-y` in
 * globals.css turns that into the transform, so the animation stays on the
 * compositor and the scroll position is never touched.
 */
const RESISTANCE = 0.34
const MAX_PULL = 78
const WHEEL_GAIN = 0.6
const TOUCH_GAIN = 0.7
const RELEASE_MS = 460
const TOUCH_ARM_PX = 8

export function useRubberBand<T extends HTMLElement>(
  ref: RefObject<T | null>,
  enabled = true,
): void {
  useEffect(() => {
    const node = ref.current
    if (!node || !enabled) return
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let pull = 0
    let raf = 0
    let timer = 0
    let armed = false
    let startY = 0
    let lastY = 0

    const paint = () => {
      raf = 0
      node.style.setProperty('--rubber', `${pull.toFixed(2)}px`)
    }

    const schedule = () => {
      if (raf) return
      raf = window.requestAnimationFrame(paint)
    }

    const bounds = () => {
      const max = node.scrollHeight - node.clientHeight
      return { atTop: node.scrollTop <= 0, atBottom: max <= 1 || node.scrollTop >= max - 1 }
    }

    const begin = () => {
      node.classList.add('rubber-y', 'is-pulling')
    }

    const release = () => {
      if (pull === 0 && !node.classList.contains('rubber-y')) return
      pull = 0
      window.clearTimeout(timer)
      node.classList.remove('is-pulling')
      // Write the resting value now rather than through `requestAnimationFrame`:
      // the class is about to come off, and a coalesced frame that never lands
      // would leave a stale pull behind the transform for the next gesture.
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
      node.style.setProperty('--rubber', '0px')
      timer = window.setTimeout(() => {
        if (pull === 0) {
          node.classList.remove('rubber-y')
          node.style.removeProperty('--rubber')
        }
      }, RELEASE_MS)
    }

    const push = (delta: number, gain: number) => {
      const { atTop, atBottom } = bounds()
      // `delta` is how far the finger / wheel wants to keep going outward.
      const outward = (atTop && delta > 0) || (atBottom && delta < 0)
      if (!outward) {
        release()
        return
      }

      begin()
      window.clearTimeout(timer)
      const start = pull === 0
      const next = pull + delta * RESISTANCE * gain
      pull = Math.max(-MAX_PULL, Math.min(MAX_PULL, next))
      // The first movement of a gesture paints right away so the edge answers
      // the very first wheel tick; only the rest of the streak is coalesced.
      if (start) {
        if (raf) {
          window.cancelAnimationFrame(raf)
          raf = 0
        }
        paint()
      } else {
        schedule()
      }
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return
      const dy = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
      if (dy === 0) return
      // Scrolling up (negative deltaY) pulls the top edge down.
      push(-dy, WHEEL_GAIN)
      // Whatever is left of the gesture after the pull still scrolls normally;
      // the pull only takes over once the container is already at the bound.
      timer = window.setTimeout(release, 160)
    }

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        armed = false
        return
      }
      startY = event.touches[0].clientY
      lastY = startY
      armed = true
    }

    const onTouchMove = (event: TouchEvent) => {
      if (!armed || event.touches.length !== 1) return
      const y = event.touches[0].clientY
      // Incremental, not total travel: a move event only knows how far the
      // finger went since the last one, and feeding the whole offset in again
      // would pile the distance up on every frame.
      const dy = y - lastY
      lastY = y
      if (Math.abs(y - startY) < TOUCH_ARM_PX) return
      if (dy === 0) return
      // Finger down = content down = positive pull.
      push(dy, TOUCH_GAIN)
    }

    const onTouchEnd = () => {
      armed = false
      release()
    }

    node.addEventListener('wheel', onWheel, { passive: true })
    node.addEventListener('touchstart', onTouchStart, { passive: true })
    node.addEventListener('touchmove', onTouchMove, { passive: true })
    node.addEventListener('touchend', onTouchEnd, { passive: true })
    node.addEventListener('touchcancel', onTouchEnd, { passive: true })

    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      node.removeEventListener('wheel', onWheel)
      node.removeEventListener('touchstart', onTouchStart)
      node.removeEventListener('touchmove', onTouchMove)
      node.removeEventListener('touchend', onTouchEnd)
      node.removeEventListener('touchcancel', onTouchEnd)
      node.classList.remove('rubber-y', 'is-pulling')
      node.style.removeProperty('--rubber')
    }
  }, [ref, enabled])
}
