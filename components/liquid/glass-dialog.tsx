'use client'

import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

/**
 * Centred glass modal. Radix supplies the behaviour (focus trap, Escape,
 * scroll lock); this only dresses it in the liquid-glass material.
 */
export function GlassDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  const { t } = useI18n()
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            // Same recess as the sheet: blur does the separating, the veil only
            // tints. A near-opaque grey would bury the wash that carries the
            // page's warmth and the contrast floor.
            'dialog-veil fixed inset-0 z-50 bg-[rgba(16,9,13,0.3)] backdrop-blur-[8px] backdrop-saturate-125',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          )}
        />
        <DialogPrimitive.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'glass-sheet fixed top-1/2 left-1/2 z-50 flex max-h-[86svh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[26px] border',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
            className,
          )}
        >
          <div className="flex items-start gap-3 px-6 pt-5 pb-3">
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="t-headline text-[color:var(--ink-strong)]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-[11px] leading-relaxed text-[color:var(--ink-muted)]">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label={t.dialogs.close}
              className="press grid size-12 shrink-0 place-items-center rounded-full border border-white/30 bg-white/12 text-[color:var(--ink-strong)] transition-colors duration-150 hover:bg-white/22"
            >
              <X className="size-[18px]" strokeWidth={2.4} aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
