import { smartCache, SmartCacheOptions } from '../rollup/plugin.js'

export interface PresetOptions extends Partial<SmartCacheOptions> {
  // Allow overriding specific options
}

/**
 * MegaCubo preset - pre-configured for MegaCubo project structure
 */
export function megacubo(options: PresetOptions = {}): ReturnType<typeof smartCache> {
  return smartCache({
    cacheDir: '.rollup-smart-cache',
    inputs: [
      'www/nodejs/**/*.mjs',
      'www/nodejs/modules/**/*.js',
      'www/nodejs/renderer/src/**/*.{js,svelte}',
      'package.json',
      'rollup.config.*.mjs',
      'babel.*.json',
      'tsconfig.json',
      'capacitor.config.json',
      'android/app/build.gradle',
    ],
    ignore: [
      'node_modules/**',
      'www/nodejs/dist/**',
      'www/nodejs/renderer/dist/**',
      'android/app/src/main/assets/public/**',
      '**/*.map',
      '.git/**',
      'temp/**',
      'releases/**',
    ],
    env: ['NODE_ENV'],
    platform: true, // Important for Android vs Desktop builds
    node: true,
    lockTimeout: 300000, // 5 minutes for large builds
    ...options,
  })
}

/**
 * Basic preset - simple single-bundle setup
 */
export function basic(options: PresetOptions = {}): ReturnType<typeof smartCache> {
  return smartCache({
    cacheDir: '.rollup-smart-cache',
    inputs: ['src/**/*', 'package.json'],
    ignore: ['node_modules/**', 'dist/**', '**/*.map'],
    env: ['NODE_ENV'],
    platform: false,
    node: false,
    ...options,
  })
}

/**
 * Multi-bundle preset - for projects with multiple Rollup configs
 */
export function multiBundle(options: PresetOptions = {}): ReturnType<typeof smartCache> {
  return smartCache({
    cacheDir: '.rollup-smart-cache',
    inputs: ['src/**/*', 'package.json', 'rollup.config.*'],
    ignore: ['node_modules/**', 'dist/**', '**/*.map'],
    env: ['NODE_ENV'],
    platform: false,
    node: false,
    ...options,
  })
}