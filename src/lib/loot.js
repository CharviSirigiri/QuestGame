export const BASE_LOOT_DROP_CHANCE = 0.25
export const LOOT_LUCK_BONUS = 0.1

export const LOOT_CATALOG = [
  {
    item_id: 'email_slayer',
    title: 'Email Slayer',
    description: 'A sharp cosmetic badge for conquering inbox chaos.',
    theme_key: 'email_slayer',
  },
  {
    item_id: 'inbox_zero',
    title: 'Inbox Zero',
    description: 'A clean inbox theme reward for clearing the noise.',
    theme_key: 'inbox_zero',
  },
  {
    item_id: 'focus_forge',
    title: 'Focus Forge',
    description: 'An ember-toned theme unlock for disciplined sessions.',
    theme_key: 'focus_forge',
  },
  {
    item_id: 'calm_current',
    title: 'Calm Current',
    description: 'A cool blue theme unlock for steady momentum.',
    theme_key: 'calm_current',
  },
  {
    item_id: 'golden_hour',
    title: 'Golden Hour',
    description: 'A warm gold theme unlock for high-output streaks.',
    theme_key: 'golden_hour',
  },
]

export function getLootItem(itemId) {
  return LOOT_CATALOG.find((item) => item.item_id === itemId) ?? null
}

export function getLootDropChance({ hasLootLuck = false } = {}) {
  return BASE_LOOT_DROP_CHANCE + (hasLootLuck ? LOOT_LUCK_BONUS : 0)
}

export function rollLootDrop({ hasLootLuck = false, rng = Math.random } = {}) {
  const chance = getLootDropChance({ hasLootLuck })
  if (rng() >= chance) return null

  const item = LOOT_CATALOG[Math.floor(rng() * LOOT_CATALOG.length)] ?? LOOT_CATALOG[0]
  return {
    ...item,
    dropChance: chance,
    droppedAt: new Date().toISOString(),
  }
}
