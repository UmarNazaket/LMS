module.exports = (sequelize, DataTypes) => {
  const Coupon = sequelize.define('Coupon', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    discount_type: {
      type: DataTypes.ENUM('percentage', 'fixed'),
      allowNull: false,
    },
    discount_value: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    max_uses: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    used_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    expires_at: {
      type: DataTypes.DATE,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'coupons',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['code'],
      },
    ],
  });

  Coupon.associate = function(models) {
    // Coupon belongs to a course (optional)
    Coupon.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Coupon was created by a user (admin)
    Coupon.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'creator',
    });

    // Coupon has many usages
    Coupon.hasMany(models.CouponUsage, {
      foreignKey: 'coupon_id',
      as: 'usages',
    });
  };

  // Instance method to check if coupon is expired
  Coupon.prototype.isExpired = function() {
    if (!this.expires_at) return false;
    return new Date() > new Date(this.expires_at);
  };

  // Instance method to check if coupon is usable
  Coupon.prototype.isUsable = function() {
    return this.is_active && !this.isExpired() && this.used_count < this.max_uses;
  };

  return Coupon;
};
