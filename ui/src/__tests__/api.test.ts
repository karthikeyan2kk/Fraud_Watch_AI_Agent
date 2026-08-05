import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  listDatasets,
  createSession,
  loadDataset,
  uploadFiles,
  getTables,
  getFraudOverview,
  getSuggestions,
  streamMessage,
} from '../api'
import type { AgentEvent } from '../types'

const mockFetch = vi.fn()
globalThis.fetch = mockFetch

beforeEach(() => {
  mockFetch.mockReset()
})

function jsonResponse(data: unknown) {
  return { ok: true, json: () => Promise.resolve(data) }
}

describe('listDatasets', () => {
  it('fetches GET /api/datasets', async () => {
    const datasets = [{ id: 'fraud', name: 'Credit Card Fraud' }]
    mockFetch.mockResolvedValueOnce(jsonResponse(datasets))
    const result = await listDatasets()
    expect(mockFetch).toHaveBeenCalledWith('/api/datasets')
    expect(result).toEqual(datasets)
  })
})

describe('createSession', () => {
  it('posts to /api/sessions and returns session_id', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ session_id: 'abc' }))
    const result = await createSession()
    expect(mockFetch).toHaveBeenCalledWith('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
    expect(result).toEqual({ session_id: 'abc' })
  })
})

describe('loadDataset', () => {
  it('posts to load-sample endpoint', async () => {
    const tables = [{ name: 'transactions', rows: 5000, columns: 16 }]
    mockFetch.mockResolvedValueOnce(jsonResponse({ tables }))
    const result = await loadDataset('s1', 'fraud')
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/sessions/s1/datasets/fraud',
      { method: 'POST' },
    )
    expect(result).toEqual({ tables })
  })
})

describe('uploadFiles', () => {
  it('posts multipart form data', async () => {
    const tables = [{ name: 'sales', rows: 50, columns: 3 }]
    mockFetch.mockResolvedValueOnce(jsonResponse({ tables }))
    const file = new File(['a,b\n1,2'], 'test.csv', { type: 'text/csv' })
    const result = await uploadFiles('s1', [file])
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/sessions/s1/files',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(result).toEqual({ tables })
  })
})

describe('getTables', () => {
  it('fetches table metadata', async () => {
    const tables = [{ name: 'transactions', rows: 5000, columns: [{ name: 'amt', dtype: 'float64' }] }]
    mockFetch.mockResolvedValueOnce(jsonResponse({ tables }))
    const result = await getTables('s1')
    expect(mockFetch).toHaveBeenCalledWith('/api/sessions/s1/tables')
    expect(result).toEqual({ tables })
  })
})

describe('getFraudOverview', () => {
  it('fetches fraud KPI overview', async () => {
    const overview = { available: true, total_transactions: 5000, fraud_count: 22 }
    mockFetch.mockResolvedValueOnce(jsonResponse(overview))
    const result = await getFraudOverview('s1')
    expect(mockFetch).toHaveBeenCalledWith('/api/sessions/s1/fraud-overview')
    expect(result).toEqual(overview)
  })
})

describe('getSuggestions', () => {
  it('posts and returns suggestions', async () => {
    const suggestions = ['What is the fraud rate?', 'Top merchants by fraud']
    mockFetch.mockResolvedValueOnce(jsonResponse({ suggestions }))
    const result = await getSuggestions('s1')
    expect(mockFetch).toHaveBeenCalledWith('/api/sessions/s1/suggestions', {
      method: 'POST',
    })
    expect(result).toEqual({ suggestions })
  })
})

function makeSSEStream(chunks: string[]) {
  let i = 0
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < chunks.length) {
        controller.enqueue(encoder.encode(chunks[i]!))
        i++
      } else {
        controller.close()
      }
    },
  })
}

describe('streamMessage', () => {
  it('parses SSE events and calls onEvent', async () => {
    const events: AgentEvent[] = []
    const body = makeSSEStream([
      'event: thinking\ndata: {"text":"planning"}\n\n',
      'event: code\ndata: {"text":"x = 1"}\n\n',
      'event: answer\ndata: {"blocks":[{"type":"markdown","content":"done"}]}\n\n',
    ])
    mockFetch.mockResolvedValueOnce({ ok: true, body })
    streamMessage('s1', 'test query', (e) => events.push(e))
    await new Promise((r) => setTimeout(r, 50))
    expect(events).toHaveLength(3)
    expect(events[0]).toEqual({ kind: 'thinking', data: { text: 'planning' } })
    expect(events[1]).toEqual({ kind: 'code', data: { text: 'x = 1' } })
    expect(events[2]).toEqual({
      kind: 'answer',
      data: { blocks: [{ type: 'markdown', content: 'done' }] },
    })
  })

  it('handles chunked SSE lines split across reads', async () => {
    const events: AgentEvent[] = []
    const body = makeSSEStream([
      'event: think',
      'ing\ndata: {"text":"hi"}\n\n',
    ])
    mockFetch.mockResolvedValueOnce({ ok: true, body })
    streamMessage('s1', 'q', (e) => events.push(e))
    await new Promise((r) => setTimeout(r, 50))
    expect(events).toHaveLength(1)
    expect(events[0]).toEqual({ kind: 'thinking', data: { text: 'hi' } })
  })

  it('returns a close function that aborts the request', async () => {
    const body = makeSSEStream([])
    mockFetch.mockResolvedValueOnce({ ok: true, body })
    const handle = streamMessage('s1', 'q', () => {})
    expect(typeof handle.close).toBe('function')
  })
})
