module.exports = (sequelize, DataTypes) => {
  const Enrollment = sequelize.define('Enrollment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    enrollment_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    completion_date: {
      type: DataTypes.DATE,
    },
    progress_percentage: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100,
      },
    },
    status: {
      type: DataTypes.ENUM('pending', 'active', 'completed', 'suspended', 'cancelled'),
      defaultValue: 'active',
    },
    payment_status: {
      type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
      defaultValue: 'pending',
    },
    amount_paid: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
  }, {
    tableName: 'enrollments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['student_id', 'course_id'],
      },
    ],
  });

  Enrollment.associate = function(models) {
    // Enrollment belongs to a student (User)
    Enrollment.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });

    // Enrollment belongs to a course
    Enrollment.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Enrollment has many payments
    Enrollment.hasMany(models.Payment, {
      foreignKey: 'enrollment_id',
      as: 'payments',
    });

    // Enrollment has many coupon usages
    Enrollment.hasMany(models.CouponUsage, {
      foreignKey: 'enrollment_id',
      as: 'couponUsages',
    });

    // Enrollment has many student progress records
    Enrollment.hasMany(models.StudentProgress, {
      foreignKey: 'enrollment_id',
      as: 'progress',
    });
  };

  return Enrollment;
};
