module.exports = (sequelize, DataTypes) => {
  const CourseMaterial = sequelize.define('CourseMaterial', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    file_url: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    file_type: {
      type: DataTypes.STRING(50),
    },
    file_size: {
      type: DataTypes.BIGINT,
    },
    is_downloadable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'course_materials',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  CourseMaterial.associate = function(models) {
    // Course material belongs to a course
    CourseMaterial.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Course material may belong to a unit (optional)
    CourseMaterial.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });
  };

  return CourseMaterial;
};
