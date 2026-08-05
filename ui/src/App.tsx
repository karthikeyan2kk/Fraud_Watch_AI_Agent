import { useEffect, useRef } from 'react'
import { useStore } from './store'
import Sidebar from './components/Sidebar'
import Suggestions from './components/Suggestions'
import QuestionCard from './components/QuestionCard'
import EmptyState from './components/EmptyState'
import ChatDock from './components/ChatDock'
import ArtifactOverlay from './components/ArtifactOverlay'

export default function App() {
  const sessionId = useStore((s) => s.sessionId)
  const analyses = useStore((s) => s.analyses)
  const init = useStore((s) => s.init)
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current || sessionId) return
    initialized.current = true
    init().catch((err) => {
      console.error('Failed to initialize the fraud dashboard:', err)
    })
  }, [sessionId, init])

  return (
    <>
      <div className="flex min-h-screen">
        <Sidebar />

        <div className="flex min-h-screen flex-1 flex-col">
          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-8 pb-8 pt-8">
            <div className="text-left">
              <h2 className="text-xl font-semibold tracking-tight text-text">Investigate transactions</h2>
              <p className="mt-1 text-sm text-text-secondary">
                Ask about patterns, risk factors, or specific merchants and categories.
              </p>
            </div>

            <Suggestions />

            <div className="flex flex-col gap-4">
              {analyses.length === 0 ? (
                <EmptyState />
              ) : (
                analyses.map((block) => <QuestionCard key={block.id} block={block} />)
              )}
            </div>
          </main>

          <ChatDock />
        </div>
      </div>
      <ArtifactOverlay />
    </>
  )
}
