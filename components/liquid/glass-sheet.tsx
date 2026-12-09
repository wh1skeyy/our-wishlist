'use client'

import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'

import { cn } from '@/lib/utils'

/**
 * Bottom sheet built on Radix Dialog so focus trapping, Escape, scroll lock
 * and `aria-modal` come for free — only the visual layer is custom glass.
 */
export function GlassSheet({
  open,
  onOpenChange,
  label,
  description,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  label: string
  /** Optional one-liner; without it Radix is told there is no description. */
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            'fixed inset-0 z-50 bg-[rgba(16,9,13,0.62)] backdrop-blur-[2px]',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          )}
        />
        <DialogPrimitive.Content
          aria-label={label}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'glass-sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88svh] w-full flex-col overflow-hidden rounded-t-[28px] pb-safe',
            'sm:bottom-5 sm:w-[calc(100%-2.5rem)] sm:max-w-2xl sm:rounded-[28px] sm:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)]',
            'data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=open]:duration-300',
            'data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=closed]:duration-200',
            'lg:hidden',
            className,
          )}
        >
          {/* grab handle */}
          <div className="flex shrink-0 justify-center pt-2.5 pb-1" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-white/35" />
          </div>
          <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
