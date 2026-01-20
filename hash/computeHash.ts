import * as crypto from 'node:crypto'
import { collectInputs, CollectedFile } from './collectInputs.js'
import { hashFile } from './hashFile.js'

export interface ComputeHashOptions {
  inputs: string[]
  ignore?: (string | RegExp)[]
  env?: string[]
  platform?: boolean
  node?: boolean
  cwd?: string
}

/**
 * Compute deterministic hash of all inputs
 * Hash includes:
 * - File contents (normalized for CRLF/LF)
 * - File paths (normalized for cross-platform)
 * - File sizes
 * - Optional: Node version, platform, environment variables
 */
export async function computeHash(
  options: ComputeHashOptions
): Promise<string> {
  const {
    inputs,
    ignore = [],
    env = [],
    platform = false,
    node = false,
    cwd = process.cwd(),
  } = options

  // Collect all input files
  const files = await collectInputs({ inputs, ignore, cwd })

  // Create hash
  const hash = crypto.createHash('sha256')

  // Hash each file
  for (const file of files) {
    const fileHash = await hashFile(file.path)
    hash.update(file.relativePath)
    hash.update(fileHash)
  }

  // Add optional metadata to hash
  if (node) {
    hash.update(process.version)
  }

  if (platform) {
    hash.update(process.platform)
  }

  // Add environment variables to hash
  for (const envVar of env) {
    const value = process.env[envVar] || ''
    hash.update(`${envVar}=${value}`)
  }

  return hash.digest('hex')
}