import CryptoJS from 'crypto-js';

/**
 * Generate SHA256 hash of an object or string
 * @param {Object|string} data - Data to hash
 * @returns {string} - SHA256 hash in hex format
 */
export function generateSHA256Hash(data) {
  let dataString;
  
  if (typeof data === 'string') {
    dataString = data;
  } else {
    // Convert object to deterministic JSON string
    dataString = JSON.stringify(data, Object.keys(data).sort());
  }
  
  return CryptoJS.SHA256(dataString).toString(CryptoJS.enc.Hex);
}

/**
 * Generate hash for model update
 * @param {Object} update - Model update object
 * @returns {string} - SHA256 hash
 */
export function hashModelUpdate(update) {
  // Create a clean copy without metadata for consistent hashing
  const cleanUpdate = { ...update };
  delete cleanUpdate.id;
  delete cleanUpdate.timestamp;
  delete cleanUpdate.privacyApplied;
  delete cleanUpdate.noiseScale;
  
  return generateSHA256Hash(cleanUpdate);
}

/**
 * Verify hash matches data
 * @param {Object|string} data - Original data
 * @param {string} hash - Hash to verify against
 * @returns {boolean} - True if hash matches
 */
export function verifyHash(data, hash) {
  const computedHash = generateSHA256Hash(data);
  return computedHash === hash;
}