module.exports = (sequelize, DataTypes) => {
  const ContentAccessLog = sequelize.define('ContentAccessLog', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    content_type: {
      type: DataTypes.ENUM(
        'course', 'chapter', 'unit', 'material', 'quiz', 
        'assignment', 'forum_topic', 'forum_reply', 'blog_post',
        'live_class', 'certificate', 'other'
      ),
      allowNull: false,
    },
    action: {
      type: DataTypes.ENUM(
        'view', 'create', 'update', 'delete', 'download',
        'submit', 'start', 'complete', 'enroll', 'unenroll',
        'publish', 'unpublish', 'approve', 'reject', 'comment',
        'like', 'share', 'bookmark', 'rate', 'search'
      ),
      allowNull: false,
    },
    ip_address: {
      type: DataTypes.STRING(45),
      comment: 'IP address of the user',
    },
    user_agent: {
      type: DataTypes.TEXT,
      comment: 'User agent string from the browser',
    },
    device_id: {
      type: DataTypes.STRING(255),
      comment: 'Unique device identifier (for tracking across sessions)',
    },
    session_id: {
      type: DataTypes.STRING(255),
      comment: 'Session identifier',
    },
    referrer: {
      type: DataTypes.TEXT,
      comment: 'Referring URL',
    },
    location: {
      type: DataTypes.JSONB,
      comment: 'Geolocation data (city, country, etc.)',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional metadata about the access',
    },
    duration: {
      type: DataTypes.INTEGER,
      comment: 'Duration in milliseconds (for time-based actions)',
    },
    status_code: {
      type: DataTypes.INTEGER,
      comment: 'HTTP status code of the response',
    },
    error_message: {
      type: DataTypes.TEXT,
      comment: 'Error message if the action failed',
    },
    is_mobile: {
      type: DataTypes.BOOLEAN,
      comment: 'Whether the access was from a mobile device',
    },
    is_tablet: {
      type: DataTypes.BOOLEAN,
      comment: 'Whether the access was from a tablet device',
    },
    is_desktop: {
      type: DataTypes.BOOLEAN,
      comment: 'Whether the access was from a desktop device',
    },
    is_bot: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether the access was from a bot/crawler',
    },
    browser_name: {
      type: DataTypes.STRING(100),
      comment: 'Browser name (e.g., Chrome, Firefox)',
    },
    browser_version: {
      type: DataTypes.STRING(50),
      comment: 'Browser version',
    },
    os_name: {
      type: DataTypes.STRING(100),
      comment: 'Operating system name',
    },
    os_version: {
      type: DataTypes.STRING(50),
      comment: 'Operating system version',
    },
    screen_resolution: {
      type: DataTypes.STRING(50),
      comment: 'Screen resolution (e.g., 1920x1080)',
    },
    language: {
      type: DataTypes.STRING(10),
      comment: 'User language preference',
    },
    timezone: {
      type: DataTypes.STRING(50),
      comment: 'User timezone',
    },
    is_secure: {
      type: DataTypes.BOOLEAN,
      comment: 'Whether the connection was secure (HTTPS)',
    },
  }, {
    tableName: 'content_access_logs',
    timestamps: true,
    createdAt: 'accessed_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['user_id', 'content_type', 'content_id', 'accessed_at'],
      },
      {
        fields: ['content_type', 'content_id', 'action', 'accessed_at'],
      },
      {
        fields: ['ip_address', 'accessed_at'],
      },
      {
        fields: ['session_id'],
      },
      {
        fields: ['device_id'],
      },
      {
        fields: ['accessed_at'],
      },
    ],
  });

  ContentAccessLog.associate = function(models) {
    // Log is associated with a user (if authenticated)
    ContentAccessLog.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });

    // Log may be associated with a course
    ContentAccessLog.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Log may be associated with other content types
    ContentAccessLog.belongsTo(models.Chapter, {
      foreignKey: 'chapter_id',
      as: 'chapter',
    });

    ContentAccessLog.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });

    ContentAccessLog.belongsTo(models.CourseMaterial, {
      foreignKey: 'material_id',
      as: 'material',
    });

    ContentAccessLog.belongsTo(models.Quiz, {
      foreignKey: 'quiz_id',
      as: 'quiz',
    });

    ContentAccessLog.belongsTo(models.Assignment, {
      foreignKey: 'assignment_id',
      as: 'assignment',
    });

    ContentAccessLog.belongsTo(models.ForumTopic, {
      foreignKey: 'topic_id',
      as: 'forum_topic',
    });

    ContentAccessLog.belongsTo(models.ForumReply, {
      foreignKey: 'reply_id',
      as: 'forum_reply',
    });

    ContentAccessLog.belongsTo(models.BlogPost, {
      foreignKey: 'post_id',
      as: 'blog_post',
    });
  };

  // Class method to log a new access event
  ContentAccessLog.logAccess = async (data, options = {}) => {
    const { transaction } = options;
    
    // Extract content type and ID from the data
    const contentTypes = [
      'course', 'chapter', 'unit', 'material', 'quiz', 
      'assignment', 'topic', 'reply', 'post'
    ];
    
    // Set content_type and content_id based on the first matching content type
    for (const type of contentTypes) {
      if (data[`${type}_id`]) {
        data.content_type = type === 'topic' ? 'forum_topic' : 
                           type === 'reply' ? 'forum_reply' : 
                           type === 'post' ? 'blog_post' : type;
        data.content_id = data[`${type}_id`];
        break;
      }
    }
    
    // Parse user agent if not already parsed
    if (data.user_agent && !data.browser_name) {
      // In a real implementation, you would use a user agent parser here
      // For example: const ua = userAgentParser.parse(data.user_agent);
      // data.browser_name = ua.browser.name;
      // data.browser_version = ua.browser.version;
      // data.os_name = ua.os.name;
      // data.os_version = ua.os.version;
      // data.device_type = ua.device.type;
      // data.is_bot = ua.device.type === 'mobile' ? true : false;
    }
    
    return ContentAccessLog.create(data, { transaction });
  };

  // Class method to get access statistics
  ContentAccessLog.getAccessStats = async ({
    content_type,
    content_id,
    user_id,
    action,
    start_date,
    end_date,
    group_by = 'day',
    limit = 100,
  } = {}) => {
    const where = {};
    const attributes = [
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ];
    const group = [];
    const order = [];
    
    // Apply filters
    if (content_type) where.content_type = content_type;
    if (content_id) where.content_id = content_id;
    if (user_id) where.user_id = user_id;
    if (action) where.action = action;
    
    // Date range
    if (start_date || end_date) {
      where.accessed_at = {};
      if (start_date) where.accessed_at[sequelize.Op.gte] = new Date(start_date);
      if (end_date) where.accessed_at[sequelize.Op.lte] = new Date(end_date);
    }
    
    // Grouping
    if (group_by === 'day') {
      attributes.push([sequelize.fn('DATE', sequelize.col('accessed_at')), 'date']);
      group.push(sequelize.fn('DATE', sequelize.col('accessed_at')));
      order.push([sequelize.fn('DATE', sequelize.col('accessed_at')), 'ASC']);
    } else if (group_by === 'hour') {
      attributes.push([sequelize.fn('DATE_FORMAT', sequelize.col('accessed_at'), '%Y-%m-%d %H:00:00'), 'hour']);
      group.push(sequelize.fn('DATE_FORMAT', sequelize.col('accessed_at'), '%Y-%m-%d %H:00:00'));
      order.push([sequelize.fn('DATE_FORMAT', sequelize.col('accessed_at'), '%Y-%m-%d %H:00:00'), 'ASC']);
    } else if (group_by === 'content') {
      attributes.push('content_type', 'content_id');
      group.push('content_type', 'content_id');
      order.push(['count', 'DESC']);
    } else if (group_by === 'user') {
      attributes.push('user_id');
      group.push('user_id');
      order.push(['count', 'DESC']);
    } else if (group_by === 'action') {
      attributes.push('action');
      group.push('action');
      order.push(['count', 'DESC']);
    }
    
    // Execute query
    const results = await ContentAccessLog.findAll({
      attributes,
      where,
      group,
      order,
      limit,
      raw: true,
    });
    
    return results;
  };

  // Class method to get unique visitors count
  ContentAccessLog.getUniqueVisitors = async ({
    content_type,
    content_id,
    start_date,
    end_date,
  } = {}) => {
    const where = {};
    
    // Apply filters
    if (content_type) where.content_type = content_type;
    if (content_id) where.content_id = content_id;
    
    // Date range
    if (start_date || end_date) {
      where.accessed_at = {};
      if (start_date) where.accessed_at[sequelize.Op.gte] = new Date(start_date);
      if (end_date) where.accessed_at[sequelize.Op.lte] = new Date(end_date);
    }
    
    // Count unique users (authenticated or by device_id)
    const authenticatedUsers = await ContentAccessLog.count({
      where: {
        ...where,
        user_id: { [sequelize.Op.ne]: null },
      },
      distinct: true,
      col: 'user_id',
    });
    
    const anonymousUsers = await ContentAccessLog.count({
      where: {
        ...where,
        user_id: null,
        device_id: { [sequelize.Op.ne]: null },
      },
      distinct: true,
      col: 'device_id',
    });
    
    return authenticatedUsers + anonymousUsers;
  };

  // Class method to clean up old logs
  ContentAccessLog.cleanupOldLogs = async (daysToKeep = 365) => {
    const date = new Date();
    date.setDate(date.getDate() - daysToKeep);
    
    return ContentAccessLog.destroy({
      where: {
        accessed_at: { [sequelize.Op.lt]: date },
      },
    });
  };

  return ContentAccessLog;
};
