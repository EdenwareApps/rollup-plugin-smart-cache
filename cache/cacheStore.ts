import { CacheMetadata, CacheOutput } from './metadata.js'

export interface CacheEntry {
  hash: string
  outputs: Map<string, Buffer>
  metadata: CacheMetadata
}

export interface CacheStore {
  get(hash: string): Promise<CacheEntry | null>
  set(hash: string, outputs: Map<string, Buffer>, metadata: CacheMetadata): Promise<void>
  has(hash: string): Promise<boolean>
  delete(hash: string): Promise<void>
  validate(hash: string, metadata: CacheMetadata): Promise<boolean>
}