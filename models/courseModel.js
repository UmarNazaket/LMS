module.exports = (sequelize, DataTypes) => {
  const Course = sequelize.define('Course', {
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
    short_description: {
      type: DataTypes.STRING(500),
    },
    thumbnail_url: {
      type: DataTypes.TEXT,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
    discounted_price: {
      type: DataTypes.DECIMAL(10, 2),
    },
    difficulty_level: {
      type: DataTypes.ENUM('beginner', 'intermediate', 'advanced'),
    },
    duration_hours: {
      type: DataTypes.INTEGER,
    },
    is_published: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    is_free: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    max_enrollments: {
      type: DataTypes.INTEGER,
    },
  }, {
    tableName: 'courses',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Course.associate = function(models) {
    // Course belongs to a category
    Course.belongsTo(models.Category, {
      foreignKey: 'category_id',
      as: 'category',
    });

    // Course has many tags (many-to-many)
    Course.belongsToMany(models.Tag, {
      through: 'course_tags',
      as: 'tags',
      foreignKey: 'course_id',
    });

    // Course has many instructors (many-to-many through course_instructors)
    Course.belongsToMany(models.User, {
      through: 'course_instructors',
      as: 'instructors',
      foreignKey: 'course_id',
    });

    // Course has many chapters
    Course.hasMany(models.Chapter, {
      foreignKey: 'course_id',
      as: 'chapters',
    });

    // Course has many enrollments
    Course.hasMany(models.Enrollment, {
      foreignKey: 'course_id',
      as: 'enrollments',
    });

    // Course has many materials
    Course.hasMany(models.CourseMaterial, {
      foreignKey: 'course_id',
      as: 'materials',
    });

    // Course has many live classes
    Course.hasMany(models.LiveClass, {
      foreignKey: 'course_id',
      as: 'liveClasses',
    });

    // Course has many coupons
    Course.hasMany(models.Coupon, {
      foreignKey: 'course_id',
      as: 'coupons',
    });

    // Course has many forum categories
    Course.hasMany(models.ForumCategory, {
      foreignKey: 'course_id',
      as: 'forumCategories',
    });

    // Course has many questions
    Course.hasMany(models.Question, {
      foreignKey: 'course_id',
      as: 'questions',
    });

    // Course has many quizzes
    Course.hasMany(models.Quiz, {
      foreignKey: 'course_id',
      as: 'quizzes',
    });

    // Course has many assignments
    Course.hasMany(models.Assignment, {
      foreignKey: 'course_id',
      as: 'assignments',
    });

    // Course has many certificates
    Course.hasMany(models.Certificate, {
      foreignKey: 'course_id',
      as: 'certificates',
    });

    // Course has many content access logs
    Course.hasMany(models.ContentAccessLog, {
      foreignKey: 'course_id',
      as: 'accessLogs',
    });

    // Course has many AI analytics
    Course.hasMany(models.AIAnalytics, {
      foreignKey: 'course_id',
      as: 'analytics',
    });
  };

  return Course;
};
