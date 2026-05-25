require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
require('dotenv').config({ path: require('path').join(__dirname, '../.env.example') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const FacultyStaff = require('../src/models/FacultyStaff');
const Student = require('../src/models/Student');
const Program = require('../src/models/Program');
const Beneficiary = require('../src/models/Beneficiary');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/gems_db';
const CLEAR = process.argv.includes('--clear');

/**
 * Returns the current Philippine academic year, e.g. "2025-2026".
 * August–July maps to AY YYYY–YYYY+1; Jan–July maps to AY YYYY-1–YYYY.
 */
function getCurrentAcademicYear() {
  const now = new Date();
  const year = now.getFullYear();
  return now.getMonth() + 1 >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

const CURRENT_AY = getCurrentAcademicYear();

const COLLEGES = [
  'College of Engineering and Technology',
  'College of Education',
  'College of Business Administration',
  'College of Arts and Sciences',
  'College of Nursing and Allied Health',
  'College of Information Technology',
  'College of Agriculture',
  'Graduate School',
];

const DEPARTMENTS = {
  'College of Engineering and Technology': ['Civil Engineering', 'Mechanical Engineering', 'Electrical Engineering', 'Chemical Engineering'],
  'College of Education': ['Elementary Education', 'Secondary Education', 'Special Education', 'Physical Education'],
  'College of Business Administration': ['Accountancy', 'Business Management', 'Marketing', 'Economics'],
  'College of Arts and Sciences': ['Psychology', 'Communication', 'Philosophy', 'Mathematics', 'Physics'],
  'College of Nursing and Allied Health': ['Nursing', 'Midwifery', 'Medical Technology', 'Pharmacy'],
  'College of Information Technology': ['Computer Science', 'Information Technology', 'Information Systems'],
  'College of Agriculture': ['Agriculture', 'Forestry', 'Veterinary Science'],
  'Graduate School': ['Graduate Studies'],
};

const POSITIONS = ['Professor', 'Associate Professor', 'Assistant Professor', 'Instructor', 'Lecturer', 'Research Fellow', 'Administrative Staff', 'Dean', 'Department Chair'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract of Service', 'Job Order'];
const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const COURSES = [
  'BS Computer Science', 'BS Information Technology', 'BS Civil Engineering',
  'BS Education', 'BS Nursing', 'BS Business Administration', 'BS Psychology',
  'BS Accountancy', 'BA Communication', 'BS Agriculture', 'BS Mechanical Engineering',
];

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randBool(probability = 0.3) {
  return Math.random() < probability;
}

function randDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

const FIRST_NAMES_MALE = ['Jose', 'Juan', 'Miguel', 'Carlos', 'Antonio', 'Eduardo', 'Roberto', 'Manuel', 'Fernando', 'Rafael', 'Andres', 'Emmanuel', 'Gabriel', 'Ivan', 'Luis'];
const FIRST_NAMES_FEMALE = ['Maria', 'Ana', 'Rosa', 'Elena', 'Patricia', 'Luz', 'Carmen', 'Josephine', 'Christine', 'Michelle', 'Jennifer', 'Maricel', 'Rosario', 'Lourdes', 'Gloria'];
const LAST_NAMES = ['Santos', 'Reyes', 'Cruz', 'Garcia', 'Torres', 'Flores', 'De Leon', 'Ramos', 'Bautista', 'Gonzales', 'Lopez', 'Mendoza', 'Rivera', 'Diaz', 'Castillo', 'Morales', 'Villanueva'];

async function seedUsers() {
  console.log('🌱 Seeding users...');

  const users = [
    {
      username: 'superadmin',
      email: 'superadmin@gems.edu.ph',
      password: 'Admin@12345',
      role: 'super_admin',
      firstName: 'System',
      lastName: 'Administrator',
      isActive: true,
    },
    {
      username: 'gad.coordinator',
      email: 'gad@gems.edu.ph',
      password: 'Admin@12345',
      role: 'gad_coordinator',
      firstName: 'Maria',
      lastName: 'Santos',
      isActive: true,
    },
    {
      username: 'encoder1',
      email: 'encoder@gems.edu.ph',
      password: 'Admin@12345',
      role: 'office_encoder',
      firstName: 'Ana',
      lastName: 'Cruz',
      isActive: true,
    },
    {
      username: 'dean.cet',
      email: 'dean.cet@gems.edu.ph',
      password: 'Admin@12345',
      role: 'dean_admin',
      firstName: 'Carlos',
      lastName: 'Reyes',
      college: 'College of Engineering and Technology',
      isActive: true,
    },
    {
      username: 'researcher',
      email: 'researcher@gems.edu.ph',
      password: 'Admin@12345',
      role: 'research_viewer',
      firstName: 'Elena',
      lastName: 'Flores',
      isActive: true,
    },
  ];

  const created = [];
  for (const userData of users) {
    const existing = await User.findOne({ email: userData.email });
    if (!existing) {
      const user = await User.create(userData);
      created.push(user);
    }
  }
  console.log(`  ✅ Created ${created.length} users`);
  return created;
}

async function seedFaculty(adminId) {
  console.log('🌱 Seeding faculty/staff...');

  const faculty = [];
  let counter = 1;

  for (const college of COLLEGES) {
    const depts = DEPARTMENTS[college] || ['General'];
    for (const dept of depts) {
      // Create 3-8 faculty per department
      const count = Math.floor(Math.random() * 6) + 3;
      for (let i = 0; i < count; i++) {
        const isMale = Math.random() > 0.45;
        const firstName = rand(isMale ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE);
        const lastName = rand(LAST_NAMES);
        const sex = isMale ? 'Male' : 'Female';

        faculty.push({
          employee_id: `EMP-${String(counter++).padStart(5, '0')}`,
          first_name: firstName,
          middle_name: rand(LAST_NAMES).charAt(0) + '.',
          last_name: lastName,
          sex,
          gender_identity: 'Prefer not to say',
          birth_date: randDate(new Date('1965-01-01'), new Date('1995-12-31')),
          civil_status: rand(['Single', 'Married', 'Married', 'Married']),
          department: dept,
          college,
          employment_type: rand(['Full-time', 'Full-time', 'Full-time', 'Part-time', 'Contract of Service']),
          position: rand(POSITIONS),
          gad_training_flag: randBool(0.45),
          gad_committee_flag: randBool(0.2),
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(' ', '')}@gems.edu.ph`,
          mobile_number: `09${Math.floor(Math.random() * 900000000 + 100000000)}`,
          academic_year: CURRENT_AY,
          status: rand(['Active', 'Active', 'Active', 'Active', 'On Leave']),
          createdBy: adminId,
        });
      }
    }
  }

  // Insert in batches
  const chunkSize = 50;
  let created = 0;
  for (let i = 0; i < faculty.length; i += chunkSize) {
    const chunk = faculty.slice(i, i + chunkSize);
    await FacultyStaff.insertMany(chunk, { ordered: false }).catch(() => {});
    created += chunk.length;
  }

  console.log(`  ✅ Created ~${created} faculty/staff records`);
}

async function seedStudents(adminId) {
  console.log('🌱 Seeding students...');

  const students = [];
  let counter = 1;

  for (const college of COLLEGES.slice(0, 7)) {
    const count = Math.floor(Math.random() * 100) + 50;
    for (let i = 0; i < count; i++) {
      const isMale = Math.random() > 0.52; // More female students
      const firstName = rand(isMale ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE);
      const lastName = rand(LAST_NAMES);

      students.push({
        student_id: `STU-${String(counter++).padStart(6, '0')}`,
        first_name: firstName,
        last_name: lastName,
        sex: isMale ? 'Male' : 'Female',
        gender_identity: 'Prefer not to say',
        birth_date: randDate(new Date('2000-01-01'), new Date('2008-12-31')),
        course: rand(COURSES),
        college,
        year_level: rand(YEAR_LEVELS),
        scholarship_type: rand(['None', 'None', 'None', 'None', 'CHED', 'DOST', 'University', 'Local Government']),
        gad_activity_flag: randBool(0.35),
        academic_year: CURRENT_AY,
        semester: rand(['1st Semester', '2nd Semester']),
        status: rand(['Enrolled', 'Enrolled', 'Enrolled', 'Enrolled', 'Graduated']),
        createdBy: adminId,
      });
    }
  }

  const chunkSize = 100;
  let created = 0;
  for (let i = 0; i < students.length; i += chunkSize) {
    const chunk = students.slice(i, i + chunkSize);
    await Student.insertMany(chunk, { ordered: false }).catch(() => {});
    created += chunk.length;
  }

  console.log(`  ✅ Created ~${created} student records`);
}

async function seedPrograms(adminId) {
  console.log('🌱 Seeding GAD programs...');

  const programs = [
    {
      title: 'Gender Sensitivity Training for Faculty and Staff',
      objectives: ['Increase GAD awareness', 'Develop gender-sensitive teaching approaches'],
      implementing_unit: 'GAD Office',
      college: '',
      budget: 150000,
      budget_utilized: 120000,
      funding_source: 'GAA',
      start_date: new Date('2024-08-01'),
      end_date: new Date('2024-12-31'),
      compliance_classification: 'Capacity Building',
      status: 'Completed',
      approval_status: 'Approved',
      academic_year: CURRENT_AY,
      semester: '1st Semester',
      actual_beneficiaries: { male: 45, female: 78, total: 123 },
    },
    {
      title: 'Anti-VAWC Seminar Series',
      objectives: ['Raise awareness on RA 9262', 'Provide support mechanisms for VAWC survivors'],
      implementing_unit: 'GAD Office in coordination with Student Affairs',
      budget: 80000,
      budget_utilized: 65000,
      funding_source: 'GAA',
      start_date: new Date('2024-09-01'),
      end_date: new Date('2025-01-31'),
      compliance_classification: 'Anti-VAWC',
      status: 'Ongoing',
      approval_status: 'Approved',
      academic_year: CURRENT_AY,
      semester: 'Annual',
      actual_beneficiaries: { male: 120, female: 250, total: 370 },
    },
    {
      title: 'Women in STEM Leadership Program',
      objectives: ['Empower women in science and technology', 'Provide mentorship and career development'],
      implementing_unit: 'College of Engineering and Technology',
      college: 'College of Engineering and Technology',
      budget: 200000,
      budget_utilized: 85000,
      funding_source: 'External Grant',
      start_date: new Date('2025-01-01'),
      end_date: new Date('2025-12-31'),
      compliance_classification: 'Women Empowerment',
      status: 'Ongoing',
      approval_status: 'Approved',
      academic_year: CURRENT_AY,
      semester: 'Annual',
      actual_beneficiaries: { male: 10, female: 85, total: 95 },
    },
    {
      title: 'GAD Integration in Curriculum',
      objectives: ['Mainstream GAD concepts in syllabi', 'Train faculty on gender-fair education'],
      implementing_unit: 'Office of the Vice President for Academics',
      budget: 120000,
      budget_utilized: 45000,
      funding_source: 'SUC Fund',
      start_date: new Date('2024-06-01'),
      end_date: new Date('2025-05-31'),
      compliance_classification: 'Gender-Fair Education',
      status: 'Ongoing',
      approval_status: 'Approved',
      academic_year: CURRENT_AY,
      semester: 'Annual',
    },
    {
      title: 'Safe Spaces Act Orientation',
      objectives: ['Inform community about RA 11313', 'Establish reporting mechanisms'],
      implementing_unit: 'Student Development and Services Office',
      budget: 50000,
      budget_utilized: 48000,
      funding_source: 'GAA',
      start_date: new Date('2024-08-15'),
      end_date: new Date('2024-10-15'),
      compliance_classification: 'Advocacy',
      status: 'Completed',
      approval_status: 'Approved',
      academic_year: CURRENT_AY,
      semester: '1st Semester',
      actual_beneficiaries: { male: 200, female: 350, total: 550 },
    },
    {
      title: 'Research on Gender Pay Gap in Higher Education',
      objectives: ['Document gender disparities in compensation', 'Recommend policy interventions'],
      implementing_unit: 'Research and Development Office',
      budget: 180000,
      budget_utilized: 20000,
      funding_source: 'External Grant',
      start_date: new Date('2025-01-01'),
      end_date: new Date('2025-12-31'),
      compliance_classification: 'Research',
      status: 'Proposed',
      approval_status: 'Pending',
      academic_year: CURRENT_AY,
      semester: 'Annual',
    },
  ];

  for (const prog of programs) {
    await Program.create({ ...prog, createdBy: adminId });
  }

  console.log(`  ✅ Created ${programs.length} GAD programs`);
}

async function seedBeneficiaries(adminId) {
  console.log('🌱 Seeding beneficiaries...');

  const sectors = ['Faculty', 'Staff', 'Student', 'Administrator'];
  const names_male = ['Jose Santos', 'Juan Cruz', 'Carlos Reyes', 'Miguel Torres', 'Antonio Flores'];
  const names_female = ['Maria Santos', 'Ana Cruz', 'Elena Reyes', 'Patricia Torres', 'Luz Flores'];

  const beneficiaries = [];
  for (let i = 0; i < 80; i++) {
    const isMale = Math.random() > 0.45;
    const college = rand(COLLEGES);
    beneficiaries.push({
      name: rand(isMale ? names_male : names_female) + ` ${rand(LAST_NAMES)}`,
      sex: isMale ? 'Male' : 'Female',
      age: Math.floor(Math.random() * 40) + 18,
      sector: rand(sectors),
      college_or_office: college,
      academic_year: CURRENT_AY,
      createdBy: adminId,
    });
  }

  await Beneficiary.insertMany(beneficiaries, { ordered: false });
  console.log(`  ✅ Created ${beneficiaries.length} beneficiaries`);
}

async function main() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    if (CLEAR) {
      console.log('🗑️  Clearing existing data...');
      await Promise.all([
        User.deleteMany({}),
        FacultyStaff.deleteMany({}),
        Student.deleteMany({}),
        Program.deleteMany({}),
        Beneficiary.deleteMany({}),
      ]);
      console.log('  ✅ Data cleared');
    }

    const users = await seedUsers();
    const adminId = users[0]?._id || (await User.findOne({ role: 'super_admin' }))._id;

    await seedFaculty(adminId);
    await seedStudents(adminId);
    await seedPrograms(adminId);
    await seedBeneficiaries(adminId);

    console.log('\n🎉 Seeding completed successfully!');
    console.log('\n📋 Default login credentials:');
    console.log('  Super Admin:    superadmin@gems.edu.ph / Admin@12345');
    console.log('  GAD Coordinator: gad@gems.edu.ph / Admin@12345');
    console.log('  Encoder:        encoder@gems.edu.ph / Admin@12345');
    console.log('  Dean (CET):     dean.cet@gems.edu.ph / Admin@12345');
    console.log('  Researcher:     researcher@gems.edu.ph / Admin@12345\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

main();
