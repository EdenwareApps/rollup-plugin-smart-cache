import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import * as crypto from 'node:crypto'
import { CacheStore, CacheEntry } from './cacheStore.js'
import { CacheMetadata, readMetadata, writeMetadata, validateMetadata } from './metadata.js'
import { atomicWrite } from '../utils/atomicWrite.js'
import { acquireLock, releaseLock } from './lock.js'

export interface FileStoreOptions {
  cacheDir: string
  lockTimeout?: number
  includeNode?: boolean
  includePlatform?: boolean
}

/**
 * File-based cache store implementation
 * Uses directory structure: cacheDir/ab/cd/abcdef.../outputs
 */
export class FileStore implements CacheStore {
  private cacheDir: string
  private lockTimeout: number
  private includeNode: boolean
  private includePlatform: boolean

  constructor(options: FileStoreOptions) {
    this.cacheDir = options.cacheDir
    this.lockTimeout = options.lockTimeout ?? 300000
    this.includeNode = options.includeNode ?? false
    this.includePlatform = options.includePlatform ?? false
  }

  /**
   * Get cache directory path for a hash
   * Uses prefix structure: ab/cd/abcdef...
   */
  private getCachePath(hash: string): string {
    const prefix1 = hash.substring(0, 2)
    const prefix2 = hash.substring(2, 4)
    const rest = hash.substring(4)
    return path.join(this.cacheDir, prefix1, prefix2, rest)
  }

  /**
   * Get metadata file path
   */
  private getMetadataPath(hash: string): string {
    return path.join(this.getCachePath(hash), 'metadata.json')
  }

  /**
   * Get lock file path
   */
  private getLockPath(hash: string): string {
    return path.join(this.getCachePath(hash), '.lock')
  }

  /**
   * Get output file path
   */
  private getOutputPath(hash: string, fileName: string): string {
    return path.join(this.getCachePath(hash), 'outputs', fileName)
  }

  /**
   * Hash file content for validation
   */
  private async hashFileContent(content: Buffer): Promise<string> {
    return crypto.createHash('sha256').update(content).digest('hex')
  }

  /**
   * Check if cache entry exists
   */
  async has(hash: string): Promise<boolean> {
    const metadataPath = this.getMetadataPath(hash)
    try {
      await fs.access(metadataPath)
      return true
    } catch {
      return false
    }
  }

  /**
   * Get cache entry
   */
  async get(hash: string): Promise<CacheEntry | null> {
    const metadataPath = this.getMetadataPath(hash)
    const metadata = await readMetadata(metadataPath)

    if (!metadata) {
      return null
    }

    // Validate metadata
    if (!validateMetadata(metadata, hash, this.includeNode, this.includePlatform)) {
      return null
    }

    // Load outputs recursively
    const outputs = new Map<string, Buffer>()
    const outputsDir = path.join(this.getCachePath(hash), 'outputs')
    const self = this

    async function collectFiles(dir: string, baseDir: string): Promise<void> {
      const entries = await fs.readdir(dir, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          await collectFiles(fullPath, baseDir)
        } else if (entry.isFile()) {
          const relativePath = path.relative(baseDir, fullPath)
          const content = await fs.readFile(fullPath)
          
          // Verify file hash matches metadata
          const fileHash = await self.hashFileContent(content)
          const normalizedPath = relativePath.replace(/\\/g, '/')
          const outputMeta = metadata.outputs.find(o => o.fileName === normalizedPath)

          if (!outputMeta || outputMeta.fileHash !== fileHash) {
            // Cache corrupted
            return null
          }

          outputs.set(normalizedPath, content)
        }
      }
    }

    try {
      await collectFiles(outputsDir, outputsDir)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error
      }
      return null
    }

    return {
      hash,
      outputs,
      metadata,
    }
  }

  /**
   * Set cache entry
   */
  async set(
    hash: string,
    outputs: Map<string, Buffer>,
    metadata: CacheMetadata
  ): Promise<void> {
    const cachePath = this.getCachePath(hash)
    const lockPath = this.getLockPath(hash)

    // Create cache directory before acquireLock (lockfile needs parent to exist)
    await fs.mkdir(cachePath, { recursive: true })

    // Acquire lock
    await acquireLock(lockPath, { timeout: this.lockTimeout })

    try {

      // Write outputs
      const outputsDir = path.join(cachePath, 'outputs')
      await fs.mkdir(outputsDir, { recursive: true })

      const outputMetadata: CacheMetadata['outputs'] = []
      for (const [fileName, content] of outputs) {
        const filePath = path.join(outputsDir, fileName)
        await atomicWrite(filePath, content)

        const fileHash = await this.hashFileContent(content)
        outputMetadata.push({
          fileName,
          fileHash,
          fileSize: content.length,
        })
      }

      // Update metadata with output info
      metadata.outputs = outputMetadata

      // Write metadata atomically
      await writeMetadata(this.getMetadataPath(hash), metadata)
    } finally {
      // Release lock
      await releaseLock(lockPath)
    }
  }

  /**
   * Delete cache entry
   */
  async delete(hash: string): Promise<void> {
    const cachePath = this.getCachePath(hash)
    try {
      await fs.rm(cachePath, { recursive: true, force: true })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error
      }
    }
  }

  /**
   * Validate cache entry
   */
  async validate(hash: string, expectedMetadata: CacheMetadata): Promise<boolean> {
    const entry = await this.get(hash)
    if (!entry) {
      return false
    }

    return validateMetadata(
      entry.metadata,
      hash,
      this.includeNode,
      this.includePlatform
    )
  }
}