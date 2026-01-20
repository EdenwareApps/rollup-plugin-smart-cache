import type { PluginContext } from 'rollup'
import { logger } from '../utils/log.js'

/**
 * Write cached bundle files to output using Rollup's emitFile API
 */
export async function writeCachedBundles(
  context: PluginContext,
  outputs: Map<string, Buffer>
): Promise<void> {
  logger.debugLog(`Writing ${outputs.size} cached files to output`)

  for (const [fileName, content] of outputs) {
    const referenceId = context.emitFile({
      type: 'asset',
      fileName,
      source: content,
    })

    logger.debugLog(`  Emitted: ${fileName} (referenceId: ${referenceId})`)
  }
}