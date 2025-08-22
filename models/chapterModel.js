module.exports = (sequelize, DataTypes) => {
  const Chapter = sequelize.define('Chapter', {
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
    sort_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    is_published: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  }, {
    tableName: 'chapters',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Chapter.associate = function(models) {
    // Chapter belongs to a course
    Chapter.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Chapter has many units/lessons
    Chapter.hasMany(models.Unit, {
      foreignKey: 'chapter_id',
      as: 'units',
    });

    // Chapter has many student progress records
    Chapter.hasMany(models.StudentProgress, {
      foreignKey: 'chapter_id',
      as: 'studentProgress',
    });
  };

  return Chapter;
};
