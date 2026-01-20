import * as fs from 'node:fs/promises';
import { atomicWriteJson } from '../utils/atomicWrite.js';
/**
 * Read cache metadata from file
 */
export async function readMetadata(metadataPath) {
    try {
        const content = await fs.readFile(metadataPath, 'utf-8');
        return JSON.parse(content);
    }
    catch (error) {
        if (error.code === 'ENOENT') {
            return null;
        }
        throw error;
    }
}
/**
 * Write cache metadata to file atomically
 */
export async function writeMetadata(metadataPath, metadata) {
    await atomicWriteJson(metadataPath, metadata);
}
/**
 * Validate cache metadata
 */
export function validateMetadata(metadata, expectedHash, includeNode, includePlatform) {
    // Check hash matches
    if (metadata.hash !== expectedHash) {
        return false;
    }
    // Check Node version if required
    if (includeNode && metadata.nodeVersion !== process.version) {
        return false;
    }
    // Check platform if required
    if (includePlatform && metadata.platform !== process.platform) {
        return false;
    }
    return true;
}