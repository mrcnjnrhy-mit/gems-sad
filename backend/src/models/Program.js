const mongoose = require('mongoose');

const programSchema = new mongoose.Schema(
  {
    program_code: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Program title is required'],
      trim: true,
      maxlength: [300, 'Title cannot exceed 300 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    objectives: [
      {
        type: String,
        trim: true,
      },
    ],
    implementing_unit: {
      type: String,
      required: [true, 'Implementing unit is required'],
      trim: true,
    },
    college: {
      type: String,
      trim: true,
      default: '',
    },
    budget: {
      type: Number,
      default: 0,
      min: [0, 'Budget cannot be negative'],
    },
    budget_utilized: {
      type: Number,
      default: 0,
      min: [0, 'Budget utilized cannot be negative'],
    },
    funding_source: {
      type: String,
      enum: ['GAA', 'SUC Fund', 'External Grant', 'Donor', 'Other'],
      default: 'GAA',
    },
    start_date: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    end_date: {
      type: Date,
      required: [true, 'End date is required'],
    },
    compliance_classification: {
      type: String,
      enum: [
        'Women Empowerment',
        'Gender Equality',
        'Anti-VAWC',
        'Gender-Fair Education',
        'GAD Mainstreaming',
        'Capacity Building',
        'Research',
        'Advocacy',
        'Other',
      ],
      required: [true, 'Compliance classification is required'],
    },
    status: {
      type: String,
      enum: ['Draft', 'Proposed', 'Approved', 'Ongoing', 'Completed', 'Cancelled', 'On Hold'],
      default: 'Draft',
    },
    approval_status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approved_at: {
      type: Date,
      default: null,
    },
    target_beneficiaries: {
      male: { type: Number, default: 0 },
      female: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    actual_beneficiaries: {
      male: { type: Number, default: 0 },
      female: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    beneficiaries: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Beneficiary',
      },
    ],
    deliverables: [
      {
        description: { type: String, trim: true },
        target_date: { type: Date },
        status: {
          type: String,
          enum: ['Pending', 'In Progress', 'Completed'],
          default: 'Pending',
        },
        completed_date: { type: Date, default: null },
      },
    ],
    indicators: [
      {
        indicator: String,
        baseline: String,
        target: String,
        actual: String,
      },
    ],
    academic_year: {
      type: String,
      required: true,
    },
    semester: {
      type: String,
      enum: ['1st Semester', '2nd Semester', 'Summer', 'Annual', 'Multi-year'],
      default: 'Annual',
    },
    tags: [{ type: String, trim: true }],
    attachments: [
      {
        filename: String,
        path: String,
        uploaded_at: { type: Date, default: Date.now },
      },
    ],
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
// program_code has unique:true on field definition
programSchema.index({ status: 1 });
programSchema.index({ compliance_classification: 1 });
programSchema.index({ academic_year: 1 });
programSchema.index({ college: 1 });
programSchema.index({ start_date: 1, end_date: 1 });
programSchema.index({ isDeleted: 1 });
programSchema.index({ title: 'text', description: 'text' });

// ─── Virtuals ──────────────────────────────────────────────────────────────────
programSchema.virtual('budget_remaining').get(function () {
  return this.budget - this.budget_utilized;
});

programSchema.virtual('budget_utilization_rate').get(function () {
  if (!this.budget) return 0;
  return ((this.budget_utilized / this.budget) * 100).toFixed(2);
});

programSchema.virtual('duration_days').get(function () {
  if (!this.start_date || !this.end_date) return null;
  return Math.ceil((this.end_date - this.start_date) / (1000 * 60 * 60 * 24));
});

programSchema.virtual('beneficiary_count').get(function () {
  return this.beneficiaries ? this.beneficiaries.length : 0;
});

// ─── Pre-save: Auto-generate program code ──────────────────────────────────────
programSchema.pre('save', async function (next) {
  if (this.isNew && !this.program_code) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Program').countDocuments();
    this.program_code = `GAD-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// ─── Query Middleware ─────────────────────────────────────────────────────────
programSchema.pre(/^find/, function (next) {
  if (this.getOptions().includeDeleted) return next();
  this.where({ isDeleted: false });
  next();
});

const Program = mongoose.model('Program', programSchema);
module.exports = Program;
