module.exports = (sequelize, DataTypes) => {
  const CouponUsage = sequelize.define('CouponUsage', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    used_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  }, {
    tableName: 'coupon_usage',
    timestamps: false,
  });

  CouponUsage.associate = function(models) {
    // Coupon usage belongs to a coupon
    CouponUsage.belongsTo(models.Coupon, {
      foreignKey: 'coupon_id',
      as: 'coupon',
    });

    // Coupon usage is associated with a user
    CouponUsage.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });

    // Coupon usage is associated with an enrollment
    CouponUsage.belongsTo(models.Enrollment, {
      foreignKey: 'enrollment_id',
      as: 'enrollment',
    });
  };

  return CouponUsage;
};
