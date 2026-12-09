'use client'

import { useEffect, useState } from 'react'

/**
 * Matches the `lg` Tailwind breakpoint (1024px).
 *
 * The layout swaps the bottom sheet for the side panel at exactly this width,
 * so the hook must agree with `lg:hidden` / `hidden lg:block` or a tablet gets
 * neither one. Kept separate from the vendored shadcn `useIsMobile` (768px),
 * which the sidebar component still relies on.
 */
export const COMPACT_BREAKPOINT = 1024

export function useCompact() {
  const [compact, setCompact] = useState<boolean | undefined>(undefined)

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${COMPACT_BREAKPOINT - 1}px)`)
    const onChange = () => setCompact(window.innerWidth < COMPACT_BREAKPOINT)
    mql.addEventListener('change', onChange)
    onChange()
    return () => mql.removeEventListener('change', onChange)
  }, [])

  // First paint assumes desktop so the server and client markup agree; the
  // effect corrects it before anything is interacted with.
  return !!compact
}
