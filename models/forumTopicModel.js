module.exports = (sequelize, DataTypes) => {
  const ForumTopic = sequelize.define('ForumTopic', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(260),
      allowNull: false,
      unique: true,
      comment: 'URL-friendly version of the title',
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    is_pinned: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Pinned topics appear at the top of the category',
    },
    is_locked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Locked topics cannot be replied to',
    },
    is_announcement: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Announcements have special styling and visibility',
    },
    view_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    reply_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    last_reply_at: {
      type: DataTypes.DATE,
      comment: 'When the last reply was posted',
    },
    last_reply_by: {
      type: DataTypes.UUID,
      comment: 'ID of the user who made the last reply',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'forum_topics',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['slug'],
        unique: true,
      },
      {
        fields: ['category_id', 'is_pinned', 'last_reply_at'],
      },
      {
        fields: ['user_id'],
      },
      {
        fields: ['course_id'],
      },
    ],
  });

  ForumTopic.associate = function(models) {
    // Topic belongs to a category
    ForumTopic.belongsTo(models.ForumCategory, {
      foreignKey: 'category_id',
      as: 'category',
    });

    // Topic is created by a user
    ForumTopic.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'author',
    });

    // Topic may belong to a course (optional)
    ForumTopic.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Topic has many replies
    ForumTopic.hasMany(models.ForumReply, {
      foreignKey: 'topic_id',
      as: 'replies',
    });

    // Last reply in this topic (if any)
    ForumTopic.belongsTo(models.ForumReply, {
      foreignKey: 'last_reply_id',
      as: 'lastReply',
      constraints: false, // To prevent circular dependency
    });

    // User who made the last reply
    ForumTopic.belongsTo(models.User, {
      foreignKey: 'last_reply_by',
      as: 'lastReplier',
    });
  };

  // Instance method to generate URL-friendly slug
  ForumTopic.prototype.generateSlug = function() {
    return this.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove non-word chars
      .replace(/\s+/g, '-')      // Replace spaces with -
      .replace(/--+/g, '-')      // Replace multiple - with single -
      .trim();
  };

  // Hook to generate slug before saving
  ForumTopic.beforeSave(async (topic) => {
    if (topic.changed('title') || !topic.slug) {
      let slug = topic.generateSlug();
      
      // Ensure slug is unique within the category
      let count = 1;
      const baseSlug = slug;
      while (true) {
        const existing = await ForumTopic.findOne({ 
          where: { 
            slug,
            category_id: topic.category_id 
          } 
        });
        if (!existing || existing.id === topic.id) break;
        slug = `${baseSlug}-${++count}`;
      }
      
      topic.slug = slug;
    }
  });

  // Hook to update counters after a reply is added/removed
  ForumTopic.afterSave(async (topic) => {
    if (topic.changed('is_active') && !topic.is_active) {
      // If topic is deactivated, deactivate all its replies
      await models.ForumReply.update(
        { is_active: false },
        { where: { topic_id: topic.id } }
      );
    }

    // Update category's last post if this is the most recent topic
    if (topic.changed('last_reply_at') && topic.last_reply_at) {
      const category = await models.ForumCategory.findByPk(topic.category_id);
      if (category) {
        const lastTopic = await models.ForumTopic.findOne({
          where: { 
            category_id: topic.category_id,
            is_active: true,
            last_reply_at: { [models.Sequelize.Op.ne]: null }
          },
          order: [['last_reply_at', 'DESC']]
        });

        if (lastTopic) {
          await category.update({
            last_post_id: lastTopic.last_reply_id,
            updated_at: new Date()
          });
        }
      }
    }
  });

  return ForumTopic;
};
