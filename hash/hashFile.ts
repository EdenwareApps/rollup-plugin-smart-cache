import * as fs from 'node:fs/promises'
import * as crypto from 'node:crypto'

/**
 * Hash file content with normalized line endings (CRLF -> LF)
 * Returns SHA256 hash as hex string
 */
export async function hashFile(filePath: string): Promise<string> {
  const content = await fs.readFile(filePath)

  // Normalize line endings to LF
  const normalizedContent = content.toString().replace(/\r\n/g, '\n')

  // Create hash
  return crypto.createHash('sha256').update(normalizedContent).digest('hex')
}