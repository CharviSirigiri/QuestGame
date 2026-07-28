export const BOSS_TYPES = {
  sludge_beast: {
    name: 'Sludge Beast',
    description: 'A bog of admin, inbox sludge, and low-grade tasks that keep re-forming.',
    category: 'tedious/admin',
    keywords: ['admin', 'paperwork', 'invoice', 'invoices', 'email', 'inbox', 'forms', 'tax', 'taxes', 'compliance', 'spreadsheet', 'spreadsheets', 'receipt', 'receipts', 'archive', 'cleanup', 'reply', 'respond', 'filing'],
  },
  mirror_wraith: {
    name: 'Mirror Wraith',
    description: 'The shadow of avoidance and dread that grows whenever you look away from it.',
    category: 'feared/avoided',
    keywords: ['avoid', 'avoided', 'avoiding', 'afraid', 'fear', 'fearful', 'nervous', 'anxious', 'dread', 'scary', 'confront', 'confrontation', 'awkward', 'uncomfortable', 'feedback', 'call', 'phone', 'dentist'],
  },
  time_serpent: {
    name: 'Time Serpent',
    description: 'A deadline-hunting coil that strikes harder the longer the task is left alone.',
    category: 'deadline-driven',
    keywords: ['deadline', 'due', 'urgent', 'asap', 'today', 'tomorrow', 'overdue', 'submit', 'shipping', 'ship', 'launch', 'meeting', 'end of day', 'eod', 'before', 'by '],
  },
  ink_golem: {
    name: 'Ink Golem',
    description: 'A heavy creative block made of blank pages, half-finished drafts, and stuck ideas.',
    category: 'creative-block',
    keywords: ['write', 'writing', 'draft', 'design', 'create', 'creative', 'blank page', 'brainstorm', 'outline', 'essay', 'article', 'report', 'proposal', 'document', 'blog', 'content', 'edit', 'revise', 'polish'],
  },
  wanderer: {
    name: 'Wanderer',
    description: 'A restless neutral foe for tasks that do not clearly fit a harsher pattern.',
    category: 'other',
    keywords: [],
  },
}

const BOSS_TYPE_PRIORITY = ['time_serpent', 'mirror_wraith', 'sludge_beast', 'ink_golem', 'wanderer']

function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function scoreBossType(text, bossType) {
  if (!text || bossType === 'wanderer') return 0

  let score = 0
  for (const keyword of bossType.keywords) {
    if (!keyword) continue
    if (keyword.includes(' ')) {
      if (text.includes(keyword)) score += 3
      continue
    }
    const regex = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')
    const matches = text.match(regex)
    if (matches) score += matches.length
  }

  return score
}

export function inferBossTypeFromQuest(title, notes) {
  const text = normalizeText([title, notes].filter(Boolean).join(' '))
  if (!text) return 'wanderer'

  let bestType = 'wanderer'
  let bestScore = 0

  for (const bossType of BOSS_TYPE_PRIORITY) {
    const score = scoreBossType(text, BOSS_TYPES[bossType])
    if (score > bestScore) {
      bestType = bossType
      bestScore = score
    }
  }

  return bestType
}

export function getBossTypeMeta(bossType) {
  return BOSS_TYPES[bossType] ?? BOSS_TYPES.wanderer
}
