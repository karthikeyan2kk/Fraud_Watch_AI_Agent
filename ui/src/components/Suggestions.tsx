import { motion } from 'framer-motion'
import { useStore } from '../store'

export default function Suggestions() {
  const suggestions = useStore((s) => s.suggestions)
  const streaming = useStore((s) => s.streaming)
  const ask = useStore((s) => s.ask)
  const analyses = useStore((s) => s.analyses)

  if (suggestions.length === 0 || streaming) return null

  const heading = analyses.length > 0 ? 'Follow-up questions' : 'Try asking'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.1, duration: 0.25 }}
      className="w-full text-left"
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">{heading}</p>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion, i) => (
          <motion.button
            key={suggestion}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            onClick={() => ask(suggestion)}
            className="rounded-full border border-border bg-white px-3.5 py-2 text-sm text-text-secondary shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-accent/40 hover:text-accent"
          >
            {suggestion}
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}
