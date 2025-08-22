module.exports = (sequelize, DataTypes) => {
  const ForumReply = sequelize.define('ForumReply', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    is_first_post: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'True if this is the first post in a topic',
    },
    ip_address: {
      type: DataTypes.STRING(45),
      comment: 'IP address of the poster',
    },
    user_agent: {
      type: DataTypes.TEXT,
      comment: 'User agent of the poster\'s browser',
    },
    is_edited: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    edited_at: {
      type: DataTypes.DATE,
      comment: 'When the reply was last edited',
    },
    edit_reason: {
      type: DataTypes.STRING(255),
      comment: 'Reason for editing (if any)',
    },
    edited_by: {
      type: DataTypes.UUID,
      comment: 'ID of the user who edited this post',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'forum_replies',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['topic_id', 'created_at'],
      },
      {
        fields: ['user_id'],
      },
    ],
  });

  ForumReply.associate = function(models) {
    // Reply belongs to a topic
    ForumReply.belongsTo(models.ForumTopic, {
      foreignKey: 'topic_id',
      as: 'topic',
    });

    // Reply is created by a user
    ForumReply.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'author',
    });

    // User who edited this reply (if any)
    ForumReply.belongsTo(models.User, {
      foreignKey: 'edited_by',
      as: 'editor',
    });

    // Reply may be a reply to another reply
    ForumReply.belongsTo(models.ForumReply, {
      foreignKey: 'parent_reply_id',
      as: 'parentReply',
    });

    // Reply may have child replies
    ForumReply.hasMany(models.ForumReply, {
      foreignKey: 'parent_reply_id',
      as: 'replies',
    });
  };

  // Hook to update topic and category counters after a reply is created
  ForumReply.afterCreate(async (reply) => {
    const { topic_id, is_first_post } = reply;
    
    // Don't update counters for the first post of a topic
    if (is_first_post) return;
    
    const topic = await reply.getTopic({
      include: [{
        model: models.ForumCategory,
        as: 'category',
      }],
    });
    
    if (topic) {
      // Update topic's reply count and last reply info
      await topic.update({
        reply_count: await models.ForumReply.count({
          where: { 
            topic_id,
            is_first_post: false,
            is_active: true 
          }
        }),
        last_reply_id: reply.id,
        last_reply_at: reply.created_at,
        last_reply_by: reply.user_id,
        updated_at: new Date(),
      });
      
      // Update category's post count and last post info
      if (topic.category) {
        await models.ForumCategory.update({
          post_count: await models.ForumReply.count({
            where: { 
              topic_id: { [models.Sequelize.Op.in]: models.Sequelize.literal(
                `(SELECT id FROM forum_topics WHERE category_id = '${topic.category_id}')`
              )},
              is_active: true
            }
          }),
          last_post_id: reply.id,
          updated_at: new Date(),
        }, {
          where: { id: topic.category_id },
        });
      }
    }
  });

  // Hook to update topic and category counters after a reply is updated
  ForumReply.afterUpdate(async (reply) => {
    if (reply.changed('is_active')) {
      const { topic_id } = reply;
      const topic = await reply.getTopic({
        include: [{
          model: models.ForumCategory,
          as: 'category',
        }],
      });
      
      if (topic) {
        // Update topic's reply count
        const replyCount = await models.ForumReply.count({
          where: { 
            topic_id,
            is_first_post: false,
            is_active: true 
          }
        });
        
        // If this was the last reply, find the new last reply
        let lastReply = null;
        if (topic.last_reply_id === reply.id && !reply.is_active) {
          lastReply = await models.ForumReply.findOne({
            where: { 
              topic_id,
              is_first_post: false,
              is_active: true,
              id: { [models.Sequelize.Op.ne]: reply.id }
            },
            order: [['created_at', 'DESC']],
          });
        }
        
        // Update topic
        await topic.update({
          reply_count: replyCount,
          last_reply_id: lastReply ? lastReply.id : null,
          last_reply_at: lastReply ? lastReply.created_at : null,
          last_reply_by: lastReply ? lastReply.user_id : null,
          updated_at: new Date(),
        });
        
        // Update category's post count
        if (topic.category) {
          await models.ForumCategory.update({
            post_count: await models.ForumReply.count({
              where: { 
                topic_id: { [models.Sequelize.Op.in]: models.Sequelize.literal(
                  `(SELECT id FROM forum_topics WHERE category_id = '${topic.category_id}')`
                )},
                is_active: true
              }
            }),
            last_post_id: lastReply ? lastReply.id : topic.last_reply_id,
            updated_at: new Date(),
          }, {
            where: { id: topic.category_id },
          });
        }
      }
    }
  });

  return ForumReply;
};
