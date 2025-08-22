module.exports = (sequelize, DataTypes) => {
  const AssignmentSubmission = sequelize.define('AssignmentSubmission', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    submission_text: {
      type: DataTypes.TEXT,
      comment: 'Text submission for text-based assignments',
    },
    file_urls: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      comment: 'Array of file URLs for file uploads',
      defaultValue: [],
    },
    status: {
      type: DataTypes.ENUM('draft', 'submitted', 'graded', 'returned'),
      defaultValue: 'submitted',
    },
    points_earned: {
      type: DataTypes.INTEGER,
      validate: {
        min: 0,
      },
      comment: 'Points awarded for this submission',
    },
    feedback: {
      type: DataTypes.TEXT,
      comment: 'Instructor feedback on the submission',
    },
    graded_at: {
      type: DataTypes.DATE,
      comment: 'When the submission was graded',
    },
    submission_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  }, {
    tableName: 'assignment_submissions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['assignment_id', 'student_id'],
      },
    ],
  });

  AssignmentSubmission.associate = function(models) {
    // Submission is for a specific assignment
    AssignmentSubmission.belongsTo(models.Assignment, {
      foreignKey: 'assignment_id',
      as: 'assignment',
    });

    // Submission is by a specific student
    AssignmentSubmission.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });

    // Submission was graded by a user (teacher/admin)
    AssignmentSubmission.belongsTo(models.User, {
      foreignKey: 'graded_by',
      as: 'grader',
    });

    // Submission may be linked to a course
    AssignmentSubmission.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });
  };

  // Hook to update graded_at when status changes to graded
  AssignmentSubmission.beforeUpdate((submission) => {
    if (submission.changed('status') && submission.status === 'graded' && !submission.graded_at) {
      submission.graded_at = new Date();
    }
  });

  return AssignmentSubmission;
};
