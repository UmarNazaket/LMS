module.exports = (sequelize, DataTypes) => {
  const Notification = sequelize.define('Notification', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    notification_type: {
      type: DataTypes.ENUM(
        'system', 'course_update', 'assignment', 'quiz', 
        'forum_reply', 'announcement', 'enrollment', 'certificate',
        'live_class', 'payment', 'admin_alert'
      ),
      defaultValue: 'system',
    },
    priority: {
      type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'),
      defaultValue: 'normal',
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    read_at: {
      type: DataTypes.DATE,
      comment: 'When the notification was marked as read',
    },
    action_url: {
      type: DataTypes.STRING(500),
      comment: 'URL to the related resource',
    },
    action_label: {
      type: DataTypes.STRING(100),
      comment: 'Label for the action button',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional data related to the notification',
    },
    scheduled_at: {
      type: DataTypes.DATE,
      comment: 'When the notification should be sent (for scheduled notifications)',
    },
    expires_at: {
      type: DataTypes.DATE,
      comment: 'When the notification expires and can be auto-deleted',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'notifications',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['user_id', 'is_read', 'created_at'],
      },
      {
        fields: ['notification_type', 'is_active', 'scheduled_at'],
      },
      {
        fields: ['expires_at'],
      },
    ],
  });

  Notification.associate = function(models) {
    // Notification is sent to a specific user
    Notification.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'recipient',
    });

    // Notification may be related to a course
    Notification.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Notification may be related to a specific entity (e.g., assignment, quiz, etc.)
    Notification.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'sender',
    });

    // Notification may have associated email records
    Notification.hasMany(models.NotificationEmail, {
      foreignKey: 'notification_id',
      as: 'emails',
    });

    // Notification may have associated push notifications
    Notification.hasMany(models.NotificationPush, {
      foreignKey: 'notification_id',
      as: 'pushNotifications',
    });
  };

  // Hook to set read_at when is_read changes to true
  Notification.beforeSave((notification) => {
    if (notification.changed('is_read') && notification.is_read && !notification.read_at) {
      notification.read_at = new Date();
    }
  });

  // Instance method to mark notification as read
  Notification.prototype.markAsRead = async function() {
    if (!this.is_read) {
      this.is_read = true;
      this.read_at = new Date();
      return this.save();
    }
    return this;
  };

  // Class method to create a notification for multiple users
  Notification.createForUsers = async (userIds, notificationData, options = {}) => {
    const { transaction } = options;
    const notifications = userIds.map(userId => ({
      ...notificationData,
      user_id: userId,
    }));
    
    return Notification.bulkCreate(notifications, { transaction });
  };

  // Class method to get unread notifications count for a user
  Notification.getUnreadCount = async (userId) => {
    return Notification.count({
      where: {
        user_id: userId,
        is_read: false,
        is_active: true,
        [sequelize.Op.or]: [
          { expires_at: null },
          { expires_at: { [sequelize.Op.gt]: new Date() } },
        ],
      },
    });
  };

  // Class method to get recent notifications for a user
  Notification.getUserNotifications = async (userId, { limit = 20, offset = 0 } = {}) => {
    return Notification.findAndCountAll({
      where: {
        user_id: userId,
        is_active: true,
        [sequelize.Op.or]: [
          { expires_at: null },
          { expires_at: { [sequelize.Op.gt]: new Date() } },
        ],
      },
      order: [
        ['is_read', 'ASC'],
        ['created_at', 'DESC'],
      ],
      limit,
      offset,
      include: [
        {
          model: models.User,
          as: 'sender',
          attributes: ['id', 'username', 'email', 'avatar_url', 'first_name', 'last_name'],
        },
        {
          model: models.Course,
          as: 'course',
          attributes: ['id', 'title', 'slug'],
        },
      ],
    });
  };

  return Notification;
};
