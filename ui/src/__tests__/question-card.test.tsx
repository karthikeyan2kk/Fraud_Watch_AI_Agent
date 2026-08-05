import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import QuestionCard from '../components/QuestionCard'
import { useStore } from '../store'
import type { AnalysisBlock as AnalysisBlockType } from '../types'

const completedBlock: AnalysisBlockType = {
  id: 'analysis-1',
  query: 'Which category has the most fraud cases?',
  turns: [
    {
      id: 'turn-1',
      thought: 'Group fraud counts by merchant category.',
      code: 'grouped = group_by("transactions", "category", "is_fraud", "sum")',
      artifacts: [
        {
          id: 'artifact-1',
          kind: 'table',
          title: 'Fraud by category',
          data: {
            columns: ['category', 'is_fraud'],
            rows: [['misc_net', 5], ['grocery_pos', 3]],
            shape: [2, 2],
          },
        },
      ],
      result: 'Done',
      error: null,
    },
  ],
  artifacts: [
    {
      id: 'artifact-1',
      kind: 'table',
      title: 'Fraud by category',
      data: {
        columns: ['category', 'is_fraud'],
        rows: [['misc_net', 5], ['grocery_pos', 3]],
        shape: [2, 2],
      },
    },
  ],
  answerBlocks: [
    { type: 'markdown', content: 'misc_net leads in fraud cases.' },
    { type: 'artifact', artifact_id: 'artifact-1' },
  ],
  status: 'complete',
  collapsed: false,
}

const concludedBlock: AnalysisBlockType = {
  id: 'analysis-concluded',
  query: 'What is the overall fraud rate?',
  turns: [
    {
      id: 'turn-concluded',
      thought: 'I have enough information to answer the question.',
      code: 'conclude_analysis("The fraud rate is 0.44%.", [])',
      artifacts: [],
      result: null,
      error: null,
    },
  ],
  artifacts: [],
  answerBlocks: [{ type: 'markdown', content: 'The fraud rate is 0.44%.' }],
  status: 'complete',
  collapsed: false,
}

const emptyStreamingBlock: AnalysisBlockType = {
  id: 'analysis-streaming',
  query: 'Which merchant leads fraud?',
  turns: [],
  artifacts: [],
  answerBlocks: null,
  status: 'streaming',
  collapsed: false,
}

describe('QuestionCard', () => {
  beforeEach(() => {
    useStore.setState({
      sessionId: null,
      tables: [],
      overview: null,
      analyses: [],
      currentAnalysisId: null,
      streaming: false,
      dataPanelOpen: false,
      overlay: null,
      suggestions: [],
    })
  })

  it('keeps the trace collapsed behind a summary bar after a run completes', () => {
    render(<QuestionCard block={completedBlock} />)

    expect(screen.getByText('Trace')).toBeTruthy()
    expect(
      screen.queryByText('grouped = group_by("transactions", "category", "is_fraud", "sum")'),
    ).toBeNull()
  })

  it('renders inline answer blocks', () => {
    render(<QuestionCard block={completedBlock} />)

    expect(screen.getByText('misc_net leads in fraud cases.')).toBeTruthy()
    expect(screen.getAllByText('Fraud by category').length).toBeGreaterThan(0)
  })

  it('expands the trace and shows the thought on demand', () => {
    render(<QuestionCard block={completedBlock} />)

    fireEvent.click(screen.getByRole('button', { name: /trace/i }))
    fireEvent.click(screen.getByRole('button', { name: /trace thought 1/i }))

    expect(screen.getAllByText('Group fraud counts by merchant category.').length).toBeGreaterThan(0)
  })

  it('labels a completed handoff turn as concluded instead of in progress', () => {
    render(<QuestionCard block={concludedBlock} />)

    fireEvent.click(screen.getByRole('button', { name: /trace/i }))
    fireEvent.click(screen.getByRole('button', { name: /trace thought 1/i }))

    expect(screen.getByText('Concluded')).toBeTruthy()
    expect(screen.getByText('Concluded the analysis')).toBeTruthy()
    expect(screen.queryByText('In progress')).toBeNull()
  })

  it('can transition from no turns to a live turn without tripping React hook state', () => {
    const { rerender } = render(<QuestionCard block={emptyStreamingBlock} />)

    rerender(
      <QuestionCard
        block={{
          ...emptyStreamingBlock,
          turns: [
            {
              id: 'turn-live',
              thought: 'Compare fraud rate by merchant.',
              code: 'grouped = group_by("transactions", "merchant", "is_fraud", "sum")',
              artifacts: [],
              result: null,
              error: null,
            },
          ],
        }}
      />,
    )

    expect(screen.getAllByText('Compare fraud rate by merchant.').length).toBeGreaterThan(0)
    expect(screen.getByText('Trace')).toBeTruthy()
  })
})
