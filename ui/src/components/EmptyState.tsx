import { Search } from 'lucide-react'

export default function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white/60 px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <Search className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-text">No questions yet</h2>
      <p className="mt-1 max-w-sm text-sm text-text-secondary">
        Ask a question below or pick a suggestion to start investigating the transaction data.
      </p>
    </div>
  )
}
