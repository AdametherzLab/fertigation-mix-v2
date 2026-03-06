import type {
  HydroponicSystemType,
  GrowthStage,
  ElectricalConductivity,
  ECTargetRange,
  SystemNutrientAdjustment,
  Hours
} from './types.js';

/**
 * Create a branded ElectricalConductivity value with validation.
 * @internal
 */
function asElectricalConductivity(value: number): ElectricalConductivity {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`EC value must be a non-negative finite number, received ${value}`);
  }
  return value as ElectricalConductivity;
}

/**
 * Base EC ranges (mS/cm) for each system type and growth stage.
 * Values derived from industry standards for recirculating hydroponic systems.
 */
const EC_BASE_RANGES: Record<HydroponicSystemType, Record<GrowthStage, { readonly min: number; readonly max: number }>> = {
  [HydroponicSystemType.NFT]: {
    [GrowthStage.Seedling]: { min: 0.8, max: 1.2 },
    [GrowthStage.Vegetative]: { min: 1.2, max: 1.8 },
    [GrowthStage.Flowering]: { min: 1.6, max: 2.2 },
    [GrowthStage.Fruiting]: { min: 1.8, max: 2.4 },
    [GrowthStage.Ripening]: { min: 1.4, max: 1.8 }
  },
  [HydroponicSystemType.DeepWaterCulture]: {
    [GrowthStage.Seedling]: { min: 0.6, max: 1.0 },
    [GrowthStage.Vegetative]: { min: 1.0, max: 1.6 },
    [GrowthStage.Flowering]: { min: 1.4, max: 2.0 },
    [GrowthStage.Fruiting]: { min: 1.6, max: 2.2 },
    [GrowthStage.Ripening]: { min: 1.2, max: 1.6 }
  },
  [HydroponicSystemType.Aeroponics]: {
    [GrowthStage.Seedling]: { min: 0.4, max: 0.8 },
    [GrowthStage.Vegetative]: { min: 0.8, max: 1.4 },
    [GrowthStage.Flowering]: { min: 1.2, max: 1.8 },
    [GrowthStage.Fruiting]: { min: 1.4, max: 2.0 },
    [GrowthStage.Ripening]: { min: 1.0, max: 1.4 }
  },
  [HydroponicSystemType.EbbAndFlow]: {
    [GrowthStage.Seedling]: { min: 0.8, max: 1.2 },
    [GrowthStage.Vegetative]: { min: 1.2, max: 1.8 },
    [GrowthStage.Flowering]: { min: 1.6, max: 2.2 },
    [GrowthStage.Fruiting]: { min: 1.8, max: 2.4 },
    [GrowthStage.Ripening]: { min: 1.4, max: 1.8 }
  },
  [HydroponicSystemType.DripSystem]: {
    [GrowthStage.Seedling]: { min: 0.8, max: 1.2 },
    [GrowthStage.Vegetative]: { min: 1.2, max: 1.8 },
    [GrowthStage.Flowering]: { min: 1.6, max: 2.2 },
    [GrowthStage.Fruiting]: { min: 1.8, max: 2.4 },
    [GrowthStage.Ripening]: { min: 1.4, max: 1.8 }
  },
  [HydroponicSystemType.WickSystem]: {
    [GrowthStage.Seedling]: { min: 1.0, max: 1.4 },
    [GrowthStage.Vegetative]: { min: 1.4, max: 2.0 },
    [GrowthStage.Flowering]: { min: 1.8, max: 2.4 },
    [GrowthStage.Fruiting]: { min: 2.0, max: 2.6 },
    [GrowthStage.Ripening]: { min: 1.6, max: 2.0 }
  },
  [HydroponicSystemType.Kratky]: {
    [GrowthStage.Seedling]: { min: 0.6, max: 1.0 },
    [GrowthStage.Vegetative]: { min: 1.0, max: 1.4 },
    [GrowthStage.Flowering]: { min: 1.2, max: 1.8 },
    [GrowthStage.Fruiting]: { min: 1.4, max: 2.0 },
    [GrowthStage.Ripening]: { min: 1.0, max: 1.4 }
  }
} as const;

