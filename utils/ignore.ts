/**
 * Check if a file path matches any ignore patterns
 */
export function matchesIgnore(
  relativePath: string,
  ignore: (string | RegExp)[]
): boolean {
  for (const pattern of ignore) {
    if (typeof pattern === 'string') {
      // Simple string match with glob support
      if (pattern.includes('*')) {
        const regex = new RegExp(
          pattern
            .replace(/\*/g, '.*')  // * -> .*
            .replace(/\?/g, '.')   // ? -> .
            .replace(/\//g, '\\/') // / -> \/
        )
        if (regex.test(relativePath)) {
          return true
        }
      } else {
        // Exact string match
        if (relativePath === pattern || relativePath.startsWith(pattern + '/')) {
          return true
        }
      }
    } else {
      // RegExp match
      if (pattern.test(relativePath)) {
        return true
      }
    }
  }

  return false
}