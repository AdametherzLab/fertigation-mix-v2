import { describe, it, expect } from "bun:test";
import { 
  calculateEcTargetRange,
  classifyEcReading,
  predictStability,
  generateWeeklyDosingSchedule,
  calculateGrowthRegulatorDilution,
  HydroponicSystemType,
  GrowthStage,
  type ECTargetRange,
  type StabilityPrediction,
  type GrowthRegulatorDosage,
  type NutrientSolution,
  type StabilityFactors
} from "../src/index.js";

describe("fertigation-mix-v2 comprehensive test suite", () => {
  it("calculateEcTargetRange returns valid EC bounds for DWC vegetative stage", () => {
    const result = calculateEcTargetRange(
      HydroponicSystemType.DeepWaterCulture,
      GrowthStage.Vegetative,
      "lettuce"
    );
    
    expect(result.cropType).toBe("lettuce");
    expect(result.growthStage).toBe(GrowthStage.Vegetative);
    expect(result.minEc).toBeGreaterThan(0.5);
    expect(result.maxEc).toBeLessThan(2.0);
    expect(result.optimalEc).toBeGreaterThanOrEqual(result.minEc);
    expect(result.optimalEc).toBeLessThanOrEqual(result.maxEc);
  });

  it("supports custom crop types with user-defined EC ranges", () => {
    const result = calculateEcTargetRange(
      HydroponicSystemType.DeepWaterCulture,
      GrowthStage.Vegetative,
      "custom_crop",
      { min: 1.0, max: 2.0 }
    );

    expect(result.cropType).toBe("custom_crop");
    expect(result.growthStage).toBe(GrowthStage.Vegetative);
    expect(result.minEc).toBe(1.0);
    expect(result.maxEc).toBe(2.0);
    expect(result.optimalEc).toBeCloseTo(1.45);
  });

  it("uses provided optimal EC in custom ranges", () => {
    const result = calculateEcTargetRange(
      HydroponicSystemType.DeepWaterCulture,
      GrowthStage.Vegetative,
      "custom_crop",
      { min: 1.0, max: 2.0, optimal: 1.8 }
    );

    expect(result.optimalEc).toBe(1.8);
  });

  it("classifyEcReading categorizes readings correctly at classification boundaries", () => {
    const range: ECTargetRange = {
      cropType: "tomato",
      growthStage: GrowthStage.Flowering,
      minEc: 1.2 as ElectricalConductivity,
      maxEc: 2.4 as ElectricalConductivity,
      optimalEc: 1.8 as ElectricalConductivity,
      environmentalModifiers: {}
    };
    
    expect(classifyEcReading(0.8 as ElectricalConductivity, range)).toBe("deficient");
    expect(classifyEcReading(1.1 as ElectricalConductivity, range)).toBe("suboptimal");
    expect(classifyEcReading(1.8 as ElectricalConductivity, range)).toBe("optimal");
    expect(classifyEcReading(2.5 as ElectricalConductivity, range)).toBe("elevated");
    expect(classifyEcReading(3.1 as ElectricalConductivity, range)).toBe("excessive");
  });

  it("predictStability returns high precipitation risk for calcium-sulfate-phosphate combination", () => {
    const solution: NutrientSolution = {
      ec: 2.2 as ElectricalConductivity,
      ph: 7.8 as PHValue,
      temperature: 26 as CelsiusTemperature,
      nitrogen: 200 as PartsPerMillion,
      phosphorus: 85 as PartsPerMillion,
      potassium: 300 as PartsPerMillion,
      calcium: 350 as PartsPerMillion,
      magnesium: 50 as PartsPerMillion,
      sulfur: 280 as PartsPerMillion,
      microElements: { iron: 2 as PartsPerMillion }
    };
    
    const factors: StabilityFactors = {
      lightExposureLevel: "medium",
      aerationIntensity: "moderate",
      reservoirTemperature: 26 as CelsiusTemperature,
      organicComponentRatio: 0.1,
      microbialActivity: "low"
    };
    
    const result = predictStability(solution, factors);
    expect(result.precipitationRisk).toBe("high");
    expect(result.maintenanceActions.length).toBeGreaterThan(0);
  });

  it("generateWeeklyDosingSchedule throws RangeError for invalid reservoir volumes", () => {
    const systemProfile = {
      systemType: HydroponicSystemType.Aeroponics,
      totalReservoirVolume: 0 as Liters,
      evaporationRateFactor: 0.1,
      oxygenationMethod: "venturi",
      growingMedia: "rockwool"
    };
    
    expect(() => generateWeeklyDosingSchedule(
      systemProfile,
      GrowthStage.Seedling,
      1.2 as ElectricalConductivity,
      0 as Liters
    )).toThrow(RangeError);
  });

  it("calculateGrowthRegulatorDilution returns correct values when stock equals target concentration", () => {
    const result = calculateGrowthRegulatorDilution(
      "gibberellin" as GrowthRegulatorType,
      GrowthStage.Vegetative,
      500 as PartsPerMillion,
      500 as PartsPerMillion,
      "reservoir_addition"
    );
    
    expect(result.dilutionRatio).toBe("1:1");
    expect(result.volumePerLiterMl).toBe(1000);
    expect(result.safetyWarning).toInclude("Causes stem elongation");
  });
});