/**
 * Base system nutrient adjustment profiles without stage-specific modifications.
 */
const SYSTEM_ADJUSTMENT_BASES: Record<HydroponicSystemType, Omit<SystemNutrientAdjustment, 'systemType'>> = {
  [HydroponicSystemType.NFT]: {
    ecMultiplier: 1.0,
    phOffset: 0,
    oxygenDemandFactor: 1.2,
    solutionChangeIntervalHours: 168 as Hours,
    topUpFrequencyHours: 24 as Hours
  },
  [HydroponicSystemType.DeepWaterCulture]: {
    ecMultiplier: 0.9,
    phOffset: -0.1,
    oxygenDemandFactor: 1.5,
    solutionChangeIntervalHours: 336 as Hours,
    topUpFrequencyHours: 48 as Hours
  },
  [HydroponicSystemType.Aeroponics]: {
    ecMultiplier: 0.8,
    phOffset: -0.2,
    oxygenDemandFactor: 2.0,
    solutionChangeIntervalHours: 72 as Hours,
    topUpFrequencyHours: 12 as Hours
  },
  [HydroponicSystemType.EbbAndFlow]: {
    ecMultiplier: 1.0,
    phOffset: 0,
    oxygenDemandFactor: 1.0,
    solutionChangeIntervalHours: 168 as Hours,
    topUpFrequencyHours: 48 as Hours
  },
  [HydroponicSystemType.DripSystem]: {
    ecMultiplier: 1.1,
    phOffset: 0.1,
    oxygenDemandFactor: 1.0,
    solutionChangeIntervalHours: 168 as Hours,
    topUpFrequencyHours: 24 as Hours
  },
  [HydroponicSystemType.WickSystem]: {
    ecMultiplier: 1.2,
    phOffset: 0.2,
    oxygenDemandFactor: 0.8,
    solutionChangeIntervalHours: 336 as Hours,
    topUpFrequencyHours: 72 as Hours
  },
  [HydroponicSystemType.Kratky]: {
    ecMultiplier: 0.85,
    phOffset: -0.1,
    oxygenDemandFactor: 0.5,
    solutionChangeIntervalHours: 720 as Hours,
    topUpFrequencyHours: 0 as Hours
  }
} as const;

/**
 * Calculate the optimal electrical conductivity target range for a specific hydroponic system
 * and plant growth stage using lookup tables and interpolation.
 * @param systemType - The type of hydroponic system in use
 * @param growthStage - Current growth stage of the crop
 * @param cropType - Identifier for the crop species or variety (e.g., 'tomato', 'lettuce')
 * @returns Structured EC target range with min, max, optimal values and environmental modifiers
 * @throws {RangeError} If system type or growth stage is not supported
 * @example
 * const range = calculateEcTargetRange(HydroponicSystemType.NFT, GrowthStage.Vegetative, 'butter_lettuce');
 * console.log(range.optimalEc); // 1.47 (interpolated)
 */
export function calculateEcTargetRange(
  systemType: HydroponicSystemType,
  growthStage: GrowthStage,
  cropType: string
): ECTargetRange {
  const systemRanges = EC_BASE_RANGES[systemType];
  if (!systemRanges) {
    throw new RangeError(`Unsupported hydroponic system type: ${String(systemType)}`);
  }
  
  const stageRange = systemRanges[growthStage];
  if (!stageRange) {
    throw new RangeError(`Unsupported growth stage: ${String(growthStage)}`);
  }

  // Linear interpolation for optimal value (45% between min and max for safety margin)
  const optimalValue = stageRange.min + (stageRange.max - stageRange.min) * 0.45;

  // System-specific environmental modifiers
  const modifiers: Record<string, number> = {
    temperatureCompensation: systemType === HydroponicSystemType.DeepWaterCulture ? 0.02 : 0.0,
    oxygenationBonus: systemType === HydroponicSystemType.Aeroponics ? 0.15 : 0.0,
    evaporationOffset: systemType === HydroponicSystemType.NFT ? -0.1 : 0.0
  };

  return {
    cropType,
    growthStage,
    minEc: asElectricalConductivity(stageRange.min),
    maxEc: asElectricalConductivity(stageRange.max),
    optimalEc: asElectricalConductivity(Number(optimalValue.toFixed(2))),
    environmentalModifiers: modifiers
  } satisfies ECTargetRange;
}

