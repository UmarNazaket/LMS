module.exports = (sequelize, DataTypes) => {
  const Tag = sequelize.define('Tag', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    slug: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
  }, {
    tableName: 'tags',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Tag.associate = function(models) {
    // Many-to-many relationship with courses through course_tags
    Tag.belongsToMany(models.Course, {
      through: 'course_tags',
      as: 'courses',
      foreignKey: 'tag_id',
    });
  };

  return Tag;
};
