module.exports = (sequelize, DataTypes) => {
  const { Op } = require('sequelize');
  
  const AIAnalytics = sequelize.define('AIAnalytics', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    event_type: {
      type: DataTypes.ENUM(
        'content_view', 'content_complete', 'quiz_attempt', 'quiz_complete',
        'assignment_submit', 'assignment_grade', 'forum_post', 'forum_reply',
        'login', 'logout', 'search', 'enrollment', 'certificate_earned',
        'video_play', 'video_complete', 'download', 'time_spent', 'custom'
      ),
      allowNull: false,
    },
    event_subtype: {
      type: DataTypes.STRING(100),
      comment: 'More specific categorization of the event',
    },
    session_id: {
      type: DataTypes.STRING(255),
      comment: 'Session identifier to group related events',
    },
    page_url: {
      type: DataTypes.TEXT,
      comment: 'URL where the event occurred',
    },
    referrer: {
      type: DataTypes.TEXT,
      comment: 'Referrer URL if applicable',
    },
    device_type: {
      type: DataTypes.ENUM('desktop', 'mobile', 'tablet', 'other'),
      comment: 'Type of device used',
    },
    browser: {
      type: DataTypes.STRING(100),
      comment: 'Browser name and version',
    },
    os: {
      type: DataTypes.STRING(100),
      comment: 'Operating system',
    },
    ip_address: {
      type: DataTypes.STRING(45),
      comment: 'IP address of the user',
    },
    user_agent: {
      type: DataTypes.TEXT,
      comment: 'Raw user agent string',
    },
    duration: {
      type: DataTypes.INTEGER,
      comment: 'Duration in milliseconds (for time-based events)',
    },
    score: {
      type: DataTypes.FLOAT,
      comment: 'Score or rating associated with the event (e.g., quiz score)',
    },
    is_completed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether the action was completed',
    },
    error_message: {
      type: DataTypes.TEXT,
      comment: 'Error message if the event failed',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata about the event',
    },
    ai_insights: {
      type: DataTypes.JSONB,
      comment: 'AI-generated insights about this event',
    },
    is_processed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether this event has been processed by the analytics pipeline',
    },
    processed_at: {
      type: DataTypes.DATE,
      comment: 'When this event was processed by the analytics pipeline',
    },
  }, {
    tableName: 'ai_analytics',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['user_id', 'created_at'],
      },
      {
        fields: ['event_type', 'created_at'],
      },
      {
        fields: ['course_id', 'created_at'],
      },
      {
        fields: ['session_id'],
      },
      {
        fields: ['is_processed', 'created_at'],
      },
    ],
  });

  AIAnalytics.associate = function(models) {
    AIAnalytics.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });

    AIAnalytics.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    AIAnalytics.belongsTo(models.Chapter, {
      foreignKey: 'chapter_id',
      as: 'chapter',
    });

    AIAnalytics.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });

    AIAnalytics.belongsTo(models.Quiz, {
      foreignKey: 'quiz_id',
      as: 'quiz',
    });

    AIAnalytics.belongsTo(models.Assignment, {
      foreignKey: 'assignment_id',
      as: 'assignment',
    });
  };

  // Hook to set processed_at when is_processed changes to true
  AIAnalytics.beforeSave((event) => {
    if (event.changed('is_processed') && event.is_processed && !event.processed_at) {
      event.processed_at = new Date();
    }
  });

  // Class method to log a new analytics event
  AIAnalytics.logEvent = async (eventData, options = {}) => {
    const { transaction } = options;
    
    try {
      // Extract known relationships from metadata if not provided directly
      if (!eventData.course_id && eventData.metadata?.course_id) {
        eventData.course_id = eventData.metadata.course_id;
      }
      if (!eventData.chapter_id && eventData.metadata?.chapter_id) {
        eventData.chapter_id = eventData.metadata.chapter_id;
      }
      if (!eventData.unit_id && eventData.metadata?.unit_id) {
        eventData.unit_id = eventData.metadata.unit_id;
      }
      if (!eventData.quiz_id && eventData.metadata?.quiz_id) {
        eventData.quiz_id = eventData.metadata.quiz_id;
      }
      if (!eventData.assignment_id && eventData.metadata?.assignment_id) {
        eventData.assignment_id = eventData.metadata.assignment_id;
      }

      return await AIAnalytics.create(eventData, { transaction });
    } catch (error) {
      console.error('Error logging analytics event:', error);
      throw error;
    }
  };

  // Class method to get user's activity timeline
  AIAnalytics.getUserTimeline = async (userId, { startDate, endDate, limit = 50 } = {}) => {
    try {
      const where = { user_id: userId };
      
      if (startDate) {
        where.created_at = { [Op.gte]: new Date(startDate) };
      }
      if (endDate) {
        where.created_at = {
          ...where.created_at,
          [Op.lte]: new Date(endDate),
        };
      }
      
      return await AIAnalytics.findAll({
        where,
        order: [['created_at', 'DESC']],
        limit,
        include: [
          {
            model: sequelize.models.Course,
            as: 'course',
            attributes: ['id', 'title', 'slug'],
          },
          {
            model: sequelize.models.Chapter,
            as: 'chapter',
            attributes: ['id', 'title', 'sort_order'],
          },
          {
            model: sequelize.models.Unit,
            as: 'unit',
            attributes: ['id', 'title', 'sort_order'],
          },
        ],
      });
    } catch (error) {
      console.error('Error getting user timeline:', error);
      throw error;
    }
  };

  // Class method to get course engagement metrics
  AIAnalytics.getCourseEngagement = async (courseId, { startDate, endDate } = {}) => {
    try {
      const where = { course_id: courseId };
      
      if (startDate) {
        where.created_at = { [Op.gte]: new Date(startDate) };
      }
      if (endDate) {
        where.created_at = {
          ...where.created_at,
          [Op.lte]: new Date(endDate),
        };
      }
      
      // Get total users
      const totalUsers = await AIAnalytics.count({
        where,
        distinct: true,
        col: 'user_id',
      });
      
      // Get event counts by type
      const eventCounts = await AIAnalytics.findAll({
        attributes: [
          'event_type',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        where,
        group: ['event_type'],
        raw: true,
      });
      
      // Get daily active users
      const dailyActiveUsers = await AIAnalytics.findAll({
        attributes: [
          [sequelize.fn('DATE', sequelize.col('created_at')), 'date'],
          [sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('user_id'))), 'count']
        ],
        where,
        group: [sequelize.fn('DATE', sequelize.col('created_at'))],
        order: [[sequelize.fn('DATE', sequelize.col('created_at')), 'ASC']],
        raw: true,
      });
      
      return {
        total_users: totalUsers,
        event_counts: eventCounts.reduce((acc, { event_type, count }) => ({
          ...acc,
          [event_type]: parseInt(count, 10),
        }), {}),
        daily_active_users: dailyActiveUsers,
      };
    } catch (error) {
      console.error('Error getting course engagement:', error);
      throw error;
    }
  };

  // Class method to get unprocessed events for AI processing
  AIAnalytics.getUnprocessedEvents = async (limit = 100) => {
    try {
      return await AIAnalytics.findAll({
        where: {
          is_processed: false,
        },
        limit,
        order: [['created_at', 'ASC']],
      });
    } catch (error) {
      console.error('Error getting unprocessed events:', error);
      throw error;
    }
  };

  // Class method to mark events as processed
  AIAnalytics.markAsProcessed = async (ids, insights = {}) => {
    if (!ids || (Array.isArray(ids) && ids.length === 0)) return 0;
    
    try {
      const [count] = await AIAnalytics.update(
        {
          is_processed: true,
          processed_at: new Date(),
          ai_insights: sequelize.literal(`COALESCE(ai_insights, '{}'::jsonb) || '${JSON.stringify(insights)}'::jsonb`),
        },
        {
          where: {
            id: { [Op.in]: Array.isArray(ids) ? ids : [ids] },
          },
        }
      );
      
      return count;
    } catch (error) {
      console.error('Error marking events as processed:', error);
      throw error;
    }
  };

  return AIAnalytics;
};
