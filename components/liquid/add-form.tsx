'use client'

import { useState } from 'react'

import { GIFT_PRIORITIES, TRAVEL_STATUSES, type ListTab } from '@/lib/wishlist'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

export type NewItemInput = {
  item_name: string
  link: string
  image_url: string
  priority: string
  note: string
  status: string
  date_to_go: string
  estimated_budget: string
  activity_tags: string
}

const EMPTY: NewItemInput = {
  item_name: '',
  link: '',
  image_url: '',
  priority: 'medium',
  note: '',
  status: 'dreaming',
  date_to_go: '',
  estimated_budget: '',
  activity_tags: '',
}

type AddFormProps = {
  tab: ListTab
  /** Travel rows are shared, so only the gift form takes a priority. */
  onSubmit: (input: NewItemInput) => Promise<void>
  onCancel: () => void
}

export function AddForm({ tab, onSubmit, onCancel }: AddFormProps) {
  const { t, label } = useI18n()
  const [form, setForm] = useState<NewItemInput>(EMPTY)
  const [saving, setSaving] = useState(false)
  const isTravel = tab === 'travels'

  function set<K extends keyof NewItemInput>(key: K, value: NewItemInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.item_name.trim() || saving) return
    setSaving(true)
    try {
      await onSubmit(form)
      setForm(EMPTY)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="wipe-up wipe-quick mt-3 space-y-3">
      <Field label={isTravel ? t.form.whereTo : t.form.whatLove}>
        <input
          autoFocus
          value={form.item_name}
          onChange={(e) => set('item_name', e.target.value)}
          placeholder={isTravel ? t.form.wherePlaceholder : t.form.whatPlaceholder}
          className={inputClass}
          required
        />
      </Field>

      {isTravel ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.form.status}>
            <select
              value={form.status}
              onChange={(e) => set('status', e.target.value)}
              className={cn(inputClass, 'appearance-none')}
            >
              {TRAVEL_STATUSES.map((s) => (
                <option key={s} value={s} className="bg-[#2c1a22]">
                  {label(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.form.when}>
            <input
              type="date"
              value={form.date_to_go}
              onChange={(e) => set('date_to_go', e.target.value)}
              className={cn(inputClass, '[color-scheme:dark]')}
            />
          </Field>
          <Field label={t.form.budget}>
            <input
              value={form.estimated_budget}
              onChange={(e) => set('estimated_budget', e.target.value)}
              placeholder={t.form.budgetPlaceholder}
              className={inputClass}
            />
          </Field>
          <Field label={t.form.vibe}>
            <input
              value={form.activity_tags}
              onChange={(e) => set('activity_tags', e.target.value)}
              placeholder={t.form.vibePlaceholder}
              className={inputClass}
            />
          </Field>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.form.priority}>
            <select
              value={form.priority}
              onChange={(e) => set('priority', e.target.value)}
              className={cn(inputClass, 'appearance-none')}
            >
              {GIFT_PRIORITIES.map((p) => (
                <option key={p} value={p} className="bg-[#2c1a22]">
                  {label(p)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.form.link}>
            <input
              type="url"
              value={form.link}
              onChange={(e) => set('link', e.target.value)}
              placeholder="https://"
              className={inputClass}
            />
          </Field>
        </div>
      )}

      <Field label={t.form.imageUrl}>
        <input
          type="url"
          value={form.image_url}
          onChange={(e) => set('image_url', e.target.value)}
          placeholder="https://…"
          className={inputClass}
        />
      </Field>

      <Field label={t.form.note}>
        <textarea
          value={form.note}
          onChange={(e) => set('note', e.target.value)}
          rows={2}
          placeholder={isTravel ? t.form.noteTravelPlaceholder : t.form.noteGiftPlaceholder}
          className={cn(inputClass, 'resize-none leading-relaxed')}
        />
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={saving || !form.item_name.trim()}
          className="press h-11 flex-1 rounded-full bg-[color:var(--ink)] px-5 text-[12px] font-bold tracking-[0.08em] text-[#3d202c] uppercase transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
        >
          {/* Keyed so the label re-enters through a mask wipe rather than
              blinking from one word to another. */}
          <span key={saving ? 'saving' : 'idle'} className="wipe-up inline-block">
            {saving ? t.form.saving : t.form.submit}
          </span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="press h-11 rounded-full border border-white/25 px-5 text-[12px] font-bold tracking-[0.08em] text-[color:var(--ink-muted)] uppercase transition-colors duration-150 hover:bg-white/10 hover:text-[color:var(--ink)]"
        >
          {t.form.cancel}
        </button>
      </div>
    </form>
  )
}

const inputClass =
  'glass-field h-11 w-full rounded-xl px-3.5 text-[13px] text-[color:var(--ink-strong)] placeholder:text-[color:var(--ink-faint)] outline-none transition-colors duration-150 focus:border-white/45'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-bold tracking-[0.14em] text-[color:var(--ink-muted)] uppercase">
        {label}
      </span>
      {children}
    </label>
  )
}
