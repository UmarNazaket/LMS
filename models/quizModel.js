module.exports = (sequelize, DataTypes) => {
  const Quiz = sequelize.define('Quiz', {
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
    time_limit_minutes: {
      type: DataTypes.INTEGER,
      comment: 'Time limit in minutes (null for no time limit)',
    },
    max_attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: {
        min: 1,
      },
    },
    passing_score: {
      type: DataTypes.INTEGER,
      defaultValue: 70,
      validate: {
        min: 1,
        max: 100,
      },
      comment: 'Minimum score percentage required to pass',
    },
    is_published: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  }, {
    tableName: 'quizzes',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Quiz.associate = function(models) {
    // Quiz belongs to a course
    Quiz.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Quiz is associated with a unit (optional)
    Quiz.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });

    // Quiz has many questions (many-to-many through quiz_questions)
    Quiz.belongsToMany(models.Question, {
      through: 'quiz_questions',
      as: 'questions',
      foreignKey: 'quiz_id',
    });

    // Quiz has many attempts by students
    Quiz.hasMany(models.QuizAttempt, {
      foreignKey: 'quiz_id',
      as: 'attempts',
    });

    // Quiz was created by a user (teacher/admin)
    Quiz.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'creator',
    });
  };

  return Quiz;
};
