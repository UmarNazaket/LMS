module.exports = (sequelize, DataTypes) => {
  const NotificationEmail = sequelize.define('NotificationEmail', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    template_name: {
      type: DataTypes.STRING(100),
      comment: 'Name of the email template used',
    },
    status: {
      type: DataTypes.ENUM(
        'pending', 'sending', 'sent', 'delivered', 
        'opened', 'clicked', 'bounced', 'failed', 'complained'
      ),
      defaultValue: 'pending',
    },
    sent_at: {
      type: DataTypes.DATE,
      comment: 'When the email was actually sent',
    },
    opened_at: {
      type: DataTypes.DATE,
      comment: 'When the email was first opened',
    },
    clicked_at: {
      type: DataTypes.DATE,
      comment: 'When a link in the email was first clicked',
    },
    error: {
      type: DataTypes.TEXT,
      comment: 'Error message if sending failed',
    },
    message_id: {
      type: DataTypes.STRING(255),
      comment: 'Message ID from the email service',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata about the email',
    },
    retry_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    next_retry_at: {
      type: DataTypes.DATE,
      comment: 'When to retry sending if status is failed',
    },
  }, {
    tableName: 'notification_emails',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['notification_id'],
      },
      {
        fields: ['email', 'status', 'created_at'],
      },
      {
        fields: ['message_id'],
      },
      {
        fields: ['status', 'next_retry_at'],
      },
    ],
  });

  NotificationEmail.associate = function(models) {
    // Email notification is associated with a system notification
    NotificationEmail.belongsTo(models.Notification, {
      foreignKey: 'notification_id',
      as: 'notification',
    });

    // Email notification may be associated with a user (if they have an account)
    NotificationEmail.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });
  };

  // Hook to set sent_at when status changes to 'sent'
  NotificationEmail.beforeSave((email) => {
    if (email.changed('status') && email.status === 'sent' && !email.sent_at) {
      email.sent_at = new Date();
    }
  });

  // Hook to update notification status when email is opened
  NotificationEmail.afterUpdate(async (email) => {
    if (email.changed('status') && (email.status === 'opened' || email.status === 'clicked')) {
      // Update the associated notification if it exists
      if (email.notification_id) {
        try {
          const notification = await models.Notification.findByPk(email.notification_id);
          if (notification) {
            notification.metadata = {
              ...(notification.metadata || {}),
              email_status: email.status,
              email_opened_at: email.opened_at || new Date(),
              email_clicked_at: email.clicked_at || notification.metadata?.email_clicked_at,
            };
            await notification.save();
          }
        } catch (error) {
          console.error('Error updating notification status:', error);
        }
      }
    }
  });

  // Instance method to mark email as opened
  NotificationEmail.prototype.markAsOpened = async function() {
    if (this.status !== 'opened' && this.status !== 'clicked') {
      this.status = 'opened';
      this.opened_at = this.opened_at || new Date();
      return this.save();
    }
    return this;
  };

  // Instance method to mark email as clicked
  NotificationEmail.prototype.markAsClicked = async function() {
    if (this.status !== 'clicked') {
      this.status = 'clicked';
      this.clicked_at = this.clicked_at || new Date();
      
      // Ensure opened_at is set if not already
      if (!this.opened_at) {
        this.opened_at = this.clicked_at;
      }
      
      return this.save();
    }
    return this;
  };

  // Class method to get pending emails for sending
  NotificationEmail.getPendingEmails = async (limit = 100) => {
    return NotificationEmail.findAll({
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

  return NotificationEmail;
};
