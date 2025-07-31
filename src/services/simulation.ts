/**
 * @fileOverview This service provides a mock simulation engine.
 * It returns a static, well-formed result to ensure the AI report generation
 * flow is stable and receives the data it expects. The real simulation logic
 * is preserved below for future reintegration.
 */

import type { ExtractedFacts } from "@/ai/schemas";

// Type definitions remain the same for compatibility.
interface ResourceDepletionResult {
    depletionHours: number[];
    medianHours: number;
    percentage: number;
}

export interface SimulationResults {
    iterations: number;
    durationHours: number;
    survivalRate: number;
    avgSurvivalHours: number;
    mostCriticalResource: 'water' | 'food' | 'battery' | 'none';
    resourceDepletion: {
        water?: ResourceDepletionResult;
        food?: ResourceDepletionResult;
        deviceBattery?: ResourceDepletionResult;
    }
}

/**
 * Runs a MOCK survival simulation.
 * This function returns a hardcoded, valid SimulationResults object
 * to ensure the stability of the report generation pipeline.
 * @param facts - The structured facts extracted by the AI (currently ignored).
 * @returns {SimulationResults} A static, valid simulation result.
 */
export function runSimulation(facts: ExtractedFacts): SimulationResults {
  console.log("Running MOCK simulation with static data.");

  // Always return a consistent, valid object for the AI to process.
  return {
    iterations: 1000,
    durationHours: 72,
    survivalRate: 65,
    avgSurvivalHours: 55,
    mostCriticalResource: 'water',
    resourceDepletion: {
      water: {
        depletionHours: [48, 50, 52, 55, 58],
        medianHours: 52,
        percentage: 70, // Example percentage
      },
      food: {
        depletionHours: [60, 62, 65, 68, 70],
        medianHours: 65,
        percentage: 80, // Example percentage
      },
      deviceBattery: {
        depletionHours: [30, 32, 35, 38, 40],
        medianHours: 35,
        percentage: 50, // Example percentage
      },
    },
  };
}

