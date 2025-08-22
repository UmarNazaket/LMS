module.exports = (sequelize, DataTypes) => {
  const SystemSettings = sequelize.define('SystemSettings', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    setting_key: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      comment: 'Unique key for the setting',
    },
    value: {
      type: DataTypes.TEXT,
      comment: 'Value of the setting (stored as text, can be parsed based on type)',
    },
    type: {
      type: DataTypes.ENUM(
        'string', 'number', 'boolean', 'json', 'array', 'object', 'date'
      ),
      defaultValue: 'string',
      comment: 'Data type of the setting value',
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: 'Human-readable name of the setting',
    },
    description: {
      type: DataTypes.TEXT,
      comment: 'Description of what the setting does',
    },
    category: {
      type: DataTypes.STRING(100),
      defaultValue: 'general',
      comment: 'Category for grouping related settings',
    },
    options: {
      type: DataTypes.JSONB,
      comment: 'Available options for selection (for dropdowns, checkboxes, etc.)',
    },
    is_public: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether this setting can be exposed to the frontend',
    },
    is_encrypted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether the value should be encrypted in the database',
    },
    is_required: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether this setting is required to have a value',
    },
    validation: {
      type: DataTypes.JSONB,
      comment: 'Validation rules for the setting value',
    },
    min_value: {
      type: DataTypes.STRING(100),
      comment: 'Minimum allowed value (type-specific)',
    },
    max_value: {
      type: DataTypes.STRING(100),
      comment: 'Maximum allowed value (type-specific)',
    },
    default_value: {
      type: DataTypes.TEXT,
      comment: 'Default value if none is set',
    },
    group: {
      type: DataTypes.STRING(100),
      comment: 'Group for organizing related settings in the UI',
    },
    order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Display order within the category/group',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata about the setting',
    },
    updated_by: {
      type: DataTypes.UUID,
      comment: 'ID of the user who last updated this setting',
    },
  }, {
    tableName: 'system_settings',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['setting_key'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['is_public'],
      },
    ],
  });

  SystemSettings.associate = function(models) {
    // Setting may be updated by a user
    SystemSettings.belongsTo(models.User, {
      foreignKey: 'updated_by',
      as: 'updatedBy',
    });
  };

  // Convert value to the appropriate type
  SystemSettings.prototype.getValue = function() {
    if (this.value === null || this.value === undefined) {
      return this.default_value ? this.parseValue(this.default_value, this.type) : null;
    }
    return this.parseValue(this.value, this.type);
  };

  // Parse value based on type
  SystemSettings.parseValue = function(value, type) {
    if (value === null || value === undefined) return null;
    
    try {
      switch (type) {
        case 'number':
          return parseFloat(value) || 0;
        case 'boolean':
          return value === 'true' || value === true || value === 1 || value === '1';
        case 'json':
          return typeof value === 'string' ? JSON.parse(value) : value;
        case 'array':
          if (Array.isArray(value)) return value;
          return typeof value === 'string' ? JSON.parse(value) : [value];
        case 'object':
          if (typeof value === 'object' && value !== null) return value;
          return typeof value === 'string' ? JSON.parse(value) : {};
        case 'date':
          return value instanceof Date ? value : new Date(value);
        default:
          return value && value.toString ? value.toString() : '';
      }
    } catch (error) {
      console.error(`Error parsing setting value: ${error.message}`);
      return value;
    }
  };

  // Get a setting by key with caching support
  SystemSettings.get = async function(key, defaultValue = null) {
    try {
      const setting = await SystemSettings.findOne({
        where: { setting_key: key },
      });
      
      if (!setting) return defaultValue;
      return setting.getValue();
    } catch (error) {
      console.error(`Error getting setting ${key}:`, error);
      return defaultValue;
    }
  };

  // Get multiple settings by category or keys
  SystemSettings.getMultiple = async function({ category = null, keys = [], isPublic = false }) {
    const where = {};
    
    if (category) where.category = category;
    if (keys.length) where.setting_key = { [sequelize.Op.in]: keys };
    if (isPublic) where.is_public = true;
    
    const settings = await SystemSettings.findAll({ where });
    
    return settings.reduce((acc, setting) => ({
      ...acc,
      [setting.setting_key]: setting.getValue(),
    }), {});
  };

  // Set a setting value
  SystemSettings.set = async function(key, value, options = {}) {
    const { type = 'auto', userId = null, transaction = null } = options;
    
    // Determine the type if auto
    let valueType = type;
    if (type === 'auto') {
      if (value === null || value === undefined) valueType = 'string';
      else if (typeof value === 'boolean') valueType = 'boolean';
      else if (!isNaN(Number(value)) && value !== '') valueType = 'number';
      else if (Array.isArray(value)) valueType = 'array';
      else if (typeof value === 'object') valueType = 'object';
      else valueType = 'string';
    }
    
    // Stringify non-primitive values
    let stringValue;
    if (value === null || value === undefined) {
      stringValue = null;
    } else if (valueType === 'object' || valueType === 'array' || valueType === 'json') {
      stringValue = JSON.stringify(value);
    } else {
      stringValue = value.toString();
    }
    
    const [setting, created] = await SystemSettings.upsert({
      setting_key: key,
      value: stringValue,
      type: valueType,
      updated_by: userId,
    }, { transaction });
    
    return setting;
  };

  // Set multiple settings at once
  SystemSettings.bulkSet = async function(settings, options = {}) {
    const { transaction = null } = options;
    
    const results = [];
    for (const [key, value] of Object.entries(settings)) {
      const result = await SystemSettings.set(key, value, { ...options, transaction });
      results.push(result);
    }
    
    return results;
  };

  // Validate a setting value against its constraints
  SystemSettings.validate = function(setting, value) {
    if (!setting) return { valid: false, error: 'Setting not found' };
    
    const parsedValue = this.parseValue(value, setting.type);
    
    // Check required
    if (setting.is_required && (parsedValue === null || parsedValue === undefined || parsedValue === '')) {
      return { valid: false, error: `${setting.name} is required` };
    }
    
    // Type-specific validation
    if (setting.type === 'number') {
      if (isNaN(parsedValue)) {
        return { valid: false, error: `${setting.name} must be a valid number` };
      }
      
      if (setting.min_value !== null && parsedValue < parseFloat(setting.min_value)) {
        return { 
          valid: false, 
          error: `${setting.name} must be at least ${setting.min_value}` 
        };
      }
      
      if (setting.max_value !== null && parsedValue > parseFloat(setting.max_value)) {
        return { 
          valid: false, 
          error: `${setting.name} cannot exceed ${setting.max_value}` 
        };
      }
    }
    
    // Check against options if provided
    if (setting.options && Array.isArray(setting.options)) {
      const validOptions = setting.options.map(opt => 
        typeof opt === 'object' ? opt.value : opt
      );
      
      if (!validOptions.includes(parsedValue)) {
        return { 
          valid: false, 
          error: `${setting.name} must be one of: ${validOptions.join(', ')}` 
        };
      }
    }
    
    // Custom validation function if provided
    if (setting.validation && typeof setting.validation === 'function') {
      const validationResult = setting.validation(parsedValue);
      if (validationResult !== true) {
        return { 
          valid: false, 
          error: validationResult || `Invalid value for ${setting.name}` 
        };
      }
    }
    
    return { valid: true, value: parsedValue };
  };

  // Export settings for frontend
  SystemSettings.exportForFrontend = async function() {
    const settings = await SystemSettings.findAll({
      where: { is_public: true },
      attributes: ['setting_key', 'value', 'type', 'default_value'],
      raw: true,
    });
    
    return settings.reduce((acc, setting) => ({
      ...acc,
      [setting.setting_key]: this.parseValue(
        setting.value !== null ? setting.value : setting.default_value, 
        setting.type
      ),
    }), {});
  };

  // Initialize default settings if they don't exist
  SystemSettings.initializeDefaults = async function(defaultSettings = []) {
    const results = [];
    
    for (const defaultSetting of defaultSettings) {
      const [setting, created] = await SystemSettings.findOrCreate({
        where: { setting_key: defaultSetting.key },
        defaults: {
          ...defaultSetting,
          name: defaultSetting.name || defaultSetting.key,
          value: defaultSetting.value !== undefined ? defaultSetting.value : null,
        },
      });
      
      results.push({ setting, created });
    }
    
    return results;
  };

  return SystemSettings;
};
