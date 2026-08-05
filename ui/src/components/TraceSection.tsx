import { useEffect, useState } from 'react'
import { AlertCircle, ChevronDown, ChevronRight, Code2 } from 'lucide-react'

import type { TraceTurn } from '../types'
import ArtifactGrid from './ArtifactGrid'
import ThinkingBars from './ThinkingBars'

interface TraceSectionProps {
  turns: TraceTurn[]
  expanded: boolean
  onToggle: () => void
  status: 'streaming' | 'reviewing' | 'complete' | 'error'
}

function turnSummary(turn: TraceTurn, isConcludedTurn: boolean): string {
  if (turn.error) return 'Ended with an error'
  if (turn.result) return 'Produced an execution result'
  if (isConcludedTurn) return 'Concluded the analysis'
  return 'In progress'
}

function turnBadgeClass(turn: TraceTurn, isExpanded: boolean, isConcludedTurn: boolean): string {
  if (turn.error) {
    return isExpanded ? 'border-error/40 bg-error/5' : 'border-error/20 bg-error/5'
  }
  if (turn.result || isConcludedTurn) {
    return isExpanded ? 'border-success/30 bg-success/5' : 'border-border bg-surface-alt/60'
  }
  return isExpanded ? 'border-accent/30 bg-accent/5' : 'border-border bg-surface-alt/60'
}

function previewThought(turn: TraceTurn): string {
  if (turn.thought.length <= 96) return turn.thought
  return `${turn.thought.slice(0, 93)}...`
}

