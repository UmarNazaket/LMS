module.exports = (sequelize, DataTypes) => {
  const BlogPost = sequelize.define('BlogPost', {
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
      type: DataTypes.STRING(300),
      allowNull: false,
      unique: true,
      comment: 'URL-friendly version of the title',
    },
    excerpt: {
      type: DataTypes.TEXT,
      comment: 'Short summary of the post',
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    featured_image: {
      type: DataTypes.STRING(500),
      comment: 'URL of the featured image',
    },
    status: {
      type: DataTypes.ENUM('draft', 'published', 'archived'),
      defaultValue: 'draft',
    },
    published_at: {
      type: DataTypes.DATE,
      comment: 'When the post was published',
    },
    meta_title: {
      type: DataTypes.STRING(255),
      comment: 'SEO meta title',
    },
    meta_description: {
      type: DataTypes.STRING(500),
      comment: 'SEO meta description',
    },
    meta_keywords: {
      type: DataTypes.TEXT,
      comment: 'SEO meta keywords',
    },
    view_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    comment_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    is_featured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    reading_time: {
      type: DataTypes.INTEGER,
      comment: 'Estimated reading time in minutes',
    },
  }, {
    tableName: 'blog_posts',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['slug'],
        unique: true,
      },
      {
        fields: ['status', 'published_at'],
      },
      {
        fields: ['user_id'],
      },
      {
        fields: ['is_featured', 'published_at'],
      },
    ],
  });

  BlogPost.associate = function(models) {
    // Blog post is written by a user
    BlogPost.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'author',
    });

    // Blog post may be associated with a course (optional)
    BlogPost.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Blog post can have many tags (many-to-many)
    BlogPost.belongsToMany(models.Tag, {
      through: 'blog_post_tags',
      as: 'tags',
      foreignKey: 'post_id',
      otherKey: 'tag_id',
    });

    // Blog post can have many categories (many-to-many)
    BlogPost.belongsToMany(models.Category, {
      through: 'blog_post_categories',
      as: 'categories',
      foreignKey: 'post_id',
      otherKey: 'category_id',
    });

    // Blog post can have many comments
    BlogPost.hasMany(models.BlogComment, {
      foreignKey: 'post_id',
      as: 'comments',
    });
  };

  // Instance method to generate URL-friendly slug
  BlogPost.prototype.generateSlug = function() {
    return this.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove non-word chars
      .replace(/\s+/g, '-')      // Replace spaces with -
      .replace(/--+/g, '-')      // Replace multiple - with single -
      .trim();
  };

  // Hook to generate slug before saving
  BlogPost.beforeSave(async (post) => {
    if (post.changed('title') || !post.slug) {
      let slug = post.generateSlug();
      
      // Ensure slug is unique
      let count = 1;
      const baseSlug = slug;
      while (true) {
        const existing = await BlogPost.findOne({ 
          where: { 
            slug,
            id: { [models.Sequelize.Op.ne]: post.id || null }
          } 
        });
        if (!existing) break;
        slug = `${baseSlug}-${++count}`;
      }
      
      post.slug = slug;
    }

    // Set published_at when status changes to published
    if (post.changed('status') && post.status === 'published' && !post.published_at) {
      post.published_at = new Date();
    }

    // Calculate reading time (assuming average reading speed of 200 words per minute)
    if (post.changed('content')) {
      const wordCount = post.content ? post.content.split(/\s+/).length : 0;
      post.reading_time = Math.ceil(wordCount / 200) || 1; // At least 1 minute
    }
  });

  // Hook to update related data after save
  BlogPost.afterSave(async (post) => {
    // Update comment count
    if (post.changed('status') || post.changed('is_active')) {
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

  return BlogPost;
};
