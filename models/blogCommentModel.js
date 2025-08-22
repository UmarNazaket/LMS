module.exports = (sequelize, DataTypes) => {
  const BlogComment = sequelize.define('BlogComment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    author_name: {
      type: DataTypes.STRING(100),
      comment: 'For guest comments (if user_id is null)',
    },
    author_email: {
      type: DataTypes.STRING(255),
      comment: 'For guest comments (if user_id is null)',
    },
    author_website: {
      type: DataTypes.STRING(255),
      comment: 'For guest comments (if user_id is null)',
    },
    author_ip: {
      type: DataTypes.STRING(45),
      comment: 'IP address of the commenter',
    },
    user_agent: {
      type: DataTypes.TEXT,
      comment: 'User agent of the commenter\'s browser',
    },
    is_approved: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether the comment has been approved by a moderator',
    },
    is_spam: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    karma: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Voting/like system for comments',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata (e.g., user roles, flags)',
    },
  }, {
    tableName: 'blog_comments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['post_id', 'is_approved', 'created_at'],
      },
      {
        fields: ['user_id', 'created_at'],
      },
      {
        fields: ['parent_id'],
      },
    ],
  });

  BlogComment.associate = function(models) {
    // Comment belongs to a blog post
    BlogComment.belongsTo(models.BlogPost, {
      foreignKey: 'post_id',
      as: 'post',
    });

    // Comment is written by a user (optional, for guest comments)
    BlogComment.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'author',
    });

    // Comment can be a reply to another comment
    BlogComment.belongsTo(models.BlogComment, {
      foreignKey: 'parent_id',
      as: 'parent',
    });

    // Comment can have replies
    BlogComment.hasMany(models.BlogComment, {
      foreignKey: 'parent_id',
      as: 'replies',
    });

    // Comment can be liked by users (many-to-many)
    BlogComment.belongsToMany(models.User, {
      through: 'blog_comment_likes',
      as: 'likedBy',
      foreignKey: 'comment_id',
      otherKey: 'user_id',
    });
  };

  // Hook to update comment count on the associated post
  BlogComment.afterSave(async (comment) => {
    if (comment.changed('is_approved') || comment.changed('is_active')) {
      const post = await comment.getPost();
      if (post) {
        const commentCount = await models.BlogComment.count({
          where: { 
            post_id: post.id,
            is_approved: true,
            is_active: true,
          }
        });
        
        await post.update({
          comment_count: commentCount,
        }, {
          silent: true, // Prevent infinite loop
        });
      }
    }
  });

  // Hook to update comment count when a comment is deleted
  BlogComment.afterDestroy(async (comment) => {
    const post = await comment.getPost();
    if (post) {
      const commentCount = await models.BlogComment.count({
        where: { 
          post_id: post.id,
          is_approved: true,
          is_active: true,
        }
      });
      
      await post.update({
        comment_count: commentCount,
      }, {
        silent: true, // Prevent infinite loop
      });
    }
  });

  // Instance method to check if the comment is from a guest
  BlogComment.prototype.isGuestComment = function() {
    return !this.user_id;
  };

  // Instance method to get the display name of the commenter
  BlogComment.prototype.getAuthorName = function() {
    if (this.user_id && this.author) {
      return this.author.display_name || this.author.username;
    }
    return this.author_name || 'Anonymous';
  };

  return BlogComment;
};
