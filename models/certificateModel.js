module.exports = (sequelize, DataTypes) => {
  const Certificate = sequelize.define('Certificate', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    certificate_number: {
      type: DataTypes.STRING(100),
      unique: true,
      allowNull: false,
      comment: 'Unique certificate identifier/number',
    },
    issue_date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    expiry_date: {
      type: DataTypes.DATE,
      comment: 'Optional expiry date for time-limited certificates',
    },
    certificate_url: {
      type: DataTypes.STRING(500),
      comment: 'URL to the generated certificate file (PDF/image)',
    },
    verification_code: {
      type: DataTypes.STRING(100),
      unique: true,
      comment: 'Unique code for certificate verification',
    },
    status: {
      type: DataTypes.ENUM('active', 'revoked', 'expired'),
      defaultValue: 'active',
    },
    metadata: {
      type: DataTypes.JSONB,
      comment: 'Additional certificate data (template used, custom fields, etc.)',
    },
    completion_date: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'When the course was completed',
    },
    final_grade: {
      type: DataTypes.DECIMAL(5, 2),
      comment: 'Final grade/score achieved (if applicable)',
    },
  }, {
    tableName: 'certificates',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['verification_code'],
      },
      {
        fields: ['student_id', 'course_id'],
      },
    ],
  });

  Certificate.associate = function(models) {
    // Certificate is issued to a student
    Certificate.belongsTo(models.User, {
      foreignKey: 'student_id',
      as: 'student',
    });

    // Certificate is for a specific course
    Certificate.belongsTo(models.Course, {
      foreignKey: 'course_id',
      as: 'course',
    });

    // Certificate is issued by an admin/instructor
    Certificate.belongsTo(models.User, {
      foreignKey: 'issued_by',
      as: 'issuer',
    });

    // Certificate is associated with an enrollment
    Certificate.belongsTo(models.Enrollment, {
      foreignKey: 'enrollment_id',
      as: 'enrollment',
    });
  };

  // Generate a unique certificate number
  Certificate.generateCertificateNumber = async function() {
    const prefix = 'CERT';
    const randomString = Math.random().toString(36).substring(2, 10).toUpperCase();
    const timestamp = Date.now().toString(36).toUpperCase();
    return `${prefix}-${timestamp}-${randomString}`;
  };

  // Generate a verification code
  Certificate.generateVerificationCode = function() {
    return Math.random().toString(36).substring(2, 10).toUpperCase() + 
           Date.now().toString(36).toUpperCase();
  };

  // Hook to generate certificate number and verification code before creation
  Certificate.beforeCreate(async (certificate) => {
    if (!certificate.certificate_number) {
      certificate.certificate_number = await Certificate.generateCertificateNumber();
    }
    if (!certificate.verification_code) {
      certificate.verification_code = Certificate.generateVerificationCode();
    }
  });

  // Instance method to check if certificate is valid
  Certificate.prototype.isValid = function() {
    if (this.status !== 'active') {
      return false;
    }
    if (this.expiry_date && new Date() > new Date(this.expiry_date)) {
      return false;
    }
    return true;
  };

  return Certificate;
};
