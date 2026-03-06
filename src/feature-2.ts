import type { NutrientSolution, StabilityFactors, StabilityPrediction, Hours, ElectricalConductivity } from './types.js';

type RiskLevel = 'none' | 'low' | 'medium' | 'high';

function calculatePrecipitationRisk(solution: NutrientSolution): RiskLevel {
  const calciumPpm = solution.calcium;
  const sulfurPpm = solution.sulfur;
  const ironPpm = solution.microElements.iron ?? 0;
  
  let riskScore = 0;
  
  // Calcium-sulfate (gypsum) precipitation risk
  if (calciumPpm > 200 && sulfurPpm > 200 && solution.ph > 6.5) {
    riskScore += 3;
  } else if (calciumPpm > 150 && sulfurPpm > 150) {
    riskScore += 2;
  }
  
  // Iron chelate instability at high pH (Fe-EDTA breaks down >6.5, Fe-DTPA >7.0)
  if (solution.ph > 7.0 && ironPpm > 2.0) {
    riskScore += 2;
  } else if (solution.ph > 6.5 && ironPpm > 3.0) {
    riskScore += 1;
  }
  
  // Calcium-phosphate precipitation at high pH
  if (solution.ph > 7.0 && calciumPpm > 180 && solution.phosphorus > 60) {
    riskScore += 2;
  }
  
  if (riskScore >= 5) return 'high';
  if (riskScore >= 3) return 'medium';
  if (riskScore >= 1) return 'low';
  return 'none';
}

function calculateAlgaeRisk(solution: NutrientSolution, factors: StabilityFactors): RiskLevel {
  const tempC = factors.reservoirTemperature;
  const hasNutrients = solution.nitrogen > 15 && solution.phosphorus > 5 && solution.potassium > 10;
  
  if (!hasNutrients || factors.lightExposureLevel === 'none') {
    return factors.microbialActivity === 'active' ? 'low' : 'none';
  }
  
  let riskScore = 0;
  
  // Temperature window for phototrophic microbes (20-30°C optimal)
  if (tempC >= 22 && tempC <= 28) riskScore += 3;
  else if (tempC >= 18 && tempC <= 32) riskScore += 2;
  else if (tempC >= 15 && tempC <= 35) riskScore += 1;
  
  // Light exposure drive photosynthesis
  if (factors.lightExposureLevel === 'high') riskScore += 3;
  else if (factors.lightExposureLevel === 'medium') riskScore += 2;
  else if (factors.lightExposureLevel === 'low') riskScore += 1;
  
  // Organic carbon sources feed heterotrophic bacteria
  if (factors.organicComponentRatio > 0.15) riskScore += 2;
  else if (factors.organicComponentRatio > 0.05) riskScore += 1;
  
  // Stagnant conditions promote biofilm formation
  if (factors.aerationIntensity === 'stagnant') riskScore += 2;
  else if (factors.aerationIntensity === 'low') riskScore += 1;
  
  // Existing microbial load accelerates colonization
  if (factors.microbialActivity === 'active') riskScore += 2;
  else if (factors.microbialActivity === 'low') riskScore += 1;
  
  if (riskScore >= 8) return 'high';
  if (riskScore >= 5) return 'medium';
  if (riskScore >= 3) return 'low';
  return 'none';
}

function calculateShelfLife(
  precipRisk: RiskLevel,
  algaeRisk: RiskLevel,
  solution: NutrientSolution,
  factors: StabilityFactors
): Hours {
  let stableHours = 168; // Baseline: 7 days for sterile, cool, dark conditions
  
  // Temperature acceleration factor (Q10 rule approximation ~2x per 10°C)
  const tempC = factors.reservoirTemperature;
  if (tempC > 25) {
    stableHours /= Math.pow(2, (tempC - 25) / 10);
  } else if (tempC < 10) {
    stableHours *= 1.5; // Cold storage extends validity
  }
  
  // Chemical precipitation limits shelf life
  if (precipRisk === 'high') stableHours = Math.min(stableHours, 12);
  else if (precipRisk === 'medium') stableHours = Math.min(stableHours, 48);
  else if (precipRisk === 'low') stableHours = Math.min(stableHours, 96);
  
  // Biological contamination limits
  if (algaeRisk === 'high') stableHours = Math.min(stableHours, 24);
  else if (algaeRisk === 'medium') stableHours = Math.min(stableHours, 72);
  else if (algaeRisk === 'low') stableHours = Math.min(stableHours, 120);
  
  // pH instability accelerates nutrient unavailability
  if (solution.ph < 5.0 || solution.ph > 8.5) {
    stableHours *= 0.6;
  }
  
  return Math.max(1, Math.floor(stableHours)) as Hours;
}

function calculatePhDriftPerDay(solution: NutrientSolution, factors: StabilityFactors): number {
  let drift = 0.05; // Baseline drift from plant uptake (acidic tendency)
  
  // Aeration drives CO2 degassing, raising pH in unbuffered solutions
  if (factors.aerationIntensity === 'high') drift += 0.4;
  else if (factors.aerationIntensity === 'moderate') drift += 0.25;
  else if (factors.aerationIntensity === 'low') drift += 0.1;
  
  // Microbial metabolism produces organic acids or ammonia
  if (factors.microbialActivity === 'active') drift -= 0.3; // Acidification
  else if (factors.microbialActivity === 'low') drift -= 0.1;
  
  // Organic decomposition acidifies solution
  if (factors.organicComponentRatio > 0.1) drift -= 0.2;
  
  // Temperature affects reaction kinetics
  const tempFactor = (factors.reservoirTemperature / 25);
  drift *= Math.max(0.5, tempFactor);
  
  return Math.abs(drift); // Return magnitude; direction inferred from context
}

