module.exports = (sequelize, DataTypes) => {
  const QuizAttempt = sequelize.define('QuizAttempt', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    attempt_number: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: {
        min: 1,
      },
    },
    score: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
      },
      comment: 'Points scored in the attempt',
    },
    max_score: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
      },
      comment: 'Maximum possible score for the quiz',
    },
    percentage: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100,
      },
      comment: 'Score as a percentage of max_score',
    },
    time_taken_minutes: {
      type: DataTypes.INTEGER,
      comment: 'Time taken to complete the quiz in minutes',
    },
    status: {
      type: DataTypes.ENUM('in_progress', 'completed', 'abandoned'),
      defaultValue: 'in_progress',
    },
    started_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    completed_at: {
      type: DataTypes.DATE,
    },
  }, {
    tableName: 'quiz_attempts',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['quiz_id', 'student_id', 'attempt_number'],
      },
    ],
  });

  QuizAttempt.associate = function(models) {
    // Quiz attempt belongs to a quiz
    QuizAttempt.belongsTo(models.Quiz, {
      foreignKey: 'quiz_id',
      as: 'quiz',
    });

    // Quiz attempt is associated with a student (User)
    QuizAttempt.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });

    // Quiz attempt has many student answers
    QuizAttempt.hasMany(models.StudentAnswer, {
      foreignKey: 'quiz_attempt_id',
      as: 'answers',
    });
  };

  // Hook to update completed_at when status changes to completed
  QuizAttempt.beforeUpdate((attempt) => {
    if (attempt.changed('status') && attempt.status === 'completed' && !attempt.completed_at) {
      attempt.completed_at = new Date();
    }
  });

  return QuizAttempt;
};
