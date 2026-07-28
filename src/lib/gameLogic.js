// Small, readable game-balance module kept separate from UI so the
// numbers are easy to tune without touching components.

export const DIFFICULTY = {
  easy: { label: 'Easy', hpPerMin: 8, xpPerMin: 6, color: 'var(--color-player)' },
  normal: { label: 'Normal', hpPerMin: 10, xpPerMin: 9, color: 'var(--color-gold)' },
  hard: { label: 'Hard', hpPerMin: 13, xpPerMin: 13, color: 'var(--color-boss)' },
  epic: { label: 'Epic', hpPerMin: 16, xpPerMin: 18, color: '#C084FC' },
}

export const BOSS_PHASE_THRESHOLDS = {
  phase2: 0.66,
  phase3: 0.33,
}

export const CRIT_CHANCE = 0.12
export const CRIT_MULTIPLIER = 2

export function bossMaxHp(durationMinutes, difficulty = 'normal') {
  const cfg = DIFFICULTY[difficulty] ?? DIFFICULTY.normal
  return Math.max(10, Math.round(durationMinutes * cfg.hpPerMin))
}

export function xpForCompletion(durationMinutes, difficulty = 'normal') {
  const cfg = DIFFICULTY[difficulty] ?? DIFFICULTY.normal
  return Math.max(5, Math.round(durationMinutes * cfg.xpPerMin))
}

export function getBossPhase(currentHp, maxHp) {
  if (maxHp <= 0) return 3
  const pct = Math.max(0, currentHp) / maxHp
  if (pct <= BOSS_PHASE_THRESHOLDS.phase3) return 3
  if (pct <= BOSS_PHASE_THRESHOLDS.phase2) return 2
  return 1
}

export function getBossPhaseTransition(previousHp, nextHp, maxHp) {
  const from = getBossPhase(previousHp, maxHp)
  const to = getBossPhase(nextHp, maxHp)

  if (from === to) return null

  return {
    from,
    to,
    hpRemaining: nextHp,
    hpMax: maxHp,
  }
}

export function resolveBattleHit({
  currentHp,
  maxHp,
  baseDamage,
  critChance = CRIT_CHANCE,
  critMultiplier = CRIT_MULTIPLIER,
  rng = Math.random,
}) {
  const crit = rng() < critChance
  const damage = Math.max(0, Math.round(baseDamage * (crit ? critMultiplier : 1)))
  const nextHp = Math.max(0, currentHp - damage)

  return {
    damage,
    crit,
    nextHp,
    phase: getBossPhase(nextHp, maxHp),
    phaseChanged: getBossPhase(currentHp, maxHp) !== getBossPhase(nextHp, maxHp),
    phaseTransition: getBossPhaseTransition(currentHp, nextHp, maxHp),
  }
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
