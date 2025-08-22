module.exports = (sequelize, DataTypes) => {
  const QuestionOption = sequelize.define('QuestionOption', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    option_text: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    is_correct: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    sort_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  }, {
    tableName: 'question_options',
    timestamps: false,
  });

  QuestionOption.associate = function(models) {
    // Option belongs to a question
    QuestionOption.belongsTo(models.Question, {
      foreignKey: 'question_id',
      as: 'question',
      onDelete: 'CASCADE',
    });

    // Option is referenced by student answers
    QuestionOption.hasMany(models.StudentAnswer, {
      foreignKey: 'selected_option_id',
      as: 'selectedInAnswers',
    });
  };

  return QuestionOption;
};
