module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define('Payment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'USD',
    },
    payment_method: {
      type: DataTypes.STRING(50),
    },
    payment_gateway: {
      type: DataTypes.STRING(50),
    },
    transaction_id: {
      type: DataTypes.STRING(255),
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed', 'refunded'),
      defaultValue: 'pending',
    },
    payment_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  }, {
    tableName: 'payments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  Payment.associate = function(models) {
    // Payment belongs to an enrollment
    Payment.belongsTo(models.Enrollment, {
      foreignKey: 'enrollment_id',
      as: 'enrollment',
    });

    // Payment belongs to a student (User)
    Payment.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });

    // Payment belongs to a course
    Payment.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });
  };

  return Payment;
};
