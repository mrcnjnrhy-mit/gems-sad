const mongoose = require('mongoose');

const beneficiarySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Beneficiary name is required'],
      trim: true,
      maxlength: 200,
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
    age: {
      type: Number,
      min: 0,
      max: 120,
      default: null,
    },
    age_group: {
      type: String,
      enum: ['Youth (15-24)', 'Adult (25-59)', 'Senior (60+)', 'Child (below 15)', 'Not specified'],
      default: 'Not specified',
    },
    sector: {
      type: String,
      required: [true, 'Sector is required'],
      enum: [
        'Faculty',
        'Staff',
        'Student',
        'Administrator',
        'Community',
        'External Partner',
        'Other',
      ],
    },
    college_or_office: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    contact_number: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    // Programs this beneficiary is linked to
    program_references: [
      {
        program: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Program',
        },
        registered_at: { type: Date, default: Date.now },
        participation_status: {
          type: String,
          enum: ['Registered', 'Attended', 'Completed', 'No Show', 'Cancelled'],
          default: 'Registered',
        },
        notes: { type: String, default: '' },
      },
    ],
    // Events/activities attended
    events: [
      {
        event_name: { type: String, trim: true },
        event_date: { type: Date },
        event_type: {
          type: String,
          enum: ['Training', 'Seminar', 'Workshop', 'Orientation', 'Symposium', 'Other'],
          default: 'Other',
        },
        venue: { type: String, trim: true },
        attended: { type: Boolean, default: true },
        certificate_issued: { type: Boolean, default: false },
      },
    ],
    academic_year: {
      type: String,
      default: () => {
        const now = new Date();
        const year = now.getFullYear();
        return now.getMonth() + 1 >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
      },
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    is_anonymized: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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
beneficiarySchema.index({ sex: 1 });
beneficiarySchema.index({ sector: 1 });
beneficiarySchema.index({ college_or_office: 1 });
beneficiarySchema.index({ academic_year: 1 });
beneficiarySchema.index({ isDeleted: 1 });
beneficiarySchema.index({ 'program_references.program': 1 });
beneficiarySchema.index({ name: 'text', college_or_office: 'text' });

// ─── Virtuals ──────────────────────────────────────────────────────────────────
beneficiarySchema.virtual('total_programs').get(function () {
  return this.program_references ? this.program_references.length : 0;
});

beneficiarySchema.virtual('total_events').get(function () {
  return this.events ? this.events.length : 0;
});

// ─── Query Middleware ─────────────────────────────────────────────────────────
beneficiarySchema.pre(/^find/, function (next) {
  if (this.getOptions().includeDeleted) return next();
  this.where({ isDeleted: false });
  next();
});

const Beneficiary = mongoose.model('Beneficiary', beneficiarySchema);
module.exports = Beneficiary;
