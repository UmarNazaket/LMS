module.exports = (sequelize, DataTypes) => {
  const Assignment = sequelize.define('Assignment', {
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
    instructions: {
      type: DataTypes.TEXT,
    },
    assignment_type: {
      type: DataTypes.ENUM('text', 'file_upload', 'mixed'),
      allowNull: false,
      defaultValue: 'file_upload',
    },
    max_points: {
      type: DataTypes.INTEGER,
      defaultValue: 100,
      validate: {
        min: 1,
      },
    },
    due_date: {
      type: DataTypes.DATE,
    },
    allow_late_submission: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    is_published: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  }, {
    tableName: 'assignments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Assignment.associate = function(models) {
    // Assignment belongs to a course
    Assignment.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Assignment is associated with a unit (optional)
    Assignment.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });

    // Assignment was created by a user (teacher/admin)
    Assignment.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'creator',
    });

    // Assignment has many submissions from students
    Assignment.hasMany(models.AssignmentSubmission, {
      foreignKey: 'assignment_id',
      as: 'submissions',
    });
  };

  return Assignment;
};
