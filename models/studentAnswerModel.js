module.exports = (sequelize, DataTypes) => {
  const StudentAnswer = sequelize.define('StudentAnswer', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    answer_text: {
      type: DataTypes.TEXT,
      comment: 'For short_answer or essay type questions',
    },
    is_correct: {
      type: DataTypes.BOOLEAN,
      comment: 'Whether the answer is correct (for auto-graded questions)',
    },
    points_earned: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
      },
      comment: 'Points earned for this answer',
    },
    answered_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  }, {
    tableName: 'student_answers',
    timestamps: false,
  });

  StudentAnswer.associate = function(models) {
    // Student answer is part of a quiz attempt
    StudentAnswer.belongsTo(models.QuizAttempt, {
      foreignKey: 'quiz_attempt_id',
      as: 'quizAttempt',
      onDelete: 'CASCADE',
    });

    // Student answer is for a specific question
    StudentAnswer.belongsTo(models.Question, {
      foreignKey: 'question_id',
      as: 'question',
    });

    // Student answer may have a selected option (for MCQ/true-false)
    StudentAnswer.belongsTo(models.QuestionOption, {
      foreignKey: 'selected_option_id',
      as: 'selectedOption',
    });
  };

  return StudentAnswer;
};
