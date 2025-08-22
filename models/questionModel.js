module.exports = (sequelize, DataTypes) => {
  const Question = sequelize.define('Question', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    question_text: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    question_type: {
      type: DataTypes.ENUM('mcq', 'true_false', 'short_answer', 'essay'),
      allowNull: false,
    },
    explanation_text: {
      type: DataTypes.TEXT,
    },
    explanation_video_url: {
      type: DataTypes.TEXT,
    },
    points: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: {
        min: 1,
      },
    },
    difficulty_level: {
      type: DataTypes.ENUM('easy', 'medium', 'hard'),
      defaultValue: 'medium',
    },
  }, {
    tableName: 'questions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Question.associate = function(models) {
    // Question belongs to a course
    Question.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Question was created by a user (teacher/admin)
    Question.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'creator',
    });

    // Question has many options (for MCQ and true/false questions)
    Question.hasMany(models.QuestionOption, {
      foreignKey: 'question_id',
      as: 'options',
    });

    // Question is used in many quizzes (many-to-many through quiz_questions)
    Question.belongsToMany(models.Quiz, {
      through: 'quiz_questions',
      as: 'quizzes',
      foreignKey: 'question_id',
    });

    // Question has many student answers
    Question.hasMany(models.StudentAnswer, {
      foreignKey: 'question_id',
      as: 'studentAnswers',
    });
  };

  return Question;
};
