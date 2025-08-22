module.exports = (sequelize, DataTypes) => {
  const ForumCategory = sequelize.define('ForumCategory', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    slug: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: true,
      comment: 'URL-friendly version of the name',
    },
    display_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Order in which categories should be displayed',
    },
    is_private: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'If true, only specific user roles can view this category',
    },
    allowed_roles: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
      comment: 'Roles that can access this category if is_private is true',
    },
    topic_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    post_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    last_post_id: {
      type: DataTypes.UUID,
      comment: 'ID of the most recent post in this category',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'forum_categories',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['slug'],
        unique: true,
      },
      {
        fields: ['display_order'],
      },
      {
        fields: ['course_id'],
      },
    ],
  });

  ForumCategory.associate = function(models) {
    // Category may belong to a course (optional)
    ForumCategory.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Category has many topics
    ForumCategory.hasMany(models.ForumTopic, {
      foreignKey: 'category_id',
      as: 'topics',
    });

    // Category was created by a user
    ForumCategory.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'creator',
    });

    // Last post in this category (if any)
    ForumCategory.belongsTo(models.ForumReply, {
      foreignKey: 'last_post_id',
      as: 'lastPost',
      constraints: false, // To prevent circular dependency
    });
  };

  // Instance method to generate URL-friendly slug
  ForumCategory.prototype.generateSlug = function() {
    return this.name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove non-word chars
      .replace(/\s+/g, '-')      // Replace spaces with -
      .replace(/--+/g, '-')      // Replace multiple - with single -
      .trim();
  };

  // Hook to generate slug before saving
  ForumCategory.beforeSave(async (category) => {
    if (category.changed('name') || !category.slug) {
      let slug = category.generateSlug();
      
      // Ensure slug is unique
      let count = 1;
      const baseSlug = slug;
      while (true) {
        const existing = await ForumCategory.findOne({ where: { slug } });
        if (!existing || existing.id === category.id) break;
        slug = `${baseSlug}-${++count}`;
      }
      
      category.slug = slug;
    }
  });

  // Hook to update counters when a topic is added/removed
  ForumCategory.afterSave(async (category) => {
    if (category.changed('is_active') && !category.is_active) {
      // If category is deactivated, deactivate all its topics and posts
      await models.ForumTopic.update(
        { is_active: false },
        { where: { category_id: category.id } }
      );
      
      await models.ForumReply.update(
        { is_active: false },
        { 
          where: {
            topic_id: {
              [models.Sequelize.Op.in]: models.Sequelize.literal(
                `(SELECT id FROM forum_topics WHERE category_id = '${category.id}')`
              )
            }
          }
        }
      );
    }
  });

  return ForumCategory;
};
