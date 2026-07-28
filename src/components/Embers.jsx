// A handful of small glowing embers drifting upward — cheap, code-only
// atmosphere in place of painted particle art. Purely decorative.
export default function Embers({ count = 14 }) {
  const embers = Array.from({ length: count }, (_, i) => {
    const left = (i * 137.5) % 100 // golden-angle spread, looks organic not gridded
    const delay = (i * 0.7) % 8
    const duration = 6 + (i % 5)
    const drift = (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6)
    const size = i % 3 === 0 ? 3 : 2
    return { left, delay, duration, drift, size, id: i }
  })

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {embers.map((e) => (
        <span
          key={e.id}
          className="absolute bottom-0 rounded-full"
          style={{
            left: `${e.left}%`,
            width: e.size,
            height: e.size,
            background: 'var(--color-gold)',
            boxShadow: '0 0 6px 2px var(--color-boss)',
            animation: `ember-rise ${e.duration}s ease-in ${e.delay}s infinite`,
            '--drift': `${e.drift}px`,
          }}
        />
      ))}
    </div>
  )
}
