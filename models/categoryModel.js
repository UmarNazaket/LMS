module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define('Category', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    slug: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'categories',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Category.associate = function(models) {
    // Self-referential relationship for parent-child categories
    Category.belongsTo(models.Category, {
      as: 'parent',
      foreignKey: 'parent_id',
    });
    
    Category.hasMany(models.Category, {
      as: 'children',
      foreignKey: 'parent_id',
    });

    // Category has many courses
    Category.hasMany(models.Course, {
      foreignKey: 'category_id',
      as: 'courses',
    });
  };

  return Category;
};
