import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the api module before importing store
vi.mock('../api', () => ({
  listDatasets: vi.fn(),
  createSession: vi.fn(),
  loadDataset: vi.fn(),
  uploadFiles: vi.fn(),
  getTables: vi.fn(),
  getFraudOverview: vi.fn(),
  getSuggestions: vi.fn(),
  streamMessage: vi.fn(),
}))

import * as api from '../api'
import { useStore } from '../store'

const mockedApi = vi.mocked(api)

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
  vi.clearAllMocks()
})

describe('init', () => {
  it('creates a session, loads the fraud dataset, and fetches tables/overview/suggestions', async () => {
    mockedApi.createSession.mockResolvedValueOnce({ session_id: 'sess_1' })
    mockedApi.loadDataset.mockResolvedValueOnce({
      tables: [{ name: 'transactions', rows: 5000, columns: 16 }],
    })
    mockedApi.getTables.mockResolvedValueOnce({
      tables: [{ name: 'transactions', rows: 5000, columns: [{ name: 'amt', dtype: 'float64' }] }],
    })
    mockedApi.getFraudOverview.mockResolvedValueOnce({
      available: true,
      total_transactions: 5000,
      fraud_count: 22,
      fraud_rate: 0.0044,
      avg_amount: 68.5,
      avg_fraud_amount: 350.2,
    })
    mockedApi.getSuggestions.mockResolvedValueOnce({ suggestions: ['What is the fraud rate?'] })

    await useStore.getState().init()

    const state = useStore.getState()
    expect(state.sessionId).toBe('sess_1')
    expect(mockedApi.loadDataset).toHaveBeenCalledWith('sess_1', 'fraud')
    expect(state.tables).toHaveLength(1)
    expect(state.overview?.available).toBe(true)
    expect(state.overview?.fraud_count).toBe(22)
    expect(state.suggestions).toEqual(['What is the fraud rate?'])
  })

  it('does nothing if a session already exists', async () => {
    useStore.setState({ sessionId: 'existing' })

    await useStore.getState().init()

    expect(mockedApi.createSession).not.toHaveBeenCalled()
  })
})

describe('uploadFiles', () => {
  it('uploads to the existing session and refreshes tables and suggestions', async () => {
    useStore.setState({ sessionId: 'sess_1', tables: [{ name: 'transactions', rows: 5000, columns: [] }] })

    mockedApi.uploadFiles.mockResolvedValueOnce({
      tables: [{ name: 'extra_data', rows: 10, columns: 3 }],
    })
    mockedApi.getTables.mockResolvedValueOnce({
      tables: [
        { name: 'transactions', rows: 5000, columns: [] },
        { name: 'extra_data', rows: 10, columns: [{ name: 'id', dtype: 'int64' }] },
      ],
    })
    mockedApi.getSuggestions.mockResolvedValueOnce({ suggestions: ['Compare the two tables'] })

    const file = new File(['a,b\n1,2'], 'extra_data.csv', { type: 'text/csv' })
    await useStore.getState().uploadFiles([file])

    expect(mockedApi.uploadFiles).toHaveBeenCalledWith('sess_1', [file])
    const state = useStore.getState()
    expect(state.tables).toHaveLength(2)
    expect(state.suggestions).toEqual(['Compare the two tables'])
  })

  it('does nothing if no session', async () => {
    await useStore.getState().uploadFiles([new File(['a'], 'test.csv')])

    expect(mockedApi.uploadFiles).not.toHaveBeenCalled()
  })
})

describe('ask', () => {
  it('creates an analysis block and starts streaming', async () => {
    useStore.setState({ sessionId: 'sess_1' })

    mockedApi.streamMessage.mockReturnValueOnce({ close: vi.fn() })

    await useStore.getState().ask('What is the overall fraud rate?')

    const state = useStore.getState()
    expect(state.analyses).toHaveLength(1)
    expect(state.analyses[0]!.query).toBe('What is the overall fraud rate?')
    expect(state.analyses[0]!.status).toBe('streaming')
    expect(state.streaming).toBe(true)
  })

  it('adds new questions to the front so the latest is always on top', async () => {
    useStore.setState({
      sessionId: 'sess_1',
      analyses: [{
        id: 'old',
        query: 'Previous question',
        turns: [],
        artifacts: [],
        answerBlocks: [{ type: 'markdown', content: 'Answer' }],
        status: 'complete',
        collapsed: false,
      }],
    })

    mockedApi.streamMessage.mockReturnValueOnce({ close: vi.fn() })

    await useStore.getState().ask('New question')

    const state = useStore.getState()
    expect(state.analyses).toHaveLength(2)
    expect(state.analyses[0]!.query).toBe('New question')
    expect(state.analyses[1]!.query).toBe('Previous question')
  })

  it('does nothing if no session', async () => {
    await useStore.getState().ask('test')

    expect(useStore.getState().analyses).toHaveLength(0)
    expect(mockedApi.streamMessage).not.toHaveBeenCalled()
  })
})

describe('stopStreaming', () => {
  it('aborts the stream and marks the block as error', async () => {
    const closeFn = vi.fn()
    useStore.setState({ sessionId: 'sess_1' })

    mockedApi.streamMessage.mockReturnValueOnce({ close: closeFn })
    await useStore.getState().ask('test2')

    useStore.getState().stopStreaming()

    expect(useStore.getState().streaming).toBe(false)
    expect(useStore.getState().analyses[0]!.status).toBe('error')
  })
})

