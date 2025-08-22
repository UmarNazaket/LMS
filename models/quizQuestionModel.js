module.exports = (sequelize, DataTypes) => {
  const QuizQuestion = sequelize.define('QuizQuestion', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sort_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Order of the question in the quiz',
    },
    points: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: {
        min: 1,
      },
      comment: 'Points awarded for this specific question in the quiz',
    },
  }, {
    tableName: 'quiz_questions',
    timestamps: false,
  });

  QuizQuestion.associate = function(models) {
    // QuizQuestion belongs to a quiz
    QuizQuestion.belongsTo(models.Quiz, {
      foreignKey: 'quiz_id',
      as: 'quiz',
      onDelete: 'CASCADE',
    });

    // QuizQuestion belongs to a question
    QuizQuestion.belongsTo(models.Question, {
      foreignKey: 'question_id',
      as: 'question',
      onDelete: 'CASCADE',
    });
  };

  return QuizQuestion;
};
