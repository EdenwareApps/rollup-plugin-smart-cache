import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import * as crypto from 'node:crypto'

/**
 * Atomically write file by writing to temp file first, then renaming
 */
export async function atomicWrite(
  filePath: string,
  content: Buffer
): Promise<void> {
  // Ensure parent directory exists
  const dir = path.dirname(filePath)
  await fs.mkdir(dir, { recursive: true })
  
  const tempPath = `${filePath}.${crypto.randomBytes(8).toString('hex')}.tmp`

  try {
    // Write to temp file
    await fs.writeFile(tempPath, content)

    // Atomic rename
    await fs.rename(tempPath, filePath)
  } catch (error) {
    // Clean up temp file on error
    try {
      await fs.unlink(tempPath)
    } catch {
      // Ignore cleanup errors
    }
    throw error
  }
}

/**
 * Atomically write JSON file
 */
export async function atomicWriteJson(
  filePath: string,
  data: any
): Promise<void> {
  const content = JSON.stringify(data, null, 2)
  await atomicWrite(filePath, Buffer.from(content, 'utf-8'))
}