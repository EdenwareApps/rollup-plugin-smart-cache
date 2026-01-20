import * as fs from 'node:fs/promises'
import * as path from 'node:path'

export interface LegacyCacheOptions {
  legacyCacheDir?: string
  newCacheDir?: string
}

/**
 * Detect if legacy cache exists
 */
export async function detectLegacyCache(
  options: LegacyCacheOptions = {}
): Promise<boolean> {
  const { legacyCacheDir = '.cache' } = options

  try {
    await fs.access(legacyCacheDir)
    return true
  } catch {
    return false
  }
}

/**
 * Migrate legacy cache to new format
 */
export async function migrateLegacyCache(
  options: LegacyCacheOptions = {}
): Promise<void> {
  const { legacyCacheDir = '.cache', newCacheDir = '.rollup-smart-cache' } = options

  // Check if legacy cache exists
  if (!(await detectLegacyCache({ legacyCacheDir }))) {
    return
  }

  console.log('Migrating legacy cache...')

  try {
    // For now, just clean up legacy cache
    // Future: implement migration logic
    await fs.rm(legacyCacheDir, { recursive: true, force: true })
    console.log('Legacy cache cleaned up')
  } catch (error) {
    console.warn('Failed to clean up legacy cache:', error)
  }
}