const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    avatar_url: {
      type: DataTypes.TEXT,
    },
    role: {
      type: DataTypes.ENUM('admin', 'teacher', 'student', 'parent'),
      allowNull: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    email_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    last_login: {
      type: DataTypes.DATE,
    },
  }, {
    tableName: 'users', // Explicitly set the table name
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
      beforeCreate: async (user) => {
        if (user.password_hash) {
          user.password_hash = await bcrypt.hash(user.password_hash, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password_hash')) {
          user.password_hash = await bcrypt.hash(user.password_hash, 10);
        }
      },
    },
  });

  // Instance method to check password
  User.prototype.validPassword = async function(password) {
    return await bcrypt.compare(password, this.password_hash);
  };

  // Associations will be set up in the index.js file
  User.associate = function(models) {
    // Parent-Student relationships
    User.hasMany(models.ParentStudentRelationship, {
      foreignKey: 'parent_id',
      as: 'children',
    });
    
    User.hasMany(models.ParentStudentRelationship, {
      foreignKey: 'student_id',
      as: 'parents',
    });

    // Course associations
    User.hasMany(models.Course, {
      foreignKey: 'created_by',
      as: 'createdCourses',
    });

    // Instructor associations
    User.belongsToMany(models.Course, {
      through: 'course_instructors',
      as: 'teachingCourses',
      foreignKey: 'instructor_id',
    });

    // Student enrollments
    User.hasMany(models.Enrollment, {
      foreignKey: 'student_id',
      as: 'enrollments',
    });

    // Quiz attempts
    User.hasMany(models.QuizAttempt, {
      foreignKey: 'student_id',
      as: 'quizAttempts',
    });

    // Assignment submissions
    User.hasMany(models.AssignmentSubmission, {
      foreignKey: 'student_id',
      as: 'submissions',
    });

    // Created questions
    User.hasMany(models.Question, {
      foreignKey: 'created_by',
      as: 'createdQuestions',
    });
  };

  return User;
};