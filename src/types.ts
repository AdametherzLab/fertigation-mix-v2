/**
 * Growth stages for plant development cycles
 */
export enum GrowthStage {
  Seedling = 'seedling',
  Vegetative = 'vegetative',
  Flowering = 'flowering',
  Fruiting = 'fruiting',
  Ripening = 'ripening'
}

/**
 * Hydroponic system classifications
 */
export enum HydroponicSystemType {
  NFT = 'nft',
  DeepWaterCulture = 'deep_water_culture',
  EbbAndFlow = 'ebb_and_flow',
  Aeroponics = 'aeroponics',
  DripSystem = 'drip_system',
  WickSystem = 'wick_system',
  Kratky = 'kratky'
}

/**
 * Growth regulator categories
 */
export enum GrowthRegulatorType {
  Auxin = 'auxin',
  Cytokinin = 'cytokinin',
  Gibberellin = 'gibberellin',
  AbscisicAcid = 'abscisic_acid',
  Ethylene = 'ethylene',
  Brassinosteroid = 'brassinosteroid'
}

/** Branded type for EC values in mS/cm */
export type ElectricalConductivity = number & { readonly __brand: 'ElectricalConductivity' };
/** Branded type for pH scale values (0-14) */
export type PHValue = number & { readonly __brand: 'PHValue' };
/** Branded type for temperature in Celsius */
export type CelsiusTemperature = number & { readonly __brand: 'CelsiusTemperature' };
/** Branded type for parts per million concentrations */
export type PartsPerMillion = number & { readonly __brand: 'PartsPerMillion' };
/** Branded type for volume in liters */
export type Liters = number & { readonly __brand: 'Liters' };
/** Branded type for time duration in hours */
export type Hours = number & { readonly __brand: 'Hours' };

/**
 * Electrical conductivity target range for specific crop and stage
 */
export interface ECTargetRange {
  readonly cropType: string;
  readonly growthStage: GrowthStage;
  readonly minEc: ElectricalConductivity;
  readonly maxEc: ElectricalConductivity;
  readonly optimalEc: ElectricalConductivity;
  readonly environmentalModifiers: Readonly<Record<string, number>>;
}

/**
 * Environmental conditions affecting nutrient uptake
 */
export interface EnvironmentalConditions {
  readonly temperature: CelsiusTemperature;
  readonly relativeHumidity: number;
  readonly lightIntensityPar: number;
  readonly vaporPressureDeficit: number;
  readonly co2Ppm?: number;
}

/**
 * Complete nutrient solution specification
 */
export interface NutrientSolution {
  readonly ec: ElectricalConductivity;
  readonly ph: PHValue;
  readonly temperature: CelsiusTemperature;
  readonly nitrogen: PartsPerMillion;
  readonly phosphorus: PartsPerMillion;
  readonly potassium: PartsPerMillion;
  readonly calcium: PartsPerMillion;
  readonly magnesium: PartsPerMillion;
  readonly sulfur: PartsPerMillion;
  readonly microElements: Readonly<Record<string, PartsPerMillion>>;
  readonly dissolvedOxygen?: PartsPerMillion;
}

/**
 * Factors influencing chemical stability of nutrient solutions
 */
export interface StabilityFactors {
  readonly lightExposureLevel: 'none' | 'low' | 'medium' | 'high';
  readonly aerationIntensity: 'stagnant' | 'low' | 'moderate' | 'high';
  readonly reservoirTemperature: CelsiusTemperature;
  readonly organicComponentRatio: number;
  readonly microbialActivity: 'sterile' | 'low' | 'active';
}

/**
 * Predicted stability metrics for nutrient solutions
 */
export interface StabilityPrediction {
  readonly shelfLifeHours: Hours;
  readonly phDriftPerDay: number;
  readonly ecDriftPerDay: ElectricalConductivity;
  readonly precipitationRisk: 'none' | 'low' | 'medium' | 'high';
  readonly algaeRisk: 'none' | 'low' | 'medium' | 'high';
  readonly maintenanceActions: readonly string[];
}

/**
 * Hydroponic system configuration parameters
 */
export interface HydroponicSystemProfile {
  readonly systemType: HydroponicSystemType;
  readonly totalReservoirVolume: Liters;
  readonly flowRateLitersPerHour?: number;
  readonly cycleOnTimeMinutes?: number;
  readonly cycleOffTimeMinutes?: number;
  readonly oxygenationMethod: 'air_stone' | 'venturi' | 'waterfall' | 'none';
  readonly growingMedia: 'rockwool' | 'clay_pebbles' | 'cococoir' | 'perlite' | 'vermiculite' | 'foam' | 'none';
  readonly evaporationRateFactor: number;
}

/**
 * System-specific nutrient concentration adjustments
 */
export interface SystemNutrientAdjustment {
  readonly systemType: HydroponicSystemType;
  readonly ecMultiplier: number;
  readonly phOffset: number;
  readonly oxygenDemandFactor: number;
  readonly solutionChangeIntervalHours: Hours;
  readonly topUpFrequencyHours: Hours;
}

/**
 * Scheduled nutrient dosing event
 */
export interface DosingEvent {
  readonly scheduledTime: Date;
  readonly nutrientSolution: NutrientSolution;
  readonly volumeToDose: Liters;
  readonly injectionDurationMinutes: number;
  readonly priority: 'routine' | 'correction' | 'emergency';
}

/**
 * Current state of nutrient reservoir
 */
export interface ReservoirParameters {
  readonly currentVolume: Liters;
  readonly currentEc: ElectricalConductivity;
  readonly currentPh: PHValue;
  readonly targetEc: ElectricalConductivity;
  readonly targetPh: PHValue;
  readonly waterTemperature: CelsiusTemperature;
  readonly systemType: HydroponicSystemType;
}

/**
 * Automated dosing schedule configuration
 */
export interface DosingSchedule {
  readonly reservoirParameters: ReservoirParameters;
  readonly events: readonly DosingEvent[];
  readonly intervalHours: Hours;
  readonly dailyVolumeTotal: Liters;
  readonly nextScheduledDose: Date;
  readonly bufferStockRequired: Liters;
}

/**
 * Growth regulator application specification
 */
export interface GrowthRegulatorDosage {
  readonly regulatorType: GrowthRegulatorType;
  readonly targetConcentrationPpm: PartsPerMillion;
  readonly volumePerLiterMl: number;
  readonly applicationMethod: 'foliar_spray' | 'root_drench' | 'reservoir_addition' | 'stem_injection';
  readonly applicationFrequencyDays: number;
  readonly treatmentDurationDays: number;
  readonly plantStage: GrowthStage;
}

/**
 * Stage-specific growth regulator protocol
 */
export interface GrowthRegulatorProtocol {
  readonly applicableStages: readonly GrowthStage[];
  readonly regulatorType: GrowthRegulatorType;
  readonly minConcentrationPpm: PartsPerMillion;
  readonly maxConcentrationPpm: PartsPerMillion;
  readonly optimalConcentrationPpm: PartsPerMillion;
  readonly physiologicalEffect: 'root_initiation' | 'shoot_growth' | 'flowering_induction' | 'fruit_abscission' | 'dormancy_break';
}

/**
 * Comprehensive fertigation calculation output
 */
export interface FertigationCalculation {
  readonly ecTarget: ECTargetRange;
  readonly environmentalAdjustmentFactor: number;
  readonly recommendedSchedule: DosingSchedule;
  readonly stabilityForecast: StabilityPrediction;
  readonly systemSpecifics: HydroponicSystemProfile;
  readonly growthRegulators?: readonly GrowthRegulatorDosage[];
}