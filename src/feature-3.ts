import type {
  GrowthStage,
  HydroponicSystemType,
  GrowthRegulatorType,
  ElectricalConductivity,
  Liters,
  Hours,
  PartsPerMillion,
  DosingSchedule,
  DosingEvent,
  ReservoirParameters,
  GrowthRegulatorDosage,
  HydroponicSystemProfile,
  NutrientSolution,
  CelsiusTemperature,
  PHValue
} from './types.js';

const WEEKLY_HOURS = 168;
const MS_PER_HOUR = 3600000;

/**
 * Generate a complete weekly nutrient dosing schedule with sequenced mixing order.
 * @param systemProfile - Hydroponic system specifications and reservoir details
 * @param growthStage - Current plant growth stage for nutrient ratio adjustment
 * @param targetEc - Target electrical conductivity in mS/cm
 * @param reservoirVolume - Total system reservoir volume in liters
 * @returns Complete dosing schedule with precipitation-safe mixing sequence
 * @throws {RangeError} If reservoir volume ≤ 0 or target EC ≤ 0
 * @example
 * const schedule = generateWeeklyDosingSchedule(
 *   { systemType: HydroponicSystemType.NFT, totalReservoirVolume: 500 as Liters, evaporationRateFactor: 0.15, oxygenationMethod: 'air_stone', growingMedia: 'rockwool' },
 *   GrowthStage.Flowering,
 *   2.2 as ElectricalConductivity,
 *   500 as Liters
 * );
 */
export function generateWeeklyDosingSchedule(
  systemProfile: HydroponicSystemProfile,
  growthStage: GrowthStage,
  targetEc: ElectricalConductivity,
  reservoirVolume: Liters
): DosingSchedule {
  if (reservoirVolume <= 0) throw new RangeError('Reservoir volume must be greater than 0 liters');
  if (targetEc <= 0) throw new RangeError('Target EC must be greater than 0 mS/cm');

  const intervalHours = getDosingInterval(systemProfile.systemType) as Hours;
  const dailyVolume = (reservoirVolume * (systemProfile.evaporationRateFactor || 0.1)) as Liters;
  
  return {
    reservoirParameters: createReservoirParams(systemProfile, targetEc, reservoirVolume),
    events: generateEvents(systemProfile, growthStage, targetEc, reservoirVolume, intervalHours),
    intervalHours,
    dailyVolumeTotal: dailyVolume,
    nextScheduledDose: new Date(Date.now() + intervalHours * MS_PER_HOUR),
    bufferStockRequired: (dailyVolume * 3) as Liters
  } satisfies DosingSchedule;
}

/**
 * Calculate growth regulator dilution with safety protocols.
 * @param regulatorType - Growth regulator hormone type
 * @param plantStage - Target plant developmental stage
 * @param stockConcentrationPpm - Stock solution concentration (ppm)
 * @param targetConcentrationPpm - Desired final concentration (ppm)
 * @param applicationMethod - Delivery method for the regulator
 * @returns Dosage calculation with dilution ratio and safety warnings
 * @throws {RangeError} If concentrations invalid or target > stock
 * @throws {Error} If regulator incompatible with plant stage
 * @example
 * const dosage = calculateGrowthRegulatorDilution(
 *   GrowthRegulatorType.Auxin,
 *   GrowthStage.Vegetative,
 *   1000 as PartsPerMillion,
 *   50 as PartsPerMillion,
 *   'root_drench'
 * );
 */
