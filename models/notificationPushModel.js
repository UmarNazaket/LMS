module.exports = (sequelize, DataTypes) => {
  const NotificationPush = sequelize.define('NotificationPush', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    device_token: {
      type: DataTypes.STRING(500),
      comment: 'Device token for push notification service (FCM, APNS, etc.)',
    },
    platform: {
      type: DataTypes.ENUM('ios', 'android', 'web'),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      comment: 'The main content of the push notification',
    },
    data: {
      type: DataTypes.JSONB,
      comment: 'Additional data payload for the notification',
    },
    status: {
      type: DataTypes.ENUM(
        'pending', 'sending', 'sent', 'delivered', 
        'opened', 'failed', 'device_not_registered'
      ),
      defaultValue: 'pending',
    },
    sent_at: {
      type: DataTypes.DATE,
      comment: 'When the push notification was actually sent',
    },
    delivered_at: {
      type: DataTypes.DATE,
      comment: 'When the push notification was delivered to the device',
    },
    opened_at: {
      type: DataTypes.DATE,
      comment: 'When the notification was opened by the user',
    },
    failure_reason: {
      type: DataTypes.TEXT,
      comment: 'Error message if sending failed',
    },
    message_id: {
      type: DataTypes.STRING(255),
      comment: 'Message ID from the push notification service',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata about the push notification',
    },
    retry_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    next_retry_at: {
      type: DataTypes.DATE,
      comment: 'When to retry sending if status is failed',
    },
    expiration_time: {
      type: DataTypes.INTEGER,
      comment: 'TTL in seconds for the push notification',
    },
    priority: {
      type: DataTypes.ENUM('normal', 'high'),
      defaultValue: 'normal',
      comment: 'Priority of the push notification',
    },
    badge: {
      type: DataTypes.INTEGER,
      comment: 'Badge count for iOS',
    },
    sound: {
      type: DataTypes.STRING(100),
      comment: 'Sound to play when notification is received',
    },
    channel_id: {
      type: DataTypes.STRING(100),
      comment: 'Android notification channel ID',
    },
  }, {
    tableName: 'notification_push',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['notification_id'],
      },
      {
        fields: ['user_id', 'status', 'created_at'],
      },
      {
        fields: ['device_token'],
      },
      {
        fields: ['status', 'next_retry_at'],
      },
      {
        fields: ['message_id'],
      },
    ],
  });

  NotificationPush.associate = function(models) {
    // Push notification is associated with a system notification
    NotificationPush.belongsTo(models.Notification, {
      foreignKey: 'notification_id',
      as: 'notification',
    });

    // Push notification is associated with a user
    NotificationPush.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });
  };

  // Hook to set sent_at when status changes to 'sent'
  NotificationPush.beforeSave((push) => {
    if (push.changed('status')) {
      if (push.status === 'sent' && !push.sent_at) {
        push.sent_at = new Date();
      } else if (push.status === 'delivered' && !push.delivered_at) {
        push.delivered_at = new Date();
      } else if (push.status === 'opened' && !push.opened_at) {
        push.opened_at = new Date();
      }
    }
  });

  // Hook to update notification status when push is delivered or opened
  NotificationPush.afterUpdate(async (push) => {
    if (push.changed('status') && ['delivered', 'opened'].includes(push.status)) {
      // Update the associated notification if it exists
      if (push.notification_id) {
        try {
          const notification = await models.Notification.findByPk(push.notification_id);
          if (notification) {
            notification.metadata = {
              ...(notification.metadata || {}),
              push_status: push.status,
              push_delivered_at: push.delivered_at || notification.metadata?.push_delivered_at,
              push_opened_at: push.opened_at || notification.metadata?.push_opened_at,
            };
            await notification.save();
          }
        } catch (error) {
          console.error('Error updating notification status:', error);
        }
      }
    }
  });

  // Instance method to mark push as delivered
  NotificationPush.prototype.markAsDelivered = async function() {
    if (this.status !== 'delivered' && this.status !== 'opened') {
      this.status = 'delivered';
      this.delivered_at = this.delivered_at || new Date();
      return this.save();
    }
    return this;
  };

  // Instance method to mark push as opened
  NotificationPush.prototype.markAsOpened = async function() {
    if (this.status !== 'opened') {
      this.status = 'opened';
      this.opened_at = this.opened_at || new Date();
      
      // Ensure delivered_at is set if not already
      if (!this.delivered_at) {
        this.delivered_at = this.opened_at;
      }
      
      return this.save();
    }
    return this;
  };

  // Class method to get pending push notifications for sending
  NotificationPush.getPendingPushes = async (limit = 100) => {
    return NotificationPush.findAll({
      where: {
        status: 'pending',
        [sequelize.Op.or]: [
          { next_retry_at: null },
          { next_retry_at: { [sequelize.Op.lte]: new Date() } },
        ],
      },
      limit,
      order: [['created_at', 'ASC']],
      include: [
        {
          model: models.Notification,
          as: 'notification',
          include: [
            {
              model: models.User,
              as: 'recipient',
              attributes: ['id', 'email', 'username', 'first_name', 'last_name', 'preferences'],
            },
          ],
        },
      ],
    });
  };

  // Class method to clean up old device tokens
  NotificationPush.cleanupDeviceTokens = async (days = 30) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    
    // Find all device tokens that haven't been used recently
    const oldTokens = await NotificationPush.findAll({
      attributes: [
        'device_token',
        [sequelize.fn('MAX', sequelize.col('updated_at')), 'last_used'],
      ],
      where: {
        updated_at: { [sequelize.Op.lt]: date },
      },
      group: ['device_token'],
      raw: true,
    });
    
    // Delete old tokens
    const tokens = oldTokens.map(t => t.device_token);
    if (tokens.length > 0) {
      return NotificationPush.destroy({
        where: {
          device_token: { [sequelize.Op.in]: tokens },
        },
      });
    }
    
    return 0;
  };

  return NotificationPush;
};
