
/**
 * @fileOverview This service provides the Monte Carlo simulation engine.
 * It takes structured facts from the AI and runs probabilistic simulations
 * to forecast resource longevity and identify critical needs.
 */

// This import was causing a type conflict and was no longer needed.
// import type { ExtractedFacts } from "@/ai/flows/extract-facts-from-data";

const SIMULATION_ITERATIONS = 1000;
const SIMULATION_DURATION_HOURS = 72;

// Base hourly consumption rates
const BASE_WATER_CONSUMPTION_ML = 60; // Increased slightly for stress
const BASE_FOOD_CONSUMPTION_KCAL = 85; // Increased slightly for stress

// Type definitions for simulation inputs and outputs
export interface SimulationInput {
  // The facts here are now just a placeholder and not strictly typed to the old schema.
  // The simulation logic below is designed to be resilient to missing facts.
  facts: any; 
}

interface ResourceDepletionResult {
    depletionHours: number[]; // Array of depletion times from each simulation run
    medianHours: number;
    percentage: number; // The original percentage from facts
}

export interface SimulationResults {
    iterations: number;
    durationHours: number;
    survivalRate: number; // Percentage of simulations that succeeded
    avgSurvivalHours: number;
    mostCriticalResource: 'water' | 'food' | 'battery' | 'none';
    resourceDepletion: {
        water?: ResourceDepletionResult;
        food?: ResourceDepletionResult;
        deviceBattery?: ResourceDepletionResult;
    }
}

/**
 * Runs the Monte Carlo survival simulation.
 * @param {SimulationInput} input - The structured facts extracted by the AI.
 * @returns {SimulationResults} The aggregated results of the simulations.
 */
export function runSimulation(input: SimulationInput): SimulationResults {
  const { facts } = input;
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
    // Initialize resources for this iteration
    let currentWaterML = (facts.availableResources?.waterLiters ?? 0) * 1000;
    let currentFoodKcal = facts.availableResources?.foodCalories ?? 0;
    let currentBatteryPercent = facts.availableResources?.deviceBatteryPercent ?? 0;
    
    let runSucceeded = true;

    for (let hour = 1; hour <= SIMULATION_DURATION_HOURS; hour++) {
      // 1. Calculate Baseline Consumption for this hour
      let hourlyWaterConsumption = BASE_WATER_CONSUMPTION_ML;
      let hourlyFoodConsumption = BASE_FOOD_CONSUMPTION_KCAL;
      // Assume a slow, constant drain for battery (e.g., 1-3% per hour)
      let hourlyBatteryDrain = 1 + (Math.random() * 2);

      // 2. Apply Risk Modifiers
      const personCount = facts.persons?.count ?? 1;
      if (personCount > 1) {
        hourlyWaterConsumption *= (1 + (personCount - 1) * 0.5); // Less than linear increase
        hourlyFoodConsumption *= (1 + (personCount - 1) * 0.5);
      }
      
      if ((facts.environmentalConditions?.temperatureCelsius ?? 20) > 30) {
        hourlyWaterConsumption *= 1.4; // Hot weather increases water needs significantly
      }
      if ((facts.environmentalConditions?.temperatureCelsius ?? 20) < 10) {
        hourlyFoodConsumption *= 1.2; // Cold weather increases calorie needs
      }
      
      if (facts.persons?.injuries && facts.persons.injuries.length > 0) {
        hourlyWaterConsumption *= 1.3;
        hourlyFoodConsumption *= 1.1;
      }
      
      // 3. Introduce Randomness
      hourlyWaterConsumption *= (0.9 + Math.random() * 0.2); // +/- 10%
      hourlyFoodConsumption *= (0.9 + Math.random() * 0.2); // +/- 10%
      
      // 4. Deplete Resources
      if(hasWater) currentWaterML -= hourlyWaterConsumption;
      if(hasFood) currentFoodKcal -= hourlyFoodConsumption;
      if(hasDevice) currentBatteryPercent -= hourlyBatteryDrain;

      // 5. Check for Random Events (e.g., 2% chance of panic)
      if (Math.random() < 0.02) {
         if(hasWater) currentWaterML -= hourlyWaterConsumption; // Doubled consumption for 1 hour
         if(hasFood) currentFoodKcal -= hourlyFoodConsumption;
      }
      
      // 6. Check for Failure Conditions & record depletion time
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
    
    // If a resource was tracked and its depletion wasn't recorded, it means it lasted the whole duration
    if(hasWater && depletionTimes.water.length === i) depletionTimes.water.push(SIMULATION_DURATION_HOURS);
    if(hasFood && depletionTimes.food.length === i) depletionTimes.food.push(SIMULATION_DURATION_HOURS);
    if(hasDevice && depletionTimes.deviceBattery.length === i) depletionTimes.deviceBattery.push(SIMULATION_DURATION_HOURS);
    
    // A run is successful if ALL available resources lasted the full duration
    let runFailed = false;
    if (hasWater && (depletionTimes.water[i] ?? 0) < SIMULATION_DURATION_HOURS) runFailed = true;
    if (hasFood && (depletionTimes.food[i] ?? 0) < SIMULATION_DURATION_HOURS) runFailed = true;
    
    if(!runFailed) {
      successfulRuns++;
    }

    // Average survival hours is the minimum of all depletion times for this run
    const survivalHoursForRun = Math.min(
        depletionTimes.water[i] ?? SIMULATION_DURATION_HOURS,
        depletionTimes.food[i] ?? SIMULATION_DURATION_HOURS,
    );
    totalSurvivalHours += survivalHoursForRun;

  }

  // Final Calculations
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
    // Only consider battery critical if it's less critical than food/water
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