export function calculateGrowthRegulatorDilution(
  regulatorType: GrowthRegulatorType,
  plantStage: GrowthStage,
  stockConcentrationPpm: PartsPerMillion,
  targetConcentrationPpm: PartsPerMillion,
  applicationMethod: 'foliar_spray' | 'root_drench' | 'reservoir_addition' | 'stem_injection'
): GrowthRegulatorDosage & { readonly safetyWarning: string; readonly dilutionRatio: string } {
  if (stockConcentrationPpm <= 0 || targetConcentrationPpm <= 0) {
    throw new RangeError('Concentrations must be greater than 0 ppm');
  }
  if (targetConcentrationPpm > stockConcentrationPpm) {
    throw new RangeError('Target concentration cannot exceed stock concentration');
  }

  const incompatible: Record<GrowthRegulatorType, readonly GrowthStage[]> = {
    [GrowthRegulatorType.Auxin]: [GrowthStage.Ripening],
    [GrowthRegulatorType.Cytokinin]: [GrowthStage.Seedling],
    [GrowthRegulatorType.Gibberellin]: [GrowthStage.Fruiting, GrowthStage.Ripening],
    [GrowthRegulatorType.AbscisicAcid]: [GrowthStage.Seedling, GrowthStage.Vegetative],
    [GrowthRegulatorType.Ethylene]: [GrowthStage.Seedling, GrowthStage.Vegetative],
    [GrowthRegulatorType.Brassinosteroid]: []
  };

  if (incompatible[regulatorType]?.includes(plantStage)) {
    throw new Error(`${regulatorType} is not recommended for ${plantStage} stage`);
  }

  const dilutionFactor = stockConcentrationPpm / targetConcentrationPpm;
  const warnings: Record<GrowthRegulatorType, string> = {
    [GrowthRegulatorType.Auxin]: 'CAUTION: High auxin causes epinasty. Wear PPE.',
    [GrowthRegulatorType.Cytokinin]: 'WARNING: Avoid skin contact. Promotes rapid cell division.',
    [GrowthRegulatorType.Gibberellin]: 'NOTE: Causes stem elongation. Do not apply to stressed plants.',
    [GrowthRegulatorType.AbscisicAcid]: 'CAUTION: Induces dormancy. Timing critical.',
    [GrowthRegulatorType.Ethylene]: 'DANGER: Gaseous at RT. Use ventilation.',
    [GrowthRegulatorType.Brassinosteroid]: 'NOTE: Monitor for phytotoxicity >1ppm.'
  };

  let warning = warnings[regulatorType];
  if (targetConcentrationPpm > 100 as PartsPerMillion) {
    warning += ' HIGH CONCENTRATION: Phytotoxicity risk.';
  }

  return {
    regulatorType,
    targetConcentrationPpm,
    volumePerLiterMl: 1000 / dilutionFactor,
    applicationMethod,
    applicationFrequencyDays: regulatorType === GrowthRegulatorType.Ethylene ? 1 : plantStage === GrowthStage.Seedling ? 7 : 14,
    treatmentDurationDays: regulatorType === GrowthRegulatorType.Ethylene ? 1 : 21,
    plantStage,
    safetyWarning: warning,
    dilutionRatio: `1:${Math.round(dilutionFactor)}`
  } as const;
}

/**
 * Determine safe nutrient mixing sequence to prevent precipitation.
 * @param macroNutrients - Macro nutrient concentrations (N, P, K, Ca, Mg, S)
 * @param microNutrients - Micro nutrient concentrations (Fe, Mn, Zn, etc.)
 * @returns Ordered mixing sequence with timing delays
 * @throws {Error} If calcium-sulfate or calcium-phosphate precipitation risk detected
 * @example
 * const sequence = calculateMixingSequence(
 *   { nitrogen: 200 as PartsPerMillion, calcium: 180 as PartsPerMillion, sulfur: 60 as PartsPerMillion },
 *   { iron: 2 as PartsPerMillion }
 * );
 */
