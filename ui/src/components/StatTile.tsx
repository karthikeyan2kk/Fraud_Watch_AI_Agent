import type { ReactNode } from 'react'

interface StatTileProps {
  label: string
  value: string
  tone?: 'neutral' | 'danger' | 'success'
  icon?: ReactNode
  loading?: boolean
}

const TONE_CLASSES: Record<string, string> = {
  neutral: 'text-text',
  danger: 'text-danger',
  success: 'text-success',
}

const TONE_CHIP_CLASSES: Record<string, string> = {
  neutral: 'bg-surface-alt text-text-muted',
  danger: 'bg-danger/10 text-danger',
  success: 'bg-success/10 text-success',
}

export default function StatTile({ label, value, tone = 'neutral', icon, loading = false }: StatTileProps) {
  return (
    <div className="flex w-full items-center gap-3.5 rounded-xl border border-border bg-surface px-3.5 py-3 text-left">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${TONE_CHIP_CLASSES[tone]}`}>
        {icon}
      </span>
      <div className="min-w-0 text-left">
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">{label}</p>
        {loading ? (
          <div className="mt-1 h-6 w-16 animate-pulse rounded bg-surface-alt" />
        ) : (
          <p className={`text-xl font-semibold tracking-tight ${TONE_CLASSES[tone]}`}>{value}</p>
        )}
      </div>
    </div>
  )
}
