module.exports = (sequelize, DataTypes) => {
  const Unit = sequelize.define('Unit', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    content_type: {
      type: DataTypes.ENUM('video', 'pdf', 'scorm', 'text', 'quiz', 'assignment'),
      allowNull: false,
    },
    content_url: {
      type: DataTypes.TEXT,
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
    },
    sort_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    is_published: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    is_downloadable: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  }, {
    tableName: 'units',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Unit.associate = function(models) {
    // Unit belongs to a chapter
    Unit.belongsTo(models.Chapter, {
      foreignKey: 'chapter_id',
      as: 'chapter',
    });

    // Unit has many course materials
    Unit.hasMany(models.CourseMaterial, {
      foreignKey: 'unit_id',
      as: 'materials',
    });

    // Unit has one quiz (if content_type is 'quiz')
    Unit.hasOne(models.Quiz, {
      foreignKey: 'unit_id',
      as: 'quiz',
    });

    // Unit has one assignment (if content_type is 'assignment')
    Unit.hasOne(models.Assignment, {
      foreignKey: 'unit_id',
      as: 'assignment',
    });

    // Unit has many student progress records
    Unit.hasMany(models.StudentProgress, {
      foreignKey: 'unit_id',
      as: 'studentProgress',
    });

    // Unit has many content access logs
    Unit.hasMany(models.ContentAccessLog, {
      foreignKey: 'unit_id',
      as: 'accessLogs',
    });
  };

  return Unit;
};