/**
 * Classify an electrical conductivity reading against a computed target range.
 * @param reading - The measured EC value in mS/cm
 * @param targetRange - The target range to classify against
 * @returns Classification label indicating nutrient status
 * @example
 * const status = classifyEcReading(1.9, targetRange);
 * // Returns 'optimal' if within optimal band, 'elevated' if above max, etc.
 */
export function classifyEcReading(
  reading: ElectricalConductivity,
  targetRange: ECTargetRange
): 'deficient' | 'suboptimal' | 'optimal' | 'elevated' | 'excessive' {
  if (reading < targetRange.minEc * 0.75) return 'deficient';
  if (reading < targetRange.minEc) return 'suboptimal';
  if (reading > targetRange.maxEc * 1.25) return 'excessive';
  if (reading > targetRange.maxEc) return 'elevated';
  
  // Check if within optimal band (±10% of optimal value)
  const optimalTolerance = targetRange.optimalEc * 0.1;
  if (Math.abs(reading - targetRange.optimalEc) <= optimalTolerance) return 'optimal';
  
  // Within min-max range but outside optimal band
  return reading < targetRange.optimalEc ? 'suboptimal' : 'elevated';
}

/**
 * Retrieve system-specific nutrient adjustment profile modified for the given growth stage.
 * Adjusts EC multipliers and scheduling intervals based on plant nutritional demands.
 * @param systemType - The hydroponic system type
 * @param growthStage - The plant growth stage affecting nutrient uptake rates
 * @returns System nutrient adjustment parameters including EC multipliers and maintenance intervals
 * @throws {RangeError} If system type or growth stage is invalid
 * @example
 * const profile = getSystemNutrientAdjustment(HydroponicSystemType.DWC, GrowthStage.Fruiting);
 * // Returns profile with elevated EC multiplier for fruiting stage
 */
export function getSystemNutrientAdjustment(
  systemType: HydroponicSystemType,
  growthStage: GrowthStage
): SystemNutrientAdjustment {
  const baseProfile = SYSTEM_ADJUSTMENT_BASES[systemType];
  if (!baseProfile) {
    throw new RangeError(`Invalid system type: ${String(systemType)}`);
  }

  // Stage-specific nutritional demand factors
  const stageDemandFactors: Record<GrowthStage, number> = {
    [GrowthStage.Seedling]: 0.7,
    [GrowthStage.Vegetative]: 1.0,
    [GrowthStage.Flowering]: 1.1,
    [GrowthStage.Fruiting]: 1.2,
    [GrowthStage.Ripening]: 0.9
  };

  const demandFactor = stageDemandFactors[growthStage];
  if (demandFactor === undefined) {
    throw new RangeError(`Invalid growth stage: ${String(growthStage)}`);
  }

  return {
    systemType,
    ecMultiplier: Number((baseProfile.ecMultiplier * demandFactor).toFixed(3)),
    phOffset: baseProfile.phOffset,
    oxygenDemandFactor: baseProfile.oxygenDemandFactor,
    solutionChangeIntervalHours: baseProfile.solutionChangeIntervalHours,
    topUpFrequencyHours: baseProfile.topUpFrequencyHours
  } satisfies SystemNutrientAdjustment;
}