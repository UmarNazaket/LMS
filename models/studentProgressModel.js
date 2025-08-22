module.exports = (sequelize, DataTypes) => {
  const StudentProgress = sequelize.define('StudentProgress', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    time_spent_minutes: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    completion_percentage: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100,
      },
    },
    is_completed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    last_accessed: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    completed_at: {
      type: DataTypes.DATE,
    },
  }, {
    tableName: 'student_progress',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['student_id', 'unit_id'],
      },
    ],
  });

  StudentProgress.associate = function(models) {
    // Progress is associated with a student (User)
    StudentProgress.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });

    // Progress is associated with a course
    StudentProgress.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Progress is associated with a unit
    StudentProgress.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });

    // Progress is associated with a chapter
    StudentProgress.belongsTo(models.Chapter, {
      foreignKey: 'chapter_id',
      as: 'chapter',
    });

    // Progress is associated with an enrollment
    StudentProgress.belongsTo(models.Enrollment, {
      foreignKey: 'enrollment_id',
      as: 'enrollment',
    });
  };

  // Hook to update completion timestamp when progress is marked as completed
  StudentProgress.beforeUpdate((progress) => {
    if (progress.changed('is_completed') && progress.is_completed && !progress.completed_at) {
      progress.completed_at = new Date();
    }
  });

  return StudentProgress;
};
