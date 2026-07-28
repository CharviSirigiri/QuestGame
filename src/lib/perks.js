import { PERK_CATALOG, getPerkDefinition } from './perkCatalog.js'

export { PERK_CATALOG, getPerkDefinition } from './perkCatalog.js'

export function hasPerk(perkRows, perkId) {
  return Array.isArray(perkRows) && perkRows.some((row) => row.perk_id === perkId)
}

export async function getActivePerks(client, userId) {
  if (!client || !userId) return []

  const { data, error } = await client
    .rpc('get_active_perks', { p_user_id: userId })

  if (error) throw error
  return data ?? []
}

export async function unlockPerk(client, perkId) {
  if (!client) throw new Error('Supabase client is required')
  if (!getPerkDefinition(perkId)) {
    throw new Error(`Unknown perk: ${perkId}`)
  }

  const { data, error } = await client.rpc('unlock_perk', { p_perk_id: perkId })
  if (error) throw error
  return Array.isArray(data) ? data[0] ?? null : data ?? null
}

export function getUnlockedPerkIds(perkRows) {
  return Array.isArray(perkRows) ? perkRows.map((row) => row.perk_id) : []
}

