module.exports = (sequelize, DataTypes) => {
  const LiveClassAttendance = sequelize.define('LiveClassAttendance', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    join_time: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    leave_time: {
      type: DataTypes.DATE,
      comment: 'When the student left the live class',
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
      },
      comment: 'Total minutes attended',
    },
    status: {
      type: DataTypes.ENUM('present', 'late', 'absent', 'left_early'),
      defaultValue: 'present',
    },
    device_info: {
      type: DataTypes.JSONB,
      comment: 'Device and browser information when attending',
    },
    ip_address: {
      type: DataTypes.STRING(45),
      comment: 'IP address of the attendee',
    },
  }, {
    tableName: 'live_class_attendance',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['live_class_id', 'student_id'],
      },
    ],
  });

  LiveClassAttendance.associate = function(models) {
    // Attendance record is for a specific live class
    LiveClassAttendance.belongsTo(models.LiveClass, {
      foreignKey: 'live_class_id',
      as: 'liveClass',
    });

    // Attendance record is for a specific student
    LiveClassAttendance.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });
  };

  // Hook to calculate duration when leave_time is set
  LiveClassAttendance.beforeSave(async (attendance) => {
    if (attendance.changed('leave_time') && attendance.leave_time) {
      const joinTime = new Date(attendance.join_time);
      const leaveTime = new Date(attendance.leave_time);
      const durationMs = leaveTime - joinTime;
      attendance.duration_minutes = Math.floor(durationMs / (1000 * 60));
      
      // Update status based on duration
      if (attendance.duration_minutes < 30) { // Assuming 30 minutes is the threshold for 'left_early'
        attendance.status = 'left_early';
      } else {
        attendance.status = 'present';
      }
    }
  });

  return LiveClassAttendance;
};
