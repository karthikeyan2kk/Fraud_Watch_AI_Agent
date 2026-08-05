import { create } from 'zustand'
import type {
  TableMeta,
  FraudOverview,
  AnalysisBlock,
  ArtifactData,
  AgentEvent,
  TraceTurn,
  AnswerBlockData,
} from './types'
import * as api from './api'

interface StoreState {
  // Session
  sessionId: string | null
  tables: TableMeta[]
  overview: FraudOverview | null

  // Analysis
  analyses: AnalysisBlock[]
  currentAnalysisId: string | null
  streaming: boolean

  // UI
  dataPanelOpen: boolean
  overlay: { artifactId: string } | null
  suggestions: string[]

  // Actions
  init: () => Promise<void>
  uploadFiles: (files: File[]) => Promise<void>
  ask: (message: string) => Promise<void>
  stopStreaming: () => void
  toggleCollapse: (analysisId: string) => void
  toggleDataPanel: () => void
  setOverlay: (artifactId: string | null) => void
}

const HOME_DATASET_ID = 'fraud'

// Internal: stored outside Zustand to avoid serialization issues
let _closeStream: (() => void) | null = null

function buildTurnId(): string {
  return crypto.randomUUID()
}

function buildEmptyTurn(thought: string): TraceTurn {
  return {
    id: buildTurnId(),
    thought,
    code: null,
    artifacts: [],
    result: null,
    error: null,
  }
}

function updateCurrentTurn(
  block: AnalysisBlock,
  update: (turn: TraceTurn) => TraceTurn,
): AnalysisBlock {
  if (block.turns.length === 0) {
    throw new Error('Cannot update a trace turn before a thinking event starts one.')
  }

  const turns = [...block.turns]
  const currentTurn = turns[turns.length - 1]
  turns[turns.length - 1] = update(currentTurn!)

  return {
    ...block,
    turns,
  }
}

function startTurn(block: AnalysisBlock, thought: string): AnalysisBlock {
  return {
    ...block,
    turns: [...block.turns, buildEmptyTurn(thought)],
  }
}

function appendArtifact(block: AnalysisBlock, artifact: ArtifactData): AnalysisBlock {
  const updatedBlock = updateCurrentTurn(block, (turn) => ({
    ...turn,
    artifacts: [...turn.artifacts, artifact],
  }))

  return {
    ...updatedBlock,
    artifacts: [...updatedBlock.artifacts, artifact],
  }
}

function appendCode(block: AnalysisBlock, code: string): AnalysisBlock {
  return updateCurrentTurn(block, (turn) => ({ ...turn, code }))
}

function appendResult(block: AnalysisBlock, result: string): AnalysisBlock {
  return updateCurrentTurn(block, (turn) => ({ ...turn, result }))
}

function appendError(block: AnalysisBlock, error: string): AnalysisBlock {
  return updateCurrentTurn(block, (turn) => ({ ...turn, error }))
}

function completeAnalysis(block: AnalysisBlock, answerBlocks: AnswerBlockData[]): AnalysisBlock {
  return {
    ...block,
    answerBlocks,
    status: 'complete',
  }
}

function markAnalysisAsReviewing(block: AnalysisBlock): AnalysisBlock {
  return {
    ...block,
    status: 'reviewing',
  }
}

export const useStore = create<StoreState>((set, get) => ({
  // Initial state
  sessionId: null,
  tables: [],
  overview: null,
  analyses: [],
  currentAnalysisId: null,
  streaming: false,
  dataPanelOpen: false,
  overlay: null,
  suggestions: [],

  // Actions
  init: async () => {
    if (get().sessionId) return

    const { session_id } = await api.createSession()
    await api.loadDataset(session_id, HOME_DATASET_ID)
    const [{ tables }, overview, { suggestions }] = await Promise.all([
      api.getTables(session_id),
      api.getFraudOverview(session_id),
      api.getSuggestions(session_id),
    ])
    set({ sessionId: session_id, tables, overview, suggestions })
  },

  uploadFiles: async (files) => {
    const { sessionId } = get()
    if (!sessionId) return

    await api.uploadFiles(sessionId, files)
    const [{ tables }, { suggestions }] = await Promise.all([
      api.getTables(sessionId),
      api.getSuggestions(sessionId),
    ])
    set({ tables, suggestions })
  },

  ask: async (message) => {
    const { sessionId, analyses } = get()
    if (!sessionId) return

    const id = crypto.randomUUID()
    const block: AnalysisBlock = {
      id,
      query: message,
      turns: [],
      artifacts: [],
      answerBlocks: null,
      status: 'streaming',
      collapsed: false,
    }

    set({
      analyses: [block, ...analyses],
      currentAnalysisId: id,
      streaming: true,
      suggestions: [],
    })

    const onEvent = (event: AgentEvent) => {
      const { analyses } = get()
      const idx = analyses.findIndex((a) => a.id === id)
      if (idx === -1) return

      const current = analyses[idx]!
      let updated: AnalysisBlock

      switch (event.kind) {
        case 'thinking':
          updated = startTurn(current, String(event.data.text ?? ''))
          break
        case 'code':
          updated = appendCode(current, String(event.data.text ?? ''))
          break
        case 'artifact':
          updated = appendArtifact(current, event.data as unknown as ArtifactData)
          break
        case 'reviewing':
          updated = markAnalysisAsReviewing(current)
          break
        case 'result':
          updated = appendResult(current, String(event.data.text ?? ''))
          break
        case 'error':
          updated = appendError(current, String(event.data.text ?? ''))
          break
        case 'answer':
          updated = completeAnalysis(
            current,
            (event.data.blocks as AnswerBlockData[] | undefined) ?? [],
          )
          break
      }

      const newAnalyses = [...analyses]
      newAnalyses[idx] = updated
      set({ analyses: newAnalyses })

      if (event.kind === 'answer') {
        set({ streaming: false })
        _closeStream = null
        api.getSuggestions(sessionId).then(({ suggestions }) => {
          set({ suggestions })
        }).catch((err) => console.error('Failed to fetch suggestions:', err))
        api.getFraudOverview(sessionId).then((overview) => {
          set({ overview })
        }).catch((err) => console.error('Failed to refresh overview:', err))
      }
    }

    const handle = api.streamMessage(sessionId, message, onEvent)
    _closeStream = handle.close
  },

  stopStreaming: () => {
    if (_closeStream) {
      _closeStream()
      _closeStream = null
    }
    const { analyses, currentAnalysisId } = get()
    set({
      streaming: false,
      analyses: analyses.map((a) =>
        a.id === currentAnalysisId ? { ...a, status: 'error' as const } : a,
      ),
    })
  },

  toggleCollapse: (analysisId) => {
    const { analyses } = get()
    set({
      analyses: analyses.map((a) =>
        a.id === analysisId ? { ...a, collapsed: !a.collapsed } : a,
      ),
    })
  },

  toggleDataPanel: () => {
    set((state) => ({ dataPanelOpen: !state.dataPanelOpen }))
  },

  setOverlay: (artifactId) => {
    set({ overlay: artifactId ? { artifactId } : null })
  },
}))
