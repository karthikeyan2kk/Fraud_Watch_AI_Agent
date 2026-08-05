import type { AnalysisBlock } from '../types'

const STAGES = ['Analyzing', 'Reviewing', 'Answered'] as const

function stageIndex(status: AnalysisBlock['status']): number {
  switch (status) {
    case 'streaming': return 0
    case 'reviewing': return 1
    case 'complete': return 2
    case 'error': return -1
  }
}

interface StatusStepperProps {
  status: AnalysisBlock['status']
}

export default function StatusStepper({ status }: StatusStepperProps) {
  const active = stageIndex(status)
  const isError = status === 'error'
  const label = isError ? 'Needs review' : STAGES[active] ?? 'Answered'

  return (
    <div className="inline-flex items-center gap-2" role="status" aria-label={label}>
      <div className="flex items-center">
        {STAGES.map((stage, i) => {
          const done = !isError && i < active
          const isActive = !isError && i === active
          const dotClass = isError && i === 0
            ? 'bg-error'
            : done
              ? 'bg-success'
              : isActive
                ? 'bg-accent'
                : 'bg-border'

          return (
            <div key={stage} className="flex items-center">
              <span
                className={`h-2 w-2 rounded-full transition-colors ${dotClass} ${isActive ? 'animate-pulse' : ''}`}
              />
              {i < STAGES.length - 1 && (
                <span className={`h-px w-5 transition-colors ${done ? 'bg-success' : 'bg-border'}`} />
              )}
            </div>
          )
        })}
      </div>
      <span className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${isError ? 'text-error' : 'text-text-secondary'}`}>
        {label}
      </span>
    </div>
  )
}