function calculateEcDriftPerDay(
  solution: NutrientSolution,
  factors: StabilityFactors,
  precipRisk: RiskLevel
): ElectricalConductivity {
  let drift = 0;
  
  // Evaporation concentration effect
  if (factors.reservoirTemperature > 30) drift += 0.15;
  else if (factors.reservoirTemperature > 25) drift += 0.08;
  
  // Precipitation removes ions from solution
  if (precipRisk === 'high') drift -= 0.25;
  else if (precipRisk === 'medium') drift -= 0.12;
  
  // Microbial immobilization of nutrients
  if (factors.microbialActivity === 'active') drift -= 0.1;
  
  return drift as ElectricalConductivity;
}

function generateMaintenanceActions(
  precipRisk: RiskLevel,
  algaeRisk: RiskLevel,
  phDrift: number,
  solution: NutrientSolution,
  factors: StabilityFactors
): readonly string[] {
  const actions: string[] = [];
  
  if (precipRisk === 'high') {
    actions.push('Urgent: Filter solution immediately to remove precipitate');
    actions.push('Reduce calcium concentration below 150ppm or use calcium nitrate instead of sulfate');
    if (solution.ph > 6.8) {
      actions.push('Acidify to pH 5.5-6.0 to maintain iron chelate stability');
    }
  } else if (precipRisk === 'medium') {
    actions.push('Monitor for cloudiness or sediment formation every 12 hours');
    actions.push('Prepare fresh solution batch within 48 hours');
  }
  
  if (algaeRisk === 'high') {
    actions.push('Immediate action required: Cover reservoir with opaque material to block all light');
    actions.push('Shock treatment: Add 10ml 3% hydrogen peroxide per liter to oxidize biomass');
    actions.push('Drain and scrub reservoir; sterilize with diluted bleach before refill');
  } else if (algaeRisk === 'medium') {
    actions.push('Install UV sterilizer or cover 75% of reservoir surface');
    actions.push('Increase aeration to maintain dissolved oxygen above 6ppm');
  }
  
  if (phDrift > 0.4) {
    actions.push('Add pH buffer: 0.3g/L potassium bicarbonate or 0.5g/L calcium carbonate');
    actions.push('Verify pH meter calibration; check daily');
  } else if (phDrift > 0.2) {
    actions.push('Monitor pH every 48 hours; maintain adjustment solution on standby');
  }
  
  if (solution.ph > 6.8 && (solution.microElements.iron ?? 0) > 1.0) {
    actions.push('Switch iron source to Fe-EDDHA chelate for stability at current pH');
  }
  
  if (factors.organicComponentRatio > 0.2 && factors.microbialActivity === 'active') {
    actions.push('High organic load with active microbes risks anaerobic zones; increase aeration');
  }
  
  return actions;
}

/**
 * Predicts nutrient solution stability based on chemical composition and environmental factors.
 * Analyzes precipitation risks, pH drift, microbial contamination likelihood, and calculates
 * estimated shelf life before quality degradation requires intervention.
 * 
 * @param solution - Chemical composition and current state of the nutrient solution
 * @param factors - Environmental and operational factors affecting stability
 * @returns Detailed stability prediction with risk assessments and maintenance recommendations
 * @throws {RangeError} If pH, temperature, or organic ratio values are outside valid ranges
 * @example
 * const prediction = predictStability(
 *   { ec: 2.0 as ElectricalConductivity, ph: 6.0 as PHValue, temperature: 22 as CelsiusTemperature, ... },
 *   { lightExposureLevel: 'medium', aerationIntensity: 'moderate', reservoirTemperature: 24 as CelsiusTemperature, organicComponentRatio: 0.02, microbialActivity: 'low' }
 * );
 */
export function predictStability(
  solution: NutrientSolution,
  factors: StabilityFactors
): StabilityPrediction {
  if (solution.ph < 0 || solution.ph > 14) {
    throw new RangeError('pH must be between 0 and 14');
  }
  if (solution.ec < 0) {
    throw new RangeError('Electrical conductivity cannot be negative');
  }
  if (factors.reservoirTemperature < 0 || factors.reservoirTemperature > 100) {
    throw new RangeError('Reservoir temperature must be 0-100°C');
  }
  if (factors.organicComponentRatio < 0 || factors.organicComponentRatio > 1) {
    throw new RangeError('Organic component ratio must be 0-1 (fraction, not percentage)');
  }
  
  const precipitationRisk = calculatePrecipitationRisk(solution);
  const algaeRisk = calculateAlgaeRisk(solution, factors);
  const phDriftPerDay = calculatePhDriftPerDay(solution, factors);
  const ecDriftPerDay = calculateEcDriftPerDay(solution, factors, precipitationRisk);
  const shelfLifeHours = calculateShelfLife(precipitationRisk, algaeRisk, solution, factors);
  const maintenanceActions = generateMaintenanceActions(
    precipitationRisk,
    algaeRisk,
    phDriftPerDay,
    solution,
    factors
  );
  
  return {
    shelfLifeHours,
    phDriftPerDay,
    ecDriftPerDay,
    precipitationRisk,
    algaeRisk,
    maintenanceActions
  } satisfies StabilityPrediction;
}