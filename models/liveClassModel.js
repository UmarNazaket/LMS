module.exports = (sequelize, DataTypes) => {
  const LiveClass = sequelize.define('LiveClass', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    meeting_url: {
      type: DataTypes.STRING(500),
      allowNull: false,
      comment: 'URL for the live class meeting',
    },
    meeting_id: {
      type: DataTypes.STRING(255),
      comment: 'ID of the meeting in the video conferencing platform',
    },
    meeting_password: {
      type: DataTypes.STRING(100),
      comment: 'Password for the meeting (if required)',
    },
    start_time: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 60,
      validate: {
        min: 1,
      },
    },
    status: {
      type: DataTypes.ENUM('scheduled', 'live', 'completed', 'cancelled'),
      defaultValue: 'scheduled',
    },
    recording_url: {
      type: DataTypes.STRING(500),
      comment: 'URL to the recorded session (if available)',
    },
    is_recurring: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    recurrence_pattern: {
      type: DataTypes.STRING(100),
      comment: 'e.g., "DAILY", "WEEKLY", "MONDAY,WEDNESDAY,FRIDAY"',
    },
  }, {
    tableName: 'live_classes',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['course_id', 'start_time'],
      },
      {
        fields: ['instructor_id', 'start_time'],
      },
    ],
  });

  LiveClass.associate = function(models) {
    // Live class belongs to a course
    LiveClass.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Live class is conducted by an instructor
    LiveClass.belongsTo(models.User, {
      foreignKey: 'instructor_id',
      as: 'instructor',
    });

    // Live class has many attendance records
    LiveClass.hasMany(models.LiveClassAttendance, {
      foreignKey: 'live_class_id',
      as: 'attendance',
    });

    // Live class may be associated with a unit (optional)
    LiveClass.belongsTo(models.Unit, {
      foreignKey: 'unit_id',
      as: 'unit',
    });
  };

  // Instance method to check if the class is currently live
  LiveClass.prototype.isLive = function() {
    const now = new Date();
    const endTime = new Date(this.start_time);
    endTime.setMinutes(endTime.getMinutes() + this.duration_minutes);
    
    return this.status === 'live' || 
           (this.status === 'scheduled' && 
            now >= this.start_time && 
            now <= endTime);
  };

  // Hook to update status based on start time and duration
  LiveClass.beforeSave(async (liveClass) => {
    if (liveClass.changed('start_time') || liveClass.changed('duration_minutes') || liveClass.changed('status')) {
      const now = new Date();
      const endTime = new Date(liveClass.start_time);
      endTime.setMinutes(endTime.getMinutes() + liveClass.duration_minutes);
      
      if (liveClass.status !== 'cancelled') {
        if (now >= liveClass.start_time && now <= endTime) {
          liveClass.status = 'live';
        } else if (now > endTime) {
          liveClass.status = 'completed';
        } else {
          liveClass.status = 'scheduled';
        }
      }
    }
  });

  return LiveClass;
};