export default function TraceSection({ turns, expanded, onToggle, status }: TraceSectionProps) {
  const latestTurn = turns[turns.length - 1] ?? null
  const [expandedTurnId, setExpandedTurnId] = useState<string | null>(null)
  const [codeTurnId, setCodeTurnId] = useState<string | null>(null)
  const artifactCount = turns.reduce((count, turn) => count + turn.artifacts.length, 0)
  const thoughtLabel = turns.length === 1 ? 'thought' : 'thoughts'
  const artifactLabel = artifactCount === 1 ? 'artifact' : 'artifacts'
  const summary = `${turns.length} ${thoughtLabel}${artifactCount > 0 ? ` · ${artifactCount} ${artifactLabel}` : ''}`

  useEffect(() => {
    if (latestTurn === null) {
      if (expandedTurnId !== null) setExpandedTurnId(null)
      if (codeTurnId !== null) setCodeTurnId(null)
      return
    }
    if (expandedTurnId !== null && !turns.some((turn) => turn.id === expandedTurnId)) {
      setExpandedTurnId(null)
    }
    if (codeTurnId !== null && !turns.some((turn) => turn.id === codeTurnId)) {
      setCodeTurnId(null)
    }
  }, [codeTurnId, expandedTurnId, latestTurn, turns])

  if (latestTurn === null) return null

  if (!expanded) {
    return (
      <button
        onClick={onToggle}
        aria-label="Trace"
        className="mt-4 flex w-full items-center justify-between rounded-xl border border-border
                   bg-surface-alt/60 px-4 py-3 text-left text-sm text-text-secondary transition-colors
                   hover:border-accent/30"
      >
        <div className="min-w-0">
          <span className="flex items-center gap-2">
            <ChevronRight className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text">Trace</span>
          </span>
          <p className="mt-1 truncate text-sm leading-6 text-text-secondary">{previewThought(latestTurn)}</p>
        </div>
        <span className="shrink-0 pl-4 text-[11px] uppercase tracking-[0.14em] text-text-muted">{summary}</span>
      </button>
    )
  }

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-border bg-surface-alt/50">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between border-b border-border bg-white px-4 py-3 text-left transition-colors hover:bg-surface-alt/60"
      >
        <div className="min-w-0">
          <span className="flex items-center gap-2">
            <ChevronDown className="h-4 w-4 text-text-muted" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text">Trace</span>
          </span>
          <p className="mt-1 text-sm text-text-secondary">Open any thought to inspect its details.</p>
        </div>
        <span className="text-xs uppercase tracking-[0.14em] text-text-muted">{summary}</span>
      </button>

      <div className="space-y-3 p-4">
        {status === 'reviewing' && (
          <div className="flex items-center gap-2.5 rounded-xl border border-warning/25 bg-warning/5 px-3 py-3 text-sm leading-6 text-warning">
            <ThinkingBars />
            Analysis is complete. The agent is reviewing the handoff and composing the final response.
          </div>
        )}

        {turns.map((turn, index) => {
          const isExpanded = turn.id === expandedTurnId
          const isLastTurn = index === turns.length - 1
          const isLiveTurn = isLastTurn && status === 'streaming'
          const isConcludedTurn =
            isLastTurn && !turn.error && !turn.result && (status === 'reviewing' || status === 'complete')
          const isCodeExpanded = codeTurnId === turn.id
          const turnArtifactLabel = turn.artifacts.length === 1 ? 'artifact' : 'artifacts'

          return (
            <article
              key={turn.id}
              className={`overflow-hidden rounded-lg border transition-colors ${turnBadgeClass(turn, isExpanded, isConcludedTurn)}`}
            >
              <button
                aria-label={`Trace thought ${index + 1}`}
                onClick={() => {
                  setExpandedTurnId((current) => (current === turn.id ? null : turn.id))
                  if (expandedTurnId === turn.id) setCodeTurnId(null)
                }}
                className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isLiveTurn && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                        <ThinkingBars />
                        Thinking
                      </span>
                    )}
                    {turn.error && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-error">
                        <AlertCircle className="h-3 w-3" />
                        Error
                      </span>
                    )}
                    {!turn.error && turn.result && (
                      <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-success">
                        Complete
                      </span>
                    )}
                    {!turn.error && !turn.result && isConcludedTurn && (
                      <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-success">
                        Concluded
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-6 text-text">{previewThought(turn)}</p>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-text-muted">
                    <span>{turnSummary(turn, isConcludedTurn)}</span>
                    {turn.artifacts.length > 0 && (
                      <span>{turn.artifacts.length} {turnArtifactLabel}</span>
                    )}
                  </div>
                </div>

                {isExpanded ? (
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                ) : (
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                )}
              </button>

              {isExpanded && (
                <div className="border-t border-border bg-white px-4 py-4">
                  <div>
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Thought</div>
                    <p className="rounded-lg bg-surface-alt px-3 py-3 text-sm leading-6 text-text">{turn.thought}</p>
                  </div>

                  {turn.code && (
                    <div className="mt-4">
                      <button
                        onClick={() => setCodeTurnId((current) => (current === turn.id ? null : turn.id))}
                        className="flex w-full items-center justify-between rounded-lg border border-border bg-surface-alt px-3 py-3 text-left transition-colors hover:border-accent/30"
                        aria-label={isCodeExpanded ? 'Hide code' : 'Show code'}
                      >
                        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                          <Code2 className="h-3.5 w-3.5" />
                          Code
                        </span>
                        {isCodeExpanded ? (
                          <ChevronDown className="h-4 w-4 text-text-muted" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-text-muted" />
                        )}
                      </button>

                      {isCodeExpanded && (
                        <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-border bg-[#0f172a] px-3 py-3 text-sm leading-6 text-[#e2e8f0]">
                          {turn.code}
                        </pre>
                      )}
                    </div>
                  )}

                  {turn.artifacts.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                        Intermediate artifacts
                      </div>
                      <ArtifactGrid artifacts={turn.artifacts} showHeader={false} />
                    </div>
                  )}

                  {turn.result && (
                    <div className="mt-4">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Result</div>
                      <p className="rounded-lg bg-surface-alt px-3 py-3 text-sm leading-6 text-text-secondary">{turn.result}</p>
                    </div>
                  )}

                  {turn.error && (
                    <div className="mt-4">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-error">Error</div>
                      <p className="rounded-lg bg-error/5 px-3 py-3 text-sm leading-6 text-error">{turn.error}</p>
                    </div>
                  )}

                  {!turn.error && !turn.result && isConcludedTurn && (
                    <div className="mt-4">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Result</div>
                      <p className="rounded-lg bg-surface-alt px-3 py-3 text-sm leading-6 text-text-secondary">
                        This step concluded the analysis. See the answer above for the final response.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
