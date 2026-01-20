import * as crypto from 'node:crypto';
import * as fs from 'node:fs/promises';
/**
 * Hash file content with normalized line endings (CRLF -> LF)
 * Returns SHA256 hash as hex string
 */
export async function hashFile(filePath) {
    const content = await fs.readFile(filePath);
    // Normalize line endings to LF
    const normalizedContent = content.toString().replace(/\r\n/g, '\n');
    // Create hash
    return crypto.createHash('sha256').update(normalizedContent).digest('hex');
}