import * as lockfile from 'proper-lockfile';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
const DEFAULT_TIMEOUT = 300000; // 5 minutes
const DEFAULT_RETRIES = 10;
/**
 * Acquire lock for cache entry
 * Prevents parallel builds from corrupting cache
 */
export async function acquireLock(lockPath, options = {}) {
    const { timeout = DEFAULT_TIMEOUT, retries = DEFAULT_RETRIES } = options;
    // proper-lockfile locks a file/directory, and creates lockfile at lockfilePath
    // We want to lock the cache directory, so we use the directory as lockPath
    // and create the lockfile inside that directory
    const lockDir = path.dirname(lockPath);
    const lockFileName = path.basename(lockPath);
    
    // Create a dummy file at lockPath if it doesn't exist (proper-lockfile needs it)
    try {
        await fs.access(lockPath);
    } catch {
        // File doesn't exist, create it
        await fs.writeFile(lockPath, '', 'utf8');
    }
    
    await lockfile.lock(lockPath, {
        lockfilePath: path.join(lockDir, `${lockFileName}.lock`),
        realpath: false, // Avoid realpath resolution
        retries: {
            retries,
            minTimeout: 100,
            maxTimeout: 1000,
        },
        update: 5000, // Update lock every 5 seconds
    });
    return lockPath;
}
/**
 * Release lock
 */
export async function releaseLock(lockPath) {
    await lockfile.unlock(lockPath, {
        lockfilePath: `${lockPath}.lock`,
    });
}
/**
 * Check if lock is currently held
 */
export async function isLocked(lockPath) {
    const lockDir = path.dirname(lockPath);
    const lockFileName = path.basename(lockPath);
    return lockfile.check(lockPath, {
        lockfilePath: path.join(lockDir, `${lockFileName}.lock`),
    });
}