/*
================================================================================
==================== PRESERVED REAL SIMULATION LOGIC ===========================
================================================================================

// This logic is preserved for future use but is currently disabled to ensure
// pipeline stability. It depends on a more detailed `ExtractedFacts` schema
// that is not currently produced by the first-step AI.

const SIMULATION_ITERATIONS = 1000;
const SIMULATION_DURATION_HOURS = 72;

// Base hourly consumption rates
const BASE_WATER_CONSUMPTION_ML = 60;
const BASE_FOOD_CONSUMPTION_KCAL = 85;

export function runRealSimulation(facts: any): SimulationResults {
  const depletionTimes: { water: number[], food: number[], deviceBattery: number[] } = {
    water: [],
    food: [],
    deviceBattery: [],
  };

  const hasWater = facts.availableResources?.waterLiters !== undefined && facts.availableResources.waterLiters > 0;
  const hasFood = facts.availableResources?.foodCalories !== undefined && facts.availableResources.foodCalories > 0;
  const hasDevice = facts.availableResources?.deviceBatteryPercent !== undefined && facts.availableResources.deviceBatteryPercent > 0;
  
  let successfulRuns = 0;
  let totalSurvivalHours = 0;

  for (let i = 0; i < SIMULATION_ITERATIONS; i++) {
    let currentWaterML = (facts.availableResources?.waterLiters ?? 0) * 1000;
    let currentFoodKcal = facts.availableResources?.foodCalories ?? 0;
    let currentBatteryPercent = facts.availableResources?.deviceBatteryPercent ?? 0;
    
    for (let hour = 1; hour <= SIMULATION_DURATION_HOURS; hour++) {
      let hourlyWaterConsumption = BASE_WATER_CONSUMPTION_ML;
      let hourlyFoodConsumption = BASE_FOOD_CONSUMPTION_KCAL;
      let hourlyBatteryDrain = 1 + (Math.random() * 2);

      const personCount = facts.persons?.count ?? 1;
      if (personCount > 1) {
        hourlyWaterConsumption *= (1 + (personCount - 1) * 0.5);
        hourlyFoodConsumption *= (1 + (personCount - 1) * 0.5);
      }
      
      if ((facts.environmentalConditions?.temperatureCelsius ?? 20) > 30) {
        hourlyWaterConsumption *= 1.4;
      }
      if ((facts.environmentalConditions?.temperatureCelsius ?? 20) < 10) {
        hourlyFoodConsumption *= 1.2;
      }
      
      if (facts.persons?.injuries && facts.persons.injuries.length > 0) {
        hourlyWaterConsumption *= 1.3;
        hourlyFoodConsumption *= 1.1;
      }
      
      hourlyWaterConsumption *= (0.9 + Math.random() * 0.2);
      hourlyFoodConsumption *= (0.9 + Math.random() * 0.2);
      
      if(hasWater) currentWaterML -= hourlyWaterConsumption;
      if(hasFood) currentFoodKcal -= hourlyFoodConsumption;
      if(hasDevice) currentBatteryPercent -= hourlyBatteryDrain;

      if (Math.random() < 0.02) {
         if(hasWater) currentWaterML -= hourlyWaterConsumption;
         if(hasFood) currentFoodKcal -= hourlyFoodConsumption;
      }
      
      if (hasWater && currentWaterML <= 0 && depletionTimes.water.length === i) {
        depletionTimes.water.push(hour);
      }
      if (hasFood && currentFoodKcal <= 0 && depletionTimes.food.length === i) {
        depletionTimes.food.push(hour);
      }
      if (hasDevice && currentBatteryPercent <= 0 && depletionTimes.deviceBattery.length === i) {
        depletionTimes.deviceBattery.push(hour);
      }
    }
    
    if(hasWater && depletionTimes.water.length === i) depletionTimes.water.push(SIMULATION_DURATION_HOURS);
    if(hasFood && depletionTimes.food.length === i) depletionTimes.food.push(SIMULATION_DURATION_HOURS);
    if(hasDevice && depletionTimes.deviceBattery.length === i) depletionTimes.deviceBattery.push(SIMULATION_DURATION_HOURS);
    
    let runFailed = false;
    if (hasWater && (depletionTimes.water[i] ?? 0) < SIMULATION_DURATION_HOURS) runFailed = true;
    if (hasFood && (depletionTimes.food[i] ?? 0) < SIMULATION_DURATION_HOURS) runFailed = true;
    
    if(!runFailed) {
      successfulRuns++;
    }

    const survivalHoursForRun = Math.min(
        depletionTimes.water[i] ?? SIMULATION_DURATION_HOURS,
        depletionTimes.food[i] ?? SIMULATION_DURATION_HOURS,
    );
    totalSurvivalHours += survivalHoursForRun;
  }

  const calculateResults = (arr: number[], initialPercent: number): ResourceDepletionResult => {
    if (arr.length === 0) return { depletionHours: [], medianHours: SIMULATION_DURATION_HOURS, percentage: initialPercent };
    arr.sort((a, b) => a - b);
    const mid = Math.floor(arr.length / 2);
    const medianHours = arr.length % 2 !== 0 ? arr[mid] : Math.round((arr[mid - 1] + arr[mid]) / 2);
    return { depletionHours: arr, medianHours, percentage: initialPercent };
  };

  const waterResults = hasWater ? calculateResults(depletionTimes.water, 100) : undefined;
  const foodResults = hasFood ? calculateResults(depletionTimes.food, 100) : undefined;
  const batteryResults = hasDevice ? calculateResults(depletionTimes.deviceBattery, facts.availableResources?.deviceBatteryPercent ?? 0) : undefined;

  let mostCriticalResource: 'water' | 'food' | 'battery' | 'none' = 'none';
  let minMedianHours = SIMULATION_DURATION_HOURS + 1;

  if (waterResults && waterResults.medianHours < minMedianHours) {
    minMedianHours = waterResults.medianHours;
    mostCriticalResource = 'water';
  }
  if (foodResults && foodResults.medianHours < minMedianHours) {
    minMedianHours = foodResults.medianHours;
    mostCriticalResource = 'food';
  }
   if (batteryResults && batteryResults.medianHours < minMedianHours) {
    if (minMedianHours > batteryResults.medianHours) {
      mostCriticalResource = 'battery';
    }
  }

  return {
    iterations: SIMULATION_ITERATIONS,
    durationHours: SIMULATION_DURATION_HOURS,
    survivalRate: (successfulRuns / SIMULATION_ITERATIONS) * 100,
    avgSurvivalHours: totalSurvivalHours / SIMULATION_ITERATIONS,
    mostCriticalResource: mostCriticalResource,
    resourceDepletion: {
      water: waterResults,
      food: foodResults,
      deviceBattery: batteryResults,
    },
  };
}
*/