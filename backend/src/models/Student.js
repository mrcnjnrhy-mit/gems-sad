const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    student_id: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    first_name: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      maxlength: 100,
    },
    middle_name: {
      type: String,
      trim: true,
      default: '',
    },
    last_name: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: 100,
    },
    sex: {
      type: String,
      required: [true, 'Sex is required'],
      enum: ['Male', 'Female', 'Prefer not to say'],
    },
    gender_identity: {
      type: String,
      enum: ['Man', 'Woman', 'Non-binary', 'Transgender Man', 'Transgender Woman', 'Genderqueer', 'Prefer not to say', 'Other'],
      default: 'Prefer not to say',
    },
    birth_date: {
      type: Date,
      default: null,
    },
    course: {
      type: String,
      required: [true, 'Course is required'],
      trim: true,
    },
    college: {
      type: String,
      required: [true, 'College is required'],
      trim: true,
    },
    year_level: {
      type: String,
      required: [true, 'Year level is required'],
      enum: ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate'],
    },
    scholarship_type: {
      type: String,
      enum: ['None', 'CHED', 'DOST', 'University', 'Local Government', 'Private', 'Other'],
      default: 'None',
    },
    gad_activity_flag: {
      type: Boolean,
      default: false,
    },
    gad_activities: [
      {
        activity_name: String,
        date: Date,
        description: String,
      },
    ],
    academic_year: {
      type: String,
      required: true,
      default: () => {
        const now = new Date();
        const year = now.getFullYear();
        return now.getMonth() + 1 >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
      },
    },
    semester: {
      type: String,
      enum: ['1st Semester', '2nd Semester', 'Summer'],
      default: '1st Semester',
    },
    status: {
      type: String,
      enum: ['Enrolled', 'Graduated', 'Dropped', 'Leave of Absence', 'Transferee'],
      default: 'Enrolled',
    },
    // Privacy - anonymization
    is_anonymized: {
      type: Boolean,
      default: false,
    },
    anonymized_at: {
      type: Date,
      default: null,
    },
    anonymized_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Soft delete
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
// student_id has unique:true on field definition
studentSchema.index({ college: 1 });
studentSchema.index({ course: 1 });
studentSchema.index({ sex: 1 });
studentSchema.index({ year_level: 1 });
studentSchema.index({ academic_year: 1 });
studentSchema.index({ semester: 1 });
studentSchema.index({ gad_activity_flag: 1 });
studentSchema.index({ is_anonymized: 1 });
studentSchema.index({ isDeleted: 1 });
studentSchema.index({
  first_name: 'text',
  last_name: 'text',
  student_id: 'text',
  course: 'text',
});

// ─── Virtuals ──────────────────────────────────────────────────────────────────
studentSchema.virtual('full_name').get(function () {
  if (this.is_anonymized) return 'Anonymized Student';
  return [this.first_name, this.middle_name, this.last_name].filter(Boolean).join(' ');
});

studentSchema.virtual('age').get(function () {
  if (!this.birth_date) return null;
  const today = new Date();
  const birth = new Date(this.birth_date);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
});

// ─── Query Middleware ─────────────────────────────────────────────────────────
studentSchema.pre(/^find/, function (next) {
  if (this.getOptions().includeDeleted) return next();
  this.where({ isDeleted: false });
  next();
});

const Student = mongoose.model('Student', studentSchema);
module.exports = Student;
