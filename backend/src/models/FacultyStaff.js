const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     FacultyStaff:
 *       type: object
 *       required:
 *         - employee_id
 *         - first_name
 *         - last_name
 *         - sex
 *         - department
 *         - college
 *         - employment_type
 *         - position
 *       properties:
 *         employee_id:
 *           type: string
 *         first_name:
 *           type: string
 *         last_name:
 *           type: string
 *         sex:
 *           type: string
 *           enum: [Male, Female, Prefer not to say]
 *         college:
 *           type: string
 *         employment_type:
 *           type: string
 *           enum: [Full-time, Part-time, Contract of Service, Job Order]
 */

const facultyStaffSchema = new mongoose.Schema(
  {
    employee_id: {
      type: String,
      required: [true, 'Employee ID is required'],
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
      maxlength: 100,
      default: '',
    },
    last_name: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: 100,
    },
    suffix: {
      type: String,
      trim: true,
      enum: ['', 'Jr.', 'Sr.', 'II', 'III', 'IV'],
      default: '',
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
    civil_status: {
      type: String,
      enum: ['Single', 'Married', 'Widowed', 'Separated', 'Divorced'],
      default: 'Single',
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    college: {
      type: String,
      required: [true, 'College is required'],
      trim: true,
    },
    employment_type: {
      type: String,
      required: [true, 'Employment type is required'],
      enum: ['Full-time', 'Part-time', 'Contract of Service', 'Job Order'],
    },
    position: {
      type: String,
      required: [true, 'Position is required'],
      trim: true,
    },
    rank: {
      type: String,
      trim: true,
      default: '',
    },
    highest_education: {
      type: String,
      enum: ['', 'Bachelor\'s Degree', 'Master\'s Degree', 'Doctorate', 'Post-Doctorate'],
      default: '',
    },
    gad_training_flag: {
      type: Boolean,
      default: false,
    },
    gad_training_date: {
      type: Date,
      default: null,
    },
    gad_committee_flag: {
      type: Boolean,
      default: false,
    },
    gad_committee_role: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email'],
      default: '',
    },
    mobile_number: {
      type: String,
      trim: true,
      match: [/^[0-9+\-() ]{7,20}$/, 'Please provide a valid mobile number'],
      default: '',
    },
    academic_year: {
      type: String,
      default: () => {
        const now = new Date();
        const year = now.getFullYear();
        return now.getMonth() + 1 >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
      },
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'On Leave', 'Retired', 'Resigned'],
      default: 'Active',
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
// employee_id has unique:true on field; compound index for name sort
facultyStaffSchema.index({ last_name: 1, first_name: 1 });
facultyStaffSchema.index({ college: 1 });
facultyStaffSchema.index({ department: 1 });
facultyStaffSchema.index({ sex: 1 });
facultyStaffSchema.index({ employment_type: 1 });
facultyStaffSchema.index({ isDeleted: 1 });
facultyStaffSchema.index({ academic_year: 1 });
facultyStaffSchema.index({ gad_training_flag: 1 });
facultyStaffSchema.index({ gad_committee_flag: 1 });
// Text index for full-text search
facultyStaffSchema.index({
  first_name: 'text',
  last_name: 'text',
  employee_id: 'text',
  department: 'text',
  position: 'text',
});

// ─── Virtuals ──────────────────────────────────────────────────────────────────
facultyStaffSchema.virtual('full_name').get(function () {
  const parts = [this.first_name, this.middle_name, this.last_name, this.suffix];
  return parts.filter(Boolean).join(' ');
});

facultyStaffSchema.virtual('age').get(function () {
  if (!this.birth_date) return null;
  const today = new Date();
  const birth = new Date(this.birth_date);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
});

// ─── Query Middleware (exclude soft-deleted) ───────────────────────────────────
facultyStaffSchema.pre(/^find/, function (next) {
  if (this.getOptions().includeDeleted) return next();
  this.where({ isDeleted: false });
  next();
});

const FacultyStaff = mongoose.model('FacultyStaff', facultyStaffSchema);
module.exports = FacultyStaff;
