import type { StatData } from '../types'

interface StatArtifactProps {
  data: StatData
  title: string
}

export default function StatArtifact({ data, title }: StatArtifactProps) {
  const displayValue =
    typeof data.value === 'number'
      ? data.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : String(data.value)

  return (
    <div className="rounded-xl border border-border bg-surface-alt p-5 text-center">
      <div className="text-3xl font-semibold tracking-tight text-accent">{displayValue}</div>
      <div className="mt-2 text-sm text-text-secondary">{title || data.label}</div>
    </div>
  )
}
