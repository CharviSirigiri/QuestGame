export const IDLE_ENRAGE_DELAY_SECONDS = 90
export const IDLE_ENRAGE_INTERVAL_SECONDS = 10
export const IDLE_ENRAGE_HEAL_PCT = 0.01
const SNAPSHOT_VERSION = 1

export function getBattleStorageKey({ userId, questId }) {
  return `quest:battle:${userId}:${questId}`
}

export function loadBattleSnapshot(key) {
  if (typeof window === 'undefined' || !key) return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.version === SNAPSHOT_VERSION ? parsed : null
  } catch {
    return null
  }
}

export function saveBattleSnapshot(key, snapshot) {
  if (typeof window === 'undefined' || !key) return
  try {
    window.localStorage.setItem(
      key,
      JSON.stringify({
        ...snapshot,
        version: SNAPSHOT_VERSION,
        savedAt: Date.now(),
      })
    )
  } catch {
    // Ignore storage quota / privacy failures; battle still functions in-memory.
  }
}

export function clearBattleSnapshot(key) {
  if (typeof window === 'undefined' || !key) return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage failures.
  }
}

export function getIdleEnrageState({
  currentHp,
  maxHp,
  pauseStartedAt,
  pauseHpFloor,
  now = Date.now(),
}) {
  const baseHp = typeof pauseHpFloor === 'number' ? pauseHpFloor : currentHp
  if (!pauseStartedAt || typeof baseHp !== 'number' || typeof maxHp !== 'number') {
    return {
      currentHp,
      pausedSeconds: 0,
      enrageActive: false,
      enrageTicks: 0,
      healPerTick: Math.max(1, Math.round(maxHp * IDLE_ENRAGE_HEAL_PCT)) || 1,
      pauseHpFloor: baseHp ?? currentHp,
    }
  }

  const pausedSeconds = Math.max(0, Math.floor((now - pauseStartedAt) / 1000))
  const healPerTick = Math.max(1, Math.round(maxHp * IDLE_ENRAGE_HEAL_PCT))
  const enrageTicks = Math.max(0, Math.floor((pausedSeconds - IDLE_ENRAGE_DELAY_SECONDS) / IDLE_ENRAGE_INTERVAL_SECONDS))
  const regeneratedHp = Math.min(baseHp, baseHp + enrageTicks * healPerTick)

  return {
    currentHp: regeneratedHp,
    pausedSeconds,
    enrageActive: pausedSeconds > IDLE_ENRAGE_DELAY_SECONDS,
    enrageTicks,
    healPerTick,
    pauseHpFloor: baseHp,
  }
}

export function rehydrateBattleSnapshot(snapshot, maxHp, now = Date.now()) {
  if (!snapshot) return null

  const idle = getIdleEnrageState({
    currentHp: snapshot.currentHp,
    maxHp,
    pauseStartedAt: snapshot.pauseStartedAt,
    pauseHpFloor: snapshot.pauseHpFloor,
    now,
  })

  return {
    ...snapshot,
    currentHp: snapshot.running ? snapshot.currentHp : idle.currentHp,
    pauseHpFloor: idle.pauseHpFloor,
    idlePausedSeconds: idle.pausedSeconds,
    idleEnrageActive: idle.enrageActive,
    idleEnrageTicks: idle.enrageTicks,
    idleHealPerTick: idle.healPerTick,
  }
}
