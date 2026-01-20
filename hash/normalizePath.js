import * as path from 'node:path';
/**
 * Normalize file path for cross-platform hashing
 * Converts backslashes to forward slashes on Windows
 */
export function normalizePath(filePath) {
  return filePath.split(path.sep).join('/');
}