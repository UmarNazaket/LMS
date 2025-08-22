module.exports = (sequelize, DataTypes) => {
  const WhatsAppNotification = sequelize.define('WhatsAppNotification', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    phone_number: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: 'Recipient phone number in E.164 format',
    },
    template_name: {
      type: DataTypes.STRING(100),
      comment: 'Name of the WhatsApp template being used',
    },
    message: {
      type: DataTypes.TEXT,
      comment: 'The actual message content sent',
    },
    template_params: {
      type: DataTypes.JSONB,
      comment: 'Parameters for the WhatsApp template',
    },
    media_url: {
      type: DataTypes.STRING(500),
      comment: 'URL to media file (image, document, video, etc.)',
    },
    media_type: {
      type: DataTypes.ENUM('image', 'document', 'video', 'audio'),
      comment: 'Type of media being sent',
    },
    status: {
      type: DataTypes.ENUM(
        'pending', 'sent', 'delivered', 'read',
        'failed', 'rejected', 'deleted'
      ),
      defaultValue: 'pending',
    },
    status_callback: {
      type: DataTypes.JSONB,
      comment: 'Raw callback data from WhatsApp API',
    },
    error_code: {
      type: DataTypes.STRING(50),
      comment: 'Error code if message failed',
    },
    error_message: {
      type: DataTypes.TEXT,
      comment: 'Error message if message failed',
    },
    message_sid: {
      type: DataTypes.STRING(100),
      comment: 'Message SID from WhatsApp provider',
    },
    retry_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    next_retry_at: {
      type: DataTypes.DATE,
      comment: 'When to retry sending if status is failed',
    },
    sent_at: {
      type: DataTypes.DATE,
      comment: 'When the message was actually sent',
    },
    delivered_at: {
      type: DataTypes.DATE,
      comment: 'When the message was delivered to the recipient',
    },
    read_at: {
      type: DataTypes.DATE,
      comment: 'When the message was read by the recipient',
    },
    provider: {
      type: DataTypes.STRING(50),
      defaultValue: 'twilio',
      comment: 'WhatsApp provider (e.g., twilio, messagebird)',
    },
    provider_response: {
      type: DataTypes.JSONB,
      comment: 'Raw response from the WhatsApp provider',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata about the notification',
    },
  }, {
    tableName: 'whatsapp_notifications',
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
        fields: ['phone_number'],
      },
      {
        fields: ['status', 'next_retry_at'],
      },
      {
        fields: ['message_sid'],
      },
    ],
  });

  WhatsAppNotification.associate = function(models) {
    // WhatsApp notification is associated with a system notification
    WhatsAppNotification.belongsTo(models.Notification, {
      foreignKey: 'notification_id',
      as: 'notification',
    });

    // WhatsApp notification is associated with a user (if they have an account)
    WhatsAppNotification.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });

    // WhatsApp notification may be associated with a course
    WhatsAppNotification.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });
  };

  // Hook to update timestamps when status changes
  WhatsAppNotification.beforeSave((whatsapp) => {
    if (whatsapp.changed('status')) {
      const now = new Date();
      if (whatsapp.status === 'sent' && !whatsapp.sent_at) {
        whatsapp.sent_at = now;
      } else if (whatsapp.status === 'delivered' && !whatsapp.delivered_at) {
        whatsapp.delivered_at = now;
      } else if (whatsapp.status === 'read' && !whatsapp.read_at) {
        whatsapp.read_at = now;
      }
    }
  });

  // Hook to update notification status when WhatsApp message is delivered or read
  WhatsAppNotification.afterUpdate(async (whatsapp) => {
    if (whatsapp.changed('status') && ['delivered', 'read'].includes(whatsapp.status)) {
      // Update the associated notification if it exists
      if (whatsapp.notification_id) {
        try {
          const notification = await models.Notification.findByPk(whatsapp.notification_id);
          if (notification) {
            notification.metadata = {
              ...(notification.metadata || {}),
              whatsapp_status: whatsapp.status,
              whatsapp_delivered_at: whatsapp.delivered_at || notification.metadata?.whatsapp_delivered_at,
              whatsapp_read_at: whatsapp.read_at || notification.metadata?.whatsapp_read_at,
            };
            await notification.save();
          }
        } catch (error) {
          console.error('Error updating notification status:', error);
        }
      }
    }
  });

  // Instance method to mark message as sent
  WhatsAppNotification.prototype.markAsSent = async function(messageSid, providerResponse = null) {
    if (this.status !== 'sent') {
      this.status = 'sent';
      this.sent_at = this.sent_at || new Date();
      this.message_sid = messageSid || this.message_sid;
      this.provider_response = providerResponse || this.provider_response;
      return this.save();
    }
    return this;
  };

  // Instance method to mark message as delivered
  WhatsAppNotification.prototype.markAsDelivered = async function(timestamp = null) {
    if (this.status !== 'delivered' && this.status !== 'read') {
      this.status = 'delivered';
      this.delivered_at = timestamp ? new Date(timestamp) : new Date();
      return this.save();
    }
    return this;
  };

  // Instance method to mark message as read
  WhatsAppNotification.prototype.markAsRead = async function(timestamp = null) {
    if (this.status !== 'read') {
      this.status = 'read';
      this.read_at = timestamp ? new Date(timestamp) : new Date();
      
      // Ensure delivered_at is set if not already
      if (!this.delivered_at) {
        this.delivered_at = this.read_at;
      }
      
      return this.save();
    }
    return this;
  };

  // Instance method to mark message as failed
  WhatsAppNotification.prototype.markAsFailed = async function(errorCode, errorMessage) {
    this.status = 'failed';
    this.error_code = errorCode || this.error_code;
    this.error_message = errorMessage || this.error_message;
    return this.save();
  };

  // Class method to get pending WhatsApp notifications for sending
  WhatsAppNotification.getPendingMessages = async (limit = 50) => {
    return WhatsAppNotification.findAll({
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
              attributes: ['id', 'email', 'username', 'first_name', 'last_name', 'phone_number'],
            },
          ],
        },
      ],
    });
  };

  // Class method to clean up old WhatsApp notifications
  WhatsAppNotification.cleanupOldMessages = async (days = 30) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    
    return WhatsAppNotification.destroy({
      where: {
        created_at: { [sequelize.Op.lt]: date },
        status: { [sequelize.Op.in]: ['delivered', 'read', 'failed', 'rejected'] },
      },
    });
  };

  return WhatsAppNotification;
};
