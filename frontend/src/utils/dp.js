// Differential Privacy utilities using Laplace mechanism

/**
 * Generate Laplace noise for differential privacy
 * @param {number} scale - Scale parameter (sensitivity/epsilon)
 * @returns {number} - Laplace noise value
 */
export function generateLaplaceNoise(scale = 0.5) {
  // Generate uniform random number between -0.5 and 0.5
  const u = Math.random() - 0.5;
  
  // Apply inverse CDF of Laplace distribution
  const noise = -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
  
  return noise;
}

/**
 * Add Laplace noise to a numeric value
 * @param {number} value - Original value
 * @param {number} scale - Noise scale (default from env)
 * @returns {number} - Noisy value
 */
export function addLaplaceNoise(value, scale = null) {
  const noiseScale = scale || parseFloat(import.meta.env.VITE_DP_NOISE_SCALE) || 0.5;
  const noise = generateLaplaceNoise(noiseScale);
  return value + noise;
}

/**
 * Add differential privacy noise to model update object
 * @param {Object} update - Model update object with numeric values
 * @returns {Object} - Noisy update object
 */
export function addDifferentialPrivacy(update) {
  const noisyUpdate = { ...update };
  
  // Add noise to numeric fields
  Object.keys(noisyUpdate).forEach(key => {
    if (typeof noisyUpdate[key] === 'number') {
      noisyUpdate[key] = addLaplaceNoise(noisyUpdate[key]);
    }
  });
  
  // Add metadata about privacy
  noisyUpdate.privacyApplied = true;
  noisyUpdate.noiseScale = parseFloat(import.meta.env.VITE_DP_NOISE_SCALE) || 0.5;
  noisyUpdate.timestamp = Date.now();
  
  return noisyUpdate;
}