import fg from 'fast-glob'
import * as path from 'node:path'
import { normalizePath } from './normalizePath.js'
import { matchesIgnore } from '../utils/ignore.js'

export interface CollectInputsOptions {
  inputs: string[]
  ignore?: (string | RegExp)[]
  cwd?: string
}

export interface CollectedFile {
  path: string
  normalizedPath: string
  relativePath: string
}

/**
 * Collect files from glob patterns with ignore support
 * Returns files sorted deterministically (alphabetically, case-insensitive)
 */
export async function collectInputs(
  options: CollectInputsOptions
): Promise<CollectedFile[]> {
  const { inputs, ignore = [], cwd = process.cwd() } = options

  // Collect all files matching the glob patterns
  const allFiles = await fg(inputs, {
    cwd,
    absolute: true,
    onlyFiles: true,
    followSymbolicLinks: true,
  })

  // Filter out ignored files
  const filteredFiles = allFiles.filter((filePath) => {
    const relativePath = path.relative(cwd, filePath)
    return !matchesIgnore(relativePath, ignore)
  })

  // Normalize paths and create file objects
  const files: CollectedFile[] = filteredFiles.map((filePath) => {
    const normalizedPath = normalizePath(filePath)
    const relativePath = path.relative(cwd, filePath).split(path.sep).join('/')
    return {
      path: filePath,
      normalizedPath,
      relativePath,
    }
  })

  // Sort deterministically: case-insensitive alphabetical order
  files.sort((a, b) => {
    return a.relativePath.localeCompare(b.relativePath, undefined, {
      sensitivity: 'base',
    })
  })

  return files
}