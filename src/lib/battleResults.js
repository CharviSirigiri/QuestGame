export function createBattleMetrics() {
  return {
    totalHitsLanded: 0,
    critCount: 0,
    currentFocusStreakSeconds: 0,
    longestFocusStreakSeconds: 0,
  }
}

export function recordBattleHit(metrics, { crit = false } = {}) {
  metrics.totalHitsLanded += 1
  if (crit) metrics.critCount += 1
  return metrics
}

export function advanceBattleFocusStreak(metrics, seconds = 1) {
  metrics.currentFocusStreakSeconds += seconds
  if (metrics.currentFocusStreakSeconds > metrics.longestFocusStreakSeconds) {
    metrics.longestFocusStreakSeconds = metrics.currentFocusStreakSeconds
  }
  return metrics
}

export function commitBattleFocusStreak(metrics) {
  if (metrics.currentFocusStreakSeconds > metrics.longestFocusStreakSeconds) {
    metrics.longestFocusStreakSeconds = metrics.currentFocusStreakSeconds
  }
  metrics.currentFocusStreakSeconds = 0
  return metrics
}

export function buildBattleResult({
  quest,
  completed,
  currentHp,
  elapsedSeconds,
  totalSeconds,
  xpEarned = 0,
  lootDrop = null,
  metrics = createBattleMetrics(),
}) {
  const remainingHp = Math.max(0, Math.round(currentHp ?? 0))
  const maxHp = quest?.boss_max_hp ?? 0
  const damageDealt = Math.max(0, Math.round((quest?.boss_current_hp ?? maxHp) - remainingHp))

  return {
    quest: quest
      ? {
          id: quest.id,
          title: quest.title,
          difficulty: quest.difficulty,
          bossType: quest.boss_type,
          durationMinutes: quest.duration_minutes,
        }
      : null,
    completed,
    session: {
      elapsedSeconds,
      plannedSeconds: totalSeconds,
      damageDealt,
      totalHitsLanded: metrics.totalHitsLanded,
      critCount: metrics.critCount,
      longestFocusStreakSeconds: metrics.longestFocusStreakSeconds,
      currentFocusStreakSeconds: metrics.currentFocusStreakSeconds,
      remainingHp,
      maxHp,
    },
    awards: {
      xpEarned,
      lootDrop,
    },
    xpEarned,
    lootDrop,
  }
}
