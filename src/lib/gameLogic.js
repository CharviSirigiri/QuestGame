// Small, readable game-balance module — kept separate from UI so the
// numbers are easy to tune without touching components.

export const DIFFICULTY = {
  easy:   { label: 'Easy',   hpPerMin: 8,  xpPerMin: 6,  color: 'var(--color-player)' },
  normal: { label: 'Normal', hpPerMin: 10, xpPerMin: 9,  color: 'var(--color-gold)' },
  hard:   { label: 'Hard',   hpPerMin: 13, xpPerMin: 13, color: 'var(--color-boss)' },
  epic:   { label: 'Epic',   hpPerMin: 16, xpPerMin: 18, color: '#C084FC' },
}

export function bossMaxHp(durationMinutes, difficulty = 'normal') {
  const cfg = DIFFICULTY[difficulty] ?? DIFFICULTY.normal
  return Math.max(10, Math.round(durationMinutes * cfg.hpPerMin))
}

export function xpForCompletion(durationMinutes, difficulty = 'normal') {
  const cfg = DIFFICULTY[difficulty] ?? DIFFICULTY.normal
  return Math.max(5, Math.round(durationMinutes * cfg.xpPerMin))
}

// Simple escalating curve: level N needs 100 * N xp to clear.
export function levelFromXp(totalXp) {
  let level = 1
  let remaining = totalXp
  let needed = 100
  while (remaining >= needed) {
    remaining -= needed
    level += 1
    needed = 100 * level
  }
  return { level, xpIntoLevel: remaining, xpForNextLevel: needed }
}
