import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

import type { AnalysisBlock as AnalysisBlockType } from '../types'
import { useStore } from '../store'
import TraceSection from './TraceSection'
import AnswerBlocks from './AnswerBlocks'
import StatusStepper from './StatusStepper'

interface QuestionCardProps {
  block: AnalysisBlockType
}

function isReferencedArtifact(
  artifact: AnalysisBlockType['artifacts'][number] | null,
): artifact is AnalysisBlockType['artifacts'][number] {
  return artifact !== null
}

function buildAnswerPreview(block: AnalysisBlockType): string | null {
  if (!block.answerBlocks) return null
  const markdownParts = block.answerBlocks
    .filter((answerBlock) => answerBlock.type === 'markdown')
    .map((answerBlock) => answerBlock.content.trim())
    .filter((content) => content.length > 0)
  if (markdownParts.length === 0) return null
  return markdownParts.join('\n\n')
}

export default function QuestionCard({ block }: QuestionCardProps) {
  const toggleCollapse = useStore((state) => state.toggleCollapse)
  const [traceExpanded, setTraceExpanded] = useState(false)

  const turnCount = block.turns.length
  const artifactCount = block.artifacts.length
  const isExpanded = !block.collapsed
  const isTraceExpanded =
    block.status === 'streaming' || block.status === 'reviewing' ? true : traceExpanded
  const answerPreview = buildAnswerPreview(block)
  const referencedArtifacts = useMemo(
    () =>
      (block.answerBlocks ?? [])
        .filter((answerBlock) => answerBlock.type === 'artifact')
        .map(
          (answerBlock) =>
            block.artifacts.find((artifact) => artifact.id === answerBlock.artifact_id) ?? null,
        )
        .filter(isReferencedArtifact),
    [block.answerBlocks, block.artifacts],
  )

  return (
    <article className="rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-base font-medium text-text">{block.query}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <StatusStepper status={block.status} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">
              {turnCount} {turnCount === 1 ? 'thought' : 'thoughts'}
            </span>
            {artifactCount > 0 && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                {artifactCount} artifacts
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => toggleCollapse(block.id)}
          className="shrink-0 rounded-lg border border-border bg-surface-alt p-2 text-text-secondary transition-colors hover:border-accent/30"
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
        >
          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
      </div>

      {!isExpanded && (
        <div className="mt-3 space-y-2">
          {answerPreview && (
            <p className="text-sm leading-6 text-text-secondary line-clamp-2">{answerPreview}</p>
          )}
          {referencedArtifacts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {referencedArtifacts.map((artifact) => (
                <span key={artifact.id} className="rounded-full bg-surface-alt px-3 py-1 text-xs text-text-muted">
                  {artifact.title}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {isExpanded && (
        <div className="mt-4">
          {block.answerBlocks && (
            <div className="rounded-xl bg-surface-alt/40 p-4">
              <AnswerBlocks blocks={block.answerBlocks} artifacts={block.artifacts} />
            </div>
          )}

          <TraceSection
            turns={block.turns}
            expanded={isTraceExpanded}
            onToggle={() => setTraceExpanded((current) => !current)}
            status={block.status}
          />
        </div>
      )}
    </article>
  )
}
