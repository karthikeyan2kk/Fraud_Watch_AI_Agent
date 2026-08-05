import { useRef } from 'react'
import { ShieldAlert, LayoutDashboard, AlertTriangle, DollarSign, Receipt, Upload } from 'lucide-react'
import { useStore } from '../store'
import StatTile from './StatTile'

function formatCount(value: number | undefined): string {
  if (value === undefined) return '—'
  return value.toLocaleString()
}

function formatPercent(value: number | undefined): string {
  if (value === undefined) return '—'
  return `${(value * 100).toFixed(2)}%`
}

function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `$${value.toFixed(2)}`
}

export default function Sidebar() {
  const overview = useStore((s) => s.overview)
  const tables = useStore((s) => s.tables)
  const uploadFiles = useStore((s) => s.uploadFiles)
  const loading = overview === null
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <aside className="sticky top-0 flex h-screen w-72 shrink-0 flex-col gap-6 overflow-y-auto border-r border-border bg-white py-5">
      <div className="flex items-center gap-3 px-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div className="min-w-0 text-left">
          <h1 className="truncate text-base font-semibold tracking-tight text-text">Fraud Watch</h1>
          <p className="truncate text-xs text-text-secondary">Transaction monitoring</p>
        </div>
      </div>

      <div className="px-5">
        <span
          aria-current="page"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-surface-alt px-3 text-xs font-semibold uppercase tracking-[0.1em] text-accent ring-1 ring-border"
        >
          <LayoutDashboard className="h-[15px] w-[15px]" />
          Dashboard
        </span>
      </div>

      <div className="flex flex-col gap-2 px-5">
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">Overview</p>
        <StatTile
          label="Transactions"
          value={formatCount(overview?.total_transactions)}
          icon={<Receipt className="h-[22px] w-[22px]" />}
          loading={loading}
        />
        <StatTile
          label="Fraud Cases"
          value={formatCount(overview?.fraud_count)}
          tone="danger"
          icon={<ShieldAlert className="h-[22px] w-[22px]" />}
          loading={loading}
        />
        <StatTile
          label="Fraud Rate"
          value={formatPercent(overview?.fraud_rate)}
          tone="danger"
          icon={<AlertTriangle className="h-[22px] w-[22px]" />}
          loading={loading}
        />
        <StatTile
          label="Avg. Transaction"
          value={formatCurrency(overview?.avg_amount)}
          icon={<DollarSign className="h-[22px] w-[22px]" />}
          loading={loading}
        />
        <StatTile
          label="Avg. Fraud Amount"
          value={formatCurrency(overview?.avg_fraud_amount)}
          tone="danger"
          icon={<DollarSign className="h-[22px] w-[22px]" />}
          loading={loading}
        />
      </div>

      <div className="mt-auto flex flex-col gap-2 px-5">
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">
          {tables.length} dataset{tables.length === 1 ? '' : 's'} loaded
        </p>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:border-accent/40 hover:text-accent"
        >
          <Upload className="h-4 w-4" />
          Add dataset
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".csv,.xlsx,.xls,.parquet"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            if (files.length > 0) uploadFiles(files)
            e.target.value = ''
          }}
          className="hidden"
        />
      </div>
    </aside>
  )
}