describe('UI actions', () => {
  it('toggleCollapse flips collapsed state', () => {
    useStore.setState({
      analyses: [{
        id: 'blk_1',
        query: 'test',
        turns: [],
        artifacts: [],
        answerBlocks: [{ type: 'markdown', content: 'done' }],
        status: 'complete',
        collapsed: false,
      }],
    })

    useStore.getState().toggleCollapse('blk_1')
    expect(useStore.getState().analyses[0]!.collapsed).toBe(true)

    useStore.getState().toggleCollapse('blk_1')
    expect(useStore.getState().analyses[0]!.collapsed).toBe(false)
  })

  it('toggleDataPanel flips dataPanelOpen', () => {
    expect(useStore.getState().dataPanelOpen).toBe(false)

    useStore.getState().toggleDataPanel()
    expect(useStore.getState().dataPanelOpen).toBe(true)

    useStore.getState().toggleDataPanel()
    expect(useStore.getState().dataPanelOpen).toBe(false)
  })

  it('setOverlay sets and clears overlay', () => {
    useStore.getState().setOverlay('art_1')
    expect(useStore.getState().overlay).toEqual({ artifactId: 'art_1' })

    useStore.getState().setOverlay(null)
    expect(useStore.getState().overlay).toBeNull()
  })
})

describe('artifact handling', () => {
  it('marks the current analysis as reviewing while the final response is being synthesized', async () => {
    useStore.setState({ sessionId: 'sess_1' })

    mockedApi.streamMessage.mockImplementation((_sessionId, _message, onEvent) => {
      onEvent({ kind: 'thinking', data: { text: 'Summarize fraud by category.' } })
      onEvent({ kind: 'code', data: { text: 'grouped = group_by(...)' } })
      onEvent({ kind: 'reviewing', data: { text: 'Finalizing response from the analysis handoff.' } })

      return { close: vi.fn() }
    })

    await useStore.getState().ask('Which category has the most fraud?')

    const analysis = useStore.getState().analyses[0]!
    expect(analysis.status).toBe('reviewing')
    expect(useStore.getState().streaming).toBe(true)
  })

  it('keeps artifact payloads on trace steps and stores structured final answer blocks', async () => {
    useStore.setState({ sessionId: 'sess_1' })

    mockedApi.getSuggestions.mockResolvedValueOnce({ suggestions: ['Follow-up'] })
    mockedApi.getFraudOverview.mockResolvedValueOnce({ available: true, fraud_count: 22 })
    mockedApi.streamMessage.mockImplementation((_sessionId, _message, onEvent) => {
      onEvent({ kind: 'thinking', data: { text: 'Group fraud by category.' } })
      onEvent({ kind: 'code', data: { text: 'grouped = group_by(...)' } })
      onEvent({
        kind: 'artifact',
        data: {
          id: 'art_1',
          kind: 'table',
          title: 'Fraud by category',
          data: {
            columns: ['category', 'fraud_count'],
            rows: [['misc_net', 5]],
            shape: [1, 2],
          },
        },
      })
      onEvent({ kind: 'result', data: { text: 'Displayed table' } })
      onEvent({
        kind: 'answer',
        data: {
          blocks: [
            { type: 'markdown', content: 'misc_net leads fraud.' },
            { type: 'artifact', artifact_id: 'art_1' },
          ],
        },
      })

      return { close: vi.fn() }
    })

    await useStore.getState().ask('Which category leads fraud?')

    const analysis = useStore.getState().analyses[0]!
    expect(analysis.turns[0]!.artifacts[0]!.id).toBe('art_1')
    expect(analysis.turns[0]!.result).toBe('Displayed table')
    expect(analysis.answerBlocks).toEqual([
      { type: 'markdown', content: 'misc_net leads fraud.' },
      { type: 'artifact', artifact_id: 'art_1' },
    ])
  })

  it('groups one reasoning loop into one turn with thought, code, artifacts, and error', async () => {
    useStore.setState({ sessionId: 'sess_1' })

    mockedApi.streamMessage.mockImplementation((_sessionId, _message, onEvent) => {
      onEvent({ kind: 'thinking', data: { text: 'Try a grouped fraud-rate calculation.' } })
      onEvent({ kind: 'code', data: { text: 'joined = join(...)' } })
      onEvent({
        kind: 'artifact',
        data: {
          id: 'art_1',
          kind: 'table',
          title: 'Grouped totals',
          data: {
            columns: ['category', 'count'],
            rows: [['misc_net', 10]],
            shape: [1, 2],
          },
        },
      })
      onEvent({ kind: 'error', data: { text: 'TypeError: unhashable type: list' } })

      return { close: vi.fn() }
    })

    await useStore.getState().ask('How does fraud vary by category?')

    const analysis = useStore.getState().analyses[0]!
    expect(analysis.turns).toHaveLength(1)
    expect(analysis.turns[0]).toMatchObject({
      thought: 'Try a grouped fraud-rate calculation.',
      code: 'joined = join(...)',
      result: null,
      error: 'TypeError: unhashable type: list',
    })
    expect(analysis.turns[0]!.artifacts).toHaveLength(1)
    expect(analysis.answerBlocks).toBeNull()
  })
})