export function calculateMixingSequence(
  macroNutrients: Readonly<Record<string, PartsPerMillion>>,
  microNutrients: Readonly<Record<string, PartsPerMillion>>
): ReadonlyArray<{ readonly nutrient: string; readonly delayMinutes: number; readonly concentration: PartsPerMillion }> {
  if (macroNutrients['calcium'] > 150 as PartsPerMillion && macroNutrients['sulfur'] > 50 as PartsPerMillion) {
    throw new Error('High Ca and S may precipitate as gypsum. Separate by 30 minutes.');
  }
  if (macroNutrients['calcium'] > 200 as PartsPerMillion && macroNutrients['phosphorus'] > 80 as PartsPerMillion) {
    throw new Error('High Ca and P may precipitate. Maintain pH < 6.0 or add separately.');
  }

  const sequence: Array<{ nutrient: string; delayMinutes: number; concentration: PartsPerMillion }> = [];
  const order = ['potassium', 'nitrogen', 'phosphorus', 'calcium', 'magnesium', 'sulfur'];
  let delay = 0;

  for (const n of order) {
    if (macroNutrients[n]) {
      sequence.push({ nutrient: n, delayMinutes: delay, concentration: macroNutrients[n] });
      delay += 5;
    }
  }
  
  delay += 10;
  for (const [n, c] of Object.entries(microNutrients)) {
    sequence.push({ nutrient: n, delayMinutes: delay, concentration: c });
    delay += 2;
  }

  return sequence as const;
}

function getDosingInterval(type: HydroponicSystemType): number {
  switch (type) {
    case HydroponicSystemType.NFT:
    case HydroponicSystemType.Aeroponics: return 1;
    case HydroponicSystemType.DeepWaterCulture: return 4;
    case HydroponicSystemType.EbbAndFlow: return 2;
    default: return 6;
  }
}

function createReservoirParams(
  profile: HydroponicSystemProfile,
  targetEc: ElectricalConductivity,
  volume: Liters
): ReservoirParameters {
  return {
    currentVolume: volume,
    currentEc: 0 as ElectricalConductivity,
    currentPh: 7.0 as PHValue,
    targetEc,
    targetPh: 6.0 as PHValue,
    waterTemperature: 20 as CelsiusTemperature,
    systemType: profile.systemType
  };
}

function generateEvents(
  profile: HydroponicSystemProfile,
  stage: GrowthStage,
  ec: ElectricalConductivity,
  volume: Liters,
  interval: Hours
): readonly DosingEvent[] {
  const events: DosingEvent[] = [];
  const intervalMs = interval * MS_PER_HOUR;
  const doseVolume = (volume * 0.05) as Liters;
  
  for (let h = 0; h < WEEKLY_HOURS; h += interval) {
    events.push({
      scheduledTime: new Date(Date.now() + h * MS_PER_HOUR),
      nutrientSolution: createNutrientSolution(stage, ec),
      volumeToDose: doseVolume,
      injectionDurationMinutes: Math.max(1, Math.round(doseVolume / 10)),
      priority: 'routine'
    });
  }
  return events as const;
}

function createNutrientSolution(stage: GrowthStage, ec: ElectricalConductivity): NutrientSolution {
  const ratios = {
    [GrowthStage.Seedling]: { n: 1, p: 1, k: 1 },
    [GrowthStage.Vegetative]: { n: 3, p: 1, k: 2 },
    [GrowthStage.Flowering]: { n: 1, p: 2, k: 3 },
    [GrowthStage.Fruiting]: { n: 1, p: 1.5, k: 4 },
    [GrowthStage.Ripening]: { n: 0.5, p: 1, k: 3 }
  }[stage] || { n: 2, p: 1, k: 2 };

  return {
    ec,
    ph: stage === GrowthStage.Vegetative ? 5.8 as PHValue : 6.0 as PHValue,
    temperature: 20 as CelsiusTemperature,
    nitrogen: (ec * ratios.n * 10) as PartsPerMillion,
    phosphorus: (ec * ratios.p * 10) as PartsPerMillion,
    potassium: (ec * ratios.k * 10) as PartsPerMillion,
    calcium: (ec * 40) as PartsPerMillion,
    magnesium: (ec * 25) as PartsPerMillion,
    sulfur: (ec * 20) as PartsPerMillion,
    microElements: {
      iron: (ec * 0.5) as PartsPerMillion,
      manganese: (ec * 0.2) as PartsPerMillion,
      zinc: (ec * 0.05) as PartsPerMillion,
      copper: (ec * 0.02) as PartsPerMillion,
      boron: (ec * 0.1) as PartsPerMillion,
      molybdenum: (ec * 0.01) as PartsPerMillion
    }
  } satisfies NutrientSolution;
}