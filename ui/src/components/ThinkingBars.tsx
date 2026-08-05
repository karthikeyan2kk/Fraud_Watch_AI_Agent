interface ThinkingBarsProps {
  className?: string
}

const BAR_DELAYS = [0, 0.12, 0.24, 0.36]

export default function ThinkingBars({ className = '' }: ThinkingBarsProps) {
  return (
    <span className={`inline-flex items-end gap-[3px] h-3 ${className}`} aria-hidden>
      {BAR_DELAYS.map((delay, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-current"
          style={{
            height: '100%',
            animation: 'pulse-bar 0.9s ease-in-out infinite',
            animationDelay: `${delay}s`,
          }}
        />
      ))}
    </span>
  )
}
