import { useState } from 'react'
import { Send, Square } from 'lucide-react'
import { useStore } from '../store'

export default function ChatDock() {
  const [text, setText] = useState('')
  const streaming = useStore((s) => s.streaming)
  const ask = useStore((s) => s.ask)
  const stopStreaming = useStore((s) => s.stopStreaming)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || streaming) return
    setText('')
    ask(trimmed)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="sticky bottom-0 border-t border-border bg-white/90 backdrop-blur-xl"
    >
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-6 py-4">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask about transactions, fraud patterns, or risk factors..."
          disabled={streaming}
          className="flex-1 rounded-xl border border-border bg-surface-alt px-4 py-3
                     text-text placeholder:text-text-muted
                     focus:border-accent focus:bg-white focus:outline-none disabled:opacity-50"
        />
        {streaming ? (
          <button
            type="button"
            onClick={stopStreaming}
            className="rounded-xl bg-danger px-4 py-3 text-white transition-colors hover:bg-danger-hover"
          >
            <Square className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!text.trim()}
            className="rounded-xl bg-accent px-4 py-3 text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  )
}
