export interface LogOptions {
  debug?: boolean
}

export interface PerformanceMetrics {
  hashTime?: number
  cacheLookupTime?: number
  cacheWriteTime?: number
  totalTime?: number
  cacheHit?: boolean
  timeSaved?: number
}

class Logger {
  private debug: boolean = false
  private metrics: PerformanceMetrics = {}
  private startTime: number = 0

  setDebug(enabled: boolean): void {
    this.debug = enabled
  }

  debugLog(message: string, ...args: unknown[]): void {
    if (this.debug) {
      console.log(`[smart-cache] ${message}`, ...args)
    }
  }

  info(message: string, ...args: unknown[]): void {
    console.log(`[smart-cache] ${message}`, ...args)
  }

  warn(message: string, ...args: unknown[]): void {
    console.warn(`[smart-cache] ${message}`, ...args)
  }

  error(message: string, ...args: unknown[]): void {
    console.error(`[smart-cache] ${message}`, ...args)
  }

  startTiming(): void {
    this.startTime = Date.now()
    this.metrics = {}
  }

  recordHashTime(): void {
    if (this.startTime) {
      this.metrics.hashTime = Date.now() - this.startTime
    }
  }

  recordCacheLookupTime(): void {
    if (this.startTime) {
      this.metrics.cacheLookupTime = Date.now() - this.startTime
    }
  }

  recordCacheWriteTime(): void {
    if (this.startTime) {
      this.metrics.cacheWriteTime = Date.now() - this.startTime
    }
  }

  recordCacheHit(hit: boolean, estimatedBuildTime?: number): void {
    this.metrics.cacheHit = hit
    if (hit && estimatedBuildTime) {
      this.metrics.timeSaved = estimatedBuildTime - (this.metrics.totalTime || 0)
    }
  }

  finishTiming(): void {
    if (this.startTime) {
      this.metrics.totalTime = Date.now() - this.startTime
    }
  }

  getMetrics(): PerformanceMetrics {
    return { ...this.metrics }
  }

  logMetrics(): void {
    if (!this.debug) {
      return
    }

    const { hashTime, cacheLookupTime, cacheWriteTime, totalTime, cacheHit, timeSaved } = this.metrics

    this.debugLog('Performance metrics:')
    if (hashTime !== undefined) {
      this.debugLog(`  Hash computation: ${hashTime}ms`)
    }
    if (cacheLookupTime !== undefined) {
      this.debugLog(`  Cache lookup: ${cacheLookupTime}ms`)
    }
    if (cacheWriteTime !== undefined) {
      this.debugLog(`  Cache write: ${cacheWriteTime}ms`)
    }
    if (totalTime !== undefined) {
      this.debugLog(`  Total time: ${totalTime}ms`)
    }
    if (cacheHit) {
      this.debugLog(`  Cache hit: true`)
      if (timeSaved !== undefined) {
        this.debugLog(`  Time saved: ~${timeSaved}ms (estimated)`)
      }
    } else {
      this.debugLog(`  Cache hit: false`)
    }
  }
}

export const logger = new Logger()