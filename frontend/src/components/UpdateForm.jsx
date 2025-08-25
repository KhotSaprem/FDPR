import { useState } from 'react';

const UpdateForm = ({ onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    clientId: '',
    modelVersion: '',
    accuracy: '',
    loss: '',
    learningRate: '',
    batchSize: '',
    epochs: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Convert numeric fields
    const processedData = {
      ...formData,
      accuracy: parseFloat(formData.accuracy) || 0,
      loss: parseFloat(formData.loss) || 0,
      learningRate: parseFloat(formData.learningRate) || 0,
      batchSize: parseInt(formData.batchSize) || 0,
      epochs: parseInt(formData.epochs) || 0
    };

    onSubmit(processedData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            🏢 Organization ID
          </label>
          <input
            type="text"
            name="clientId"
            value={formData.clientId}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g., client_001"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            📦 Model Version
          </label>
          <input
            type="text"
            name="modelVersion"
            value={formData.modelVersion}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="e.g., v1.0.0"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            🎯 Accuracy Score
          </label>
          <input
            type="number"
            step="0.001"
            name="accuracy"
            value={formData.accuracy}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="e.g., 0.95"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            📉 Loss Value
          </label>
          <input
            type="number"
            step="0.001"
            name="loss"
            value={formData.loss}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="e.g., 0.05"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            ⚡ Learning Rate
          </label>
          <input
            type="number"
            step="0.0001"
            name="learningRate"
            value={formData.learningRate}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="e.g., 0.001"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            📊 Batch Size
          </label>
          <input
            type="number"
            name="batchSize"
            value={formData.batchSize}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="e.g., 32"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            🔄 Training Epochs
          </label>
          <input
            type="number"
            name="epochs"
            value={formData.epochs}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="e.g., 10"
          />
        </div>
      </div>

      <div className="pt-6">
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full text-lg py-4"
        >
          {isLoading ? '🔄 Processing...' : '🚀 Submit Model Update'}
        </button>
      </div>
    </form>
  );
};

export default UpdateForm;