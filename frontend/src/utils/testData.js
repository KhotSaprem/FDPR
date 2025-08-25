// Test data generator for demonstration purposes

export const generateSampleUpdate = (clientId = null) => {
  const clients = ['client_001', 'client_002', 'client_003', 'client_004', 'client_005'];
  const versions = ['v1.0.0', 'v1.1.0', 'v1.2.0', 'v2.0.0'];
  
  return {
    clientId: clientId || clients[Math.floor(Math.random() * clients.length)],
    modelVersion: versions[Math.floor(Math.random() * versions.length)],
    accuracy: 0.85 + Math.random() * 0.1, // 0.85 to 0.95
    loss: 0.01 + Math.random() * 0.09, // 0.01 to 0.10
    learningRate: 0.0001 + Math.random() * 0.0099, // 0.0001 to 0.01
    batchSize: [16, 32, 64, 128][Math.floor(Math.random() * 4)],
    epochs: 5 + Math.floor(Math.random() * 16) // 5 to 20
  };
};

export const generateMultipleSamples = (count = 5) => {
  return Array.from({ length: count }, () => generateSampleUpdate());
};

// Realistic federated learning scenarios
export const federatedScenarios = {
  medicalImaging: {
    clientId: 'hospital_001',
    modelVersion: 'v2.1.0',
    accuracy: 0.94,
    loss: 0.032,
    learningRate: 0.0005,
    batchSize: 16,
    epochs: 15
  },
  
  financialFraud: {
    clientId: 'bank_002',
    modelVersion: 'v1.5.2',
    accuracy: 0.89,
    loss: 0.067,
    learningRate: 0.001,
    batchSize: 64,
    epochs: 10
  },
  
  smartCity: {
    clientId: 'city_003',
    modelVersion: 'v3.0.0',
    accuracy: 0.91,
    loss: 0.045,
    learningRate: 0.0008,
    batchSize: 32,
    epochs: 12
  }
};