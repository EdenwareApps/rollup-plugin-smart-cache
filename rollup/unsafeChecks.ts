import type { Plugin } from 'rollup'
import { logger } from '../utils/log.js'

export interface UnsafeCheckResult {
  isUnsafe: boolean
  reason?: string
}

/**
 * Check if watch mode is enabled
 */
export function checkWatchMode(context: { meta?: { watchMode?: boolean } }): UnsafeCheckResult {
  if (context.meta?.watchMode) {
    return {
      isUnsafe: true,
      reason: 'Watch mode is enabled',
    }
  }
  return { isUnsafe: false }
}

/**
 * Check if multiple output formats are used
 * Multiple formats can produce different outputs for same inputs
 */
export function checkMultipleFormats(outputs: Array<{ format?: string }>): UnsafeCheckResult {
  const formats = new Set(outputs.map(o => o.format).filter(Boolean))
  if (formats.size > 1) {
    return {
      isUnsafe: true,
      reason: `Multiple output formats detected: ${Array.from(formats).join(', ')}`,
    }
  }
  return { isUnsafe: false }
}

/**
 * Check for non-deterministic plugins (blacklist)
 */
export function checkNonDeterministicPlugins(plugins: Plugin[]): UnsafeCheckResult {
  const blacklist = [
    'rollup-plugin-replace', // Can have timestamps or random values
    '@rollup/plugin-replace',
  ]

  for (const plugin of plugins) {
    const name = plugin.name || ''
    if (blacklist.some(blacklisted => name.includes(blacklisted))) {
      // Check if plugin has timestamp or random replacements
      // This is a heuristic - in practice, we'd need to inspect plugin options
      return {
        isUnsafe: true,
        reason: `Potentially non-deterministic plugin detected: ${name}`,
      }
    }
  }

  return { isUnsafe: false }
}

/**
 * Run all unsafe checks
 */
export async function checkUnsafeConditions(
  context: { meta?: { watchMode?: boolean } },
  outputs: Array<{ format?: string }>,
  plugins: Plugin[]
): Promise<UnsafeCheckResult> {
  // Check watch mode
  const watchCheck = checkWatchMode(context)
  if (watchCheck.isUnsafe) {
    logger.warn(`Plugin disabled: ${watchCheck.reason}`)
    return watchCheck
  }

  // Check multiple formats
  const formatsCheck = checkMultipleFormats(outputs)
  if (formatsCheck.isUnsafe) {
    logger.warn(`Plugin disabled: ${formatsCheck.reason}`)
    return formatsCheck
  }

  // Check non-deterministic plugins
  const pluginsCheck = checkNonDeterministicPlugins(plugins)
  if (pluginsCheck.isUnsafe) {
    logger.warn(`Plugin disabled: ${pluginsCheck.reason}`)
    return pluginsCheck
  }

  // Note: checkCapacitorBuild removed - Capacitor projects are valid cache users

  return { isUnsafe: false }
}