// Data Input and Processing Utilities
// Handles various data formats, validation, and privacy-aware processing

export class DataInputProcessor {
  constructor() {
    this.supportedFormats = ['json', 'csv', 'excel'];
    this.dataValidationRules = {
      minRows: 10,
      maxRows: 100000,
      minFeatures: 1,
      maxFeatures: 1000,
      requiredColumns: ['target']
    };
  }

  /**
   * Process uploaded file data
   */
  async processFileUpload(file) {
    try {
      const fileType = this.getFileType(file.name);
      
      switch (fileType) {
        case 'json':
          return await this.processJSONFile(file);
        case 'csv':
          return await this.processCSVFile(file);
        case 'excel':
          return await this.processExcelFile(file);
        default:
          throw new Error(`Unsupported file format: ${fileType}`);
      }
    } catch (error) {
      console.error('Error processing file:', error);
      throw error;
    }
  }

  /**
   * Process JSON file
   */
  async processJSONFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          const processedData = this.processData(data);
          resolve(processedData);
        } catch (error) {
          reject(new Error('Invalid JSON format'));
        }
      };
      
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsText(file);
    });
  }

  /**
   * Process CSV file
   */
  async processCSVFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const csvText = e.target.result;
          const data = this.parseCSV(csvText);
          const processedData = this.processData(data);
          resolve(processedData);
        } catch (error) {
          reject(new Error('Error parsing CSV file'));
        }
      };
      
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsText(file);
    });
  }

  /**
   * Process Excel file (basic implementation)
   */
  async processExcelFile(file) {
    // For now, we'll convert Excel to CSV format
    // In a production environment, you might want to use a library like SheetJS
    throw new Error('Excel processing not yet implemented. Please convert to CSV or JSON format.');
  }

  /**
   * Parse CSV text to array of objects
   */
  parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV must have at least a header row and one data row');
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      if (values.length === headers.length) {
        const row = {};
        headers.forEach((header, index) => {
          const value = values[index];
          // Try to convert to number if possible
          const numValue = parseFloat(value);
          row[header] = isNaN(numValue) ? value : numValue;
        });
        data.push(row);
      }
    }

    return data;
  }

  /**
   * Process and validate data
   */
  processData(rawData) {
    // Validate data format
    const validation = this.validateData(rawData);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Clean and normalize data
    const cleanedData = this.cleanData(rawData);
    
    // Split into training and validation sets
    const splitData = this.splitData(cleanedData);
    
    return {
      trainingData: splitData.training,
      validationData: splitData.validation,
      metadata: {
        totalRows: rawData.length,
        features: validation.columns.filter(col => col !== 'target'),
        targetColumn: 'target',
        dataTypes: this.inferDataTypes(rawData),
        statistics: this.calculateStatistics(rawData)
      }
    };
  }

  /**
   * Validate data format and structure
   */
  validateData(data) {
    if (!Array.isArray(data) || data.length === 0) {
      return { valid: false, error: 'Data must be a non-empty array' };
    }

    if (data.length < this.dataValidationRules.minRows) {
      return { valid: false, error: `Data must have at least ${this.dataValidationRules.minRows} rows` };
    }

    if (data.length > this.dataValidationRules.maxRows) {
      return { valid: false, error: `Data cannot exceed ${this.dataValidationRules.maxRows} rows` };
    }

    const firstRow = data[0];
    if (typeof firstRow !== 'object' || firstRow === null) {
      return { valid: false, error: 'Each data row must be an object' };
    }

    const columns = Object.keys(firstRow);
    if (columns.length < this.dataValidationRules.minFeatures + 1) { // +1 for target
      return { valid: false, error: 'Data must have at least one feature column plus target column' };
    }

    if (columns.length > this.dataValidationRules.maxFeatures + 1) {
      return { valid: false, error: `Data cannot exceed ${this.dataValidationRules.maxFeatures} feature columns` };
    }

    // Check if target column exists
    if (!columns.includes('target')) {
      return { valid: false, error: 'Data must include a "target" column' };
    }

    return { valid: true, columns };
  }

  /**
   * Clean and normalize data
   */
  cleanData(data) {
    return data.map(row => {
      const cleanedRow = {};
      
      Object.keys(row).forEach(key => {
        let value = row[key];
        
        // Handle missing values
        if (value === null || value === undefined || value === '') {
          if (key === 'target') {
            // For target column, we might want to skip rows with missing targets
            return;
          } else {
            // For features, we can use mean or median, but for now we'll use 0
            value = 0;
          }
        }
        
        // Convert to number if possible
        if (typeof value === 'string') {
          const numValue = parseFloat(value);
          if (!isNaN(numValue)) {
            value = numValue;
          }
        }
        
        cleanedRow[key] = value;
      });
      
      // Only include rows with valid target values
      if (cleanedRow.target !== undefined) {
        return cleanedRow;
      }
      
      return null;
    }).filter(row => row !== null); // Remove rows with missing targets
  }

  /**
   * Split data into training and validation sets
   */
  splitData(data, trainingRatio = 0.8) {
    const shuffled = [...data].sort(() => Math.random() - 0.5);
    const splitIndex = Math.floor(data.length * trainingRatio);
    
    return {
      training: shuffled.slice(0, splitIndex),
      validation: shuffled.slice(splitIndex)
    };
  }

  /**
   * Infer data types from values
   */
  inferDataTypes(data) {
    if (data.length === 0) return {};
    
    const firstRow = data[0];
    const types = {};
    
    Object.keys(firstRow).forEach(key => {
      const values = data.map(row => row[key]).filter(v => v !== null && v !== undefined);
      
      if (values.length === 0) {
        types[key] = 'unknown';
        return;
      }
      
      const sampleValues = values.slice(0, Math.min(100, values.length));
      const allNumbers = sampleValues.every(v => typeof v === 'number' && !isNaN(v));
      const allStrings = sampleValues.every(v => typeof v === 'string');
      
      if (allNumbers) {
        types[key] = 'numeric';
      } else if (allStrings) {
        types[key] = 'categorical';
      } else {
        types[key] = 'mixed';
      }
    });
    
    return types;
  }

  /**
   * Calculate basic statistics for numeric columns
   */
  calculateStatistics(data) {
    if (data.length === 0) return {};
    
    const firstRow = data[0];
    const stats = {};
    
    Object.keys(firstRow).forEach(key => {
      const values = data.map(row => row[key]).filter(v => typeof v === 'number' && !isNaN(v));
      
      if (values.length > 0) {
        const sum = values.reduce((acc, val) => acc + val, 0);
        const mean = sum / values.length;
        const sorted = values.sort((a, b) => a - b);
        const median = sorted.length % 2 === 0 
          ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
          : sorted[Math.floor(sorted.length / 2)];
        
        stats[key] = {
          count: values.length,
          mean: mean,
          median: median,
          min: sorted[0],
          max: sorted[sorted.length - 1],
          range: sorted[sorted.length - 1] - sorted[0]
        };
      }
    });
    
    return stats;
  }

  /**
   * Get file type from filename
   */
  getFileType(filename) {
    const extension = filename.split('.').pop().toLowerCase();
    
    switch (extension) {
      case 'json':
        return 'json';
      case 'csv':
        return 'csv';
      case 'xlsx':
      case 'xls':
        return 'excel';
      default:
        return 'unknown';
    }
  }

  /**
   * Generate sample data for testing
   */
  generateSampleData(type = 'classification', rows = 100, features = 3) {
    const data = [];
    
    for (let i = 0; i < rows; i++) {
      const row = { id: i };
      
      // Generate features
      for (let j = 1; j <= features; j++) {
        row[`feature${j}`] = Math.random() * 10;
      }
      
      // Generate target based on type
      if (type === 'classification') {
        row.target = Math.random() > 0.5 ? 1 : 0;
      } else if (type === 'regression') {
        // Simple linear relationship for demo
        row.target = row.feature1 * 0.5 + row.feature2 * 0.3 + row.feature3 * 0.2 + (Math.random() - 0.5) * 2;
      }
      
      data.push(row);
    }
    
    return data;
  }

  /**
   * Export data to various formats
   */
  exportData(data, format = 'json', filename = 'exported_data') {
    switch (format) {
      case 'json':
        return this.exportToJSON(data, filename);
      case 'csv':
        return this.exportToCSV(data, filename);
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  exportToJSON(data, filename) {
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
  }

  exportToCSV(data, filename) {
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header]}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    
    URL.revokeObjectURL(url);
  }
}

// Create singleton instance
export const dataInputProcessor = new DataInputProcessor();

// Export utility functions
export const dataUtils = {
  /**
   * Quick validation function
   */
  isValidData(data) {
    return dataInputProcessor.validateData(data).valid;
  },

  /**
   * Quick data processing function
   */
  processData(data) {
    return dataInputProcessor.processData(data);
  },

  /**
   * Generate sample data
   */
  generateSampleData(type, rows, features) {
    return dataInputProcessor.generateSampleData(type, rows, features);
  }
};

export default dataInputProcessor;
