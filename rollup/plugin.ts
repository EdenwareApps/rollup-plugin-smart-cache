import type { Plugin, OutputOptions, PluginContext } from 'rollup'
import * as path from 'node:path'
import * as fs from 'node:fs/promises'
import * as crypto from 'node:crypto'
import { computeHash, ComputeHashOptions } from '../hash/computeHash.js'
import { FileStore } from '../cache/fileStore.js'
import { CacheMetadata } from '../cache/metadata.js'
import { checkUnsafeConditions } from './unsafeChecks.js'
import { logger } from '../utils/log.js'

export interface SmartCacheOptions {
  cacheDir?: string
  inputs: string[]
  ignore?: (string | RegExp)[]
  env?: string[]
  platform?: boolean
  node?: boolean
  debug?: boolean
  legacyCacheDir?: string
  lockTimeout?: number
}

export function smartCache(options: SmartCacheOptions): Plugin {
  const {
    cacheDir = '.rollup-smart-cache',
    inputs,
    ignore = [],
    env = [],
    platform = false,
    node = false,
    debug = false,
    lockTimeout = 300000,
  } = options

  // Validate required options
  if (!inputs || inputs.length === 0) {
    throw new Error('smartCache: "inputs" option is required')
  }

  // Set debug mode
  logger.setDebug(debug)

  // Initialize cache store
  const cacheStore = new FileStore({
    cacheDir,
    lockTimeout,
    includeNode: node,
    includePlatform: platform,
  })

  let computedHash: string | null = null
  let cacheHit: boolean = false
  let outputs: Array<OutputOptions> = []
  let plugins: Plugin[] = []
  let outputDir: string | null = null
  let shouldSkipBuild: boolean = false

  return {
    name: 'smart-cache',

    async buildStart(this: PluginContext, opts) {
      // Extract plugins from options if available
      // Note: Rollup doesn't expose output options in buildStart
      // We'll get them from writeBundle hook instead
      if (opts && 'plugins' in opts) {
        plugins = (opts as any).plugins || []
      }
      logger.startTiming()
      logger.debugLog('Starting build...')

      // Check for unsafe conditions
      // Note: outputs are not available in buildStart, so we check them in writeBundle
      const unsafeCheck = await checkUnsafeConditions(
        this,
        [],
        plugins
      )

      if (unsafeCheck.isUnsafe) {
        logger.info(`Cache disabled: ${unsafeCheck.reason}`)
        return
      }

      // Compute hash of inputs
      logger.debugLog('Computing hash of inputs...')
      const hashStart = Date.now()

      const hashOptions: ComputeHashOptions = {
        inputs,
        ignore,
        env,
        platform,
        node,
        cwd: process.cwd(),
      }

      computedHash = await computeHash(hashOptions)
      logger.recordHashTime()
      logger.debugLog(`Computed hash: ${computedHash.substring(0, 16)}...`)

      // Check cache
      logger.debugLog('Checking cache...')
      const lookupStart = Date.now()
      const cacheEntry = await cacheStore.get(computedHash)
      logger.recordCacheLookupTime()

      if (cacheEntry) {
        logger.info(`Cache hit (hash: ${computedHash.substring(0, 16)}...) - skipping cache overwrite in writeBundle`)
        cacheHit = true
        shouldSkipBuild = true
        logger.recordCacheHit(true)
        // Note: We cannot skip Rollup's bundling from here. For full skip, run
        // hash + cache.get before invoking Rollup and restore from cache instead.
        return
      }

      logger.debugLog('Cache miss - proceeding with normal build')
      cacheHit = false
      shouldSkipBuild = false
    },

    async writeBundle(this: PluginContext, outputOptions) {
      // Determine output directory from outputOptions
      if (!outputDir) {
        if (outputOptions.dir) {
          outputDir = outputOptions.dir
        } else if (outputOptions.file) {
          outputDir = path.dirname(outputOptions.file)
        }
      }

      // Only save cache if we had a cache miss and build completed
      if (cacheHit || !computedHash || !outputDir) {
        return
      }

      logger.debugLog('Saving build output to cache...')
      const writeStart = Date.now()

      try {
        // Collect output files from output directory recursively
        const outputFiles = new Map<string, Buffer>()
        
        async function collectFiles(dir: string, baseDir: string): Promise<void> {
          const entries = await fs.readdir(dir, { withFileTypes: true })
          for (const entry of entries) {
            const fullPath = path.join(dir, entry.name)
            if (entry.isDirectory()) {
              await collectFiles(fullPath, baseDir)
            } else if (entry.isFile()) {
              const relativePath = path.relative(baseDir, fullPath)
              const content = await fs.readFile(fullPath)
              outputFiles.set(relativePath, content)
            }
          }
        }
        
        await collectFiles(outputDir, outputDir)

        // Create metadata
        const metadata: CacheMetadata = {
          hash: computedHash,
          timestamp: Date.now(),
          nodeVersion: node ? process.version : undefined,
          platform: platform ? process.platform : undefined,
          outputs: [],
        }

        // Hash each output file and add to metadata
        for (const [fileName, content] of outputFiles) {
          const fileHash = crypto.createHash('sha256').update(content).digest('hex')
          metadata.outputs.push({
            fileName,
            fileHash,
            fileSize: content.length,
          })
        }

        // Save to cache
        await cacheStore.set(computedHash, outputFiles, metadata)

        logger.recordCacheWriteTime()
        logger.debugLog(`Cache saved: ${outputFiles.size} files`)
      } catch (error) {
        logger.warn(`Failed to save cache: ${error}`)
      }

      logger.finishTiming()
      logger.logMetrics()
    },
  }
}