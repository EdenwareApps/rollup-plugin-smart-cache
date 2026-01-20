import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { atomicWriteJson } from '../utils/atomicWrite.js'

export interface CacheMetadata {
  hash: string
  timestamp: number
  nodeVersion?: string
  platform?: string
  outputs: CacheOutput[]
}

export interface CacheOutput {
  fileName: string
  fileHash: string
  fileSize: number
}

/**
 * Read cache metadata from file
 */
export async function readMetadata(
  metadataPath: string
): Promise<CacheMetadata | null> {
  try {
    const content = await fs.readFile(metadataPath, 'utf-8')
    return JSON.parse(content) as CacheMetadata
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null
    }
    throw error
  }
}

/**
 * Write cache metadata to file atomically
 */
export async function writeMetadata(
  metadataPath: string,
  metadata: CacheMetadata
): Promise<void> {
  await atomicWriteJson(metadataPath, metadata)
}

/**
 * Validate cache metadata
 */
export function validateMetadata(
  metadata: CacheMetadata,
  expectedHash: string,
  includeNode?: boolean,
  includePlatform?: boolean
): boolean {
  // Check hash matches
  if (metadata.hash !== expectedHash) {
    return false
  }

  // Check Node version if required
  if (includeNode && metadata.nodeVersion !== process.version) {
    return false
  }

  // Check platform if required
  if (includePlatform && metadata.platform !== process.platform) {
    return false
  }

  return true
}