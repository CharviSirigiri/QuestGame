export const PERK_CATALOG = {
  second_wind: {
    id: 'second_wind',
    name: 'Second Wind',
    description: 'One free full-HP retreat-to-resume per week.',
    costXp: 200,
    effect: {
      type: 'free_retreat',
      cooldownHours: 168,
    },
  },
  longer_steps: {
    id: 'longer_steps',
    name: 'Longer Steps',
    description: 'AI decomposition returns up to 8 steps instead of 6.',
    costXp: 120,
    effect: {
      type: 'step_cap',
      maxSteps: 8,
    },
  },
  loot_luck: {
    id: 'loot_luck',
    name: 'Loot Luck',
    description: '+10% loot drop chance.',
    costXp: 160,
    effect: {
      type: 'loot_drop_bonus',
      bonusChance: 0.1,
    },
  },
  deep_focus: {
    id: 'deep_focus',
    name: 'Deep Focus',
    description: '+15% XP on sessions 45 minutes or longer.',
    costXp: 180,
    effect: {
      type: 'long_session_xp_bonus',
      minimumMinutes: 45,
      bonusMultiplier: 0.15,
    },
  },
  extra_slot: {
    id: 'extra_slot',
    name: 'Extra Slot',
    description: '2 quests can be active at once.',
    costXp: 220,
    effect: {
      type: 'active_quest_limit',
      maxActiveQuests: 2,
    },
  },
}

export const PERK_IDS = Object.keys(PERK_CATALOG)

export function getPerkDefinition(perkId) {
  return PERK_CATALOG[perkId] ?? null
}

export function listPerkDefinitions() {
  return Object.values(PERK_CATALOG)
}
