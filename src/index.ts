/**
 * Fertigation Mix v2 - Public API
 * 
 * A comprehensive toolkit for hydroponic nutrient management including
 * EC target calculations, stability predictions, automated dosing schedules,
 * system-specific profiles, and growth regulator calculations.
 */

export * from './types.js';
export * from './feature-1.js';
export * from './feature-2.js';
export * from './feature-3.js';

/**
 * Package metadata for runtime introspection and version checking.
 * 
 * @example
 * ```typescript
 * import { packageMetadata } from 'fertigation-mix-v2';
 * 
 * console.log(`Using ${packageMetadata.name} v${packageMetadata.version}`);
 * console.log(`Available features: ${packageMetadata.features.join(', ')}`);
 * ```
 */
export const packageMetadata = {
  /** Package name as published to npm */
  name: 'fertigation-mix-v2',
  /** Semantic version following semver */
  version: '2.0.0',
  /** Major feature modules available in this release */
  features: [
    'EC Target Range Calculator',
    'Nutrient Solution Stability Predictor',
    'Automated Nutrient Dosing Schedule Generator',
    'Hydroponic System Type-Specific Nutrient Profiles',
    'Growth Regulator Concentration Calculator for Specific Plant Stages'
  ]
} as const satisfies {
  readonly name: string;
  readonly version: string;
  readonly features: readonly string[];
};