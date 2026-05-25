const FacultyStaff = require('../models/FacultyStaff');
const Student = require('../models/Student');
const Program = require('../models/Program');
const Beneficiary = require('../models/Beneficiary');
const AuditLog = require('../models/AuditLog');
const { generateCSV, generateExcel } = require('../services/csvService');
const { getClientIP, getCurrentAcademicYear } = require('../utils/helpers');
const ApiError = require('../utils/ApiError');

/**
 * Faculty Sex-Disaggregated Report
 */
const generateFacultyReport = async (req, res, next) => {
  try {
    const { format = 'excel', academic_year, college, sex, employment_type } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    const filter = { academic_year: currentYear };
    if (college) filter.college = college;
    if (sex) filter.sex = sex;
    if (employment_type) filter.employment_type = employment_type;
    if (req.collegeFilter) filter.college = req.collegeFilter;

    const faculty = await FacultyStaff.find(filter).sort({ college: 1, last_name: 1 }).lean();

    const columns = [
      { key: 'employee_id', header: 'Employee ID' },
      { key: 'last_name', header: 'Last Name' },
      { key: 'first_name', header: 'First Name' },
      { key: 'middle_name', header: 'Middle Name' },
      { key: 'sex', header: 'Sex' },
      { key: 'gender_identity', header: 'Gender Identity' },
      { key: 'civil_status', header: 'Civil Status' },
      { key: 'college', header: 'College' },
      { key: 'department', header: 'Department' },
      { key: 'position', header: 'Position' },
      { key: 'employment_type', header: 'Employment Type' },
      { key: 'gad_training_flag', header: 'GAD Training', accessor: (r) => r.gad_training_flag ? 'Yes' : 'No' },
      { key: 'gad_committee_flag', header: 'GAD Committee', accessor: (r) => r.gad_committee_flag ? 'Yes' : 'No' },
      { key: 'status', header: 'Status' },
      { key: 'academic_year', header: 'Academic Year' },
    ];

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'REPORT_GENERATED',
      entity: 'FacultyStaff',
      description: `Generated faculty report (${format}) - ${faculty.length} records`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    if (format === 'csv') {
      const csvData = await generateCSV(faculty, columns);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=faculty_report_${currentYear}.csv`);
      return res.status(200).send(csvData);
    }

    const excelBuffer = generateExcel([
      { name: 'Faculty & Staff', data: faculty, columns },
    ]);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=faculty_report_${currentYear}.xlsx`);
    return res.status(200).send(excelBuffer);
  } catch (error) {
    next(error);
  }
};

/**
 * Student Demographics Report
 */
const generateStudentReport = async (req, res, next) => {
  try {
    const { format = 'excel', academic_year, college, sex, year_level, semester } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    const filter = { academic_year: currentYear };
    if (college) filter.college = college;
    if (sex) filter.sex = sex;
    if (year_level) filter.year_level = year_level;
    if (semester) filter.semester = semester;
    if (req.collegeFilter) filter.college = req.collegeFilter;

    const students = await Student.find(filter).sort({ college: 1, last_name: 1 }).lean();

    const columns = [
      { key: 'student_id', header: 'Student ID', accessor: (r) => r.is_anonymized ? r.student_id.slice(0, 4) + '****' : r.student_id },
      { key: 'last_name', header: 'Last Name', accessor: (r) => r.is_anonymized ? '***' : r.last_name },
      { key: 'first_name', header: 'First Name', accessor: (r) => r.is_anonymized ? '***' : r.first_name },
      { key: 'sex', header: 'Sex' },
      { key: 'gender_identity', header: 'Gender Identity' },
      { key: 'college', header: 'College' },
      { key: 'course', header: 'Course' },
      { key: 'year_level', header: 'Year Level' },
      { key: 'scholarship_type', header: 'Scholarship' },
      { key: 'gad_activity_flag', header: 'GAD Activity', accessor: (r) => r.gad_activity_flag ? 'Yes' : 'No' },
      { key: 'academic_year', header: 'Academic Year' },
      { key: 'semester', header: 'Semester' },
      { key: 'status', header: 'Status' },
    ];

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'REPORT_GENERATED',
      entity: 'Student',
      description: `Generated student report (${format}) - ${students.length} records`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    if (format === 'csv') {
      const csvData = await generateCSV(students, columns);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=student_report_${currentYear}.csv`);
      return res.status(200).send(csvData);
    }

    const excelBuffer = generateExcel([{ name: 'Students', data: students, columns }]);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=student_report_${currentYear}.xlsx`);
    return res.status(200).send(excelBuffer);
  } catch (error) {
    next(error);
  }
};

/**
 * GAD Program Budget Utilization Report
 */
const generateProgramReport = async (req, res, next) => {
  try {
    const { format = 'excel', academic_year, status } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    const filter = { academic_year: currentYear };
    if (status) filter.status = status;

    const programs = await Program.find(filter).sort({ compliance_classification: 1 }).lean();

    const columns = [
      { key: 'program_code', header: 'Program Code' },
      { key: 'title', header: 'Title' },
      { key: 'compliance_classification', header: 'Classification' },
      { key: 'implementing_unit', header: 'Implementing Unit' },
      { key: 'budget', header: 'Budget (PHP)' },
      { key: 'budget_utilized', header: 'Utilized (PHP)' },
      { key: 'budget_remaining', header: 'Remaining (PHP)', accessor: (r) => r.budget - r.budget_utilized },
      { key: 'utilization_rate', header: 'Utilization %', accessor: (r) => r.budget > 0 ? ((r.budget_utilized / r.budget) * 100).toFixed(2) : '0.00' },
      { key: 'funding_source', header: 'Funding Source' },
      { key: 'status', header: 'Status' },
      { key: 'start_date', header: 'Start Date', accessor: (r) => r.start_date ? new Date(r.start_date).toLocaleDateString() : '' },
      { key: 'end_date', header: 'End Date', accessor: (r) => r.end_date ? new Date(r.end_date).toLocaleDateString() : '' },
    ];

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'REPORT_GENERATED',
      entity: 'Program',
      description: `Generated program report (${format}) - ${programs.length} records`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    if (format === 'csv') {
      const csvData = await generateCSV(programs, columns);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=program_report_${currentYear}.csv`);
      return res.status(200).send(csvData);
    }

    const excelBuffer = generateExcel([{ name: 'GAD Programs', data: programs, columns }]);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=program_report_${currentYear}.xlsx`);
    return res.status(200).send(excelBuffer);
  } catch (error) {
    next(error);
  }
};

/**
 * Beneficiary Statistics Report
 */
const generateBeneficiaryReport = async (req, res, next) => {
  try {
    const { format = 'excel', academic_year, sector, sex } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    const filter = { academic_year: currentYear };
    if (sector) filter.sector = sector;
    if (sex) filter.sex = sex;

    const beneficiaries = await Beneficiary.find(filter).lean();

    const columns = [
      { key: 'name', header: 'Name' },
      { key: 'sex', header: 'Sex' },
      { key: 'age', header: 'Age' },
      { key: 'age_group', header: 'Age Group' },
      { key: 'sector', header: 'Sector' },
      { key: 'college_or_office', header: 'College/Office' },
      { key: 'program_count', header: 'Programs Participated', accessor: (r) => r.program_references?.length || 0 },
      { key: 'event_count', header: 'Events Attended', accessor: (r) => r.events?.length || 0 },
      { key: 'academic_year', header: 'Academic Year' },
    ];

    if (format === 'csv') {
      const csvData = await generateCSV(beneficiaries, columns);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=beneficiary_report_${currentYear}.csv`);
      return res.status(200).send(csvData);
    }

    const excelBuffer = generateExcel([{ name: 'Beneficiaries', data: beneficiaries, columns }]);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=beneficiary_report_${currentYear}.xlsx`);
    return res.status(200).send(excelBuffer);
  } catch (error) {
    next(error);
  }
};

/**
 * Comprehensive GAD Annual Report
 */
const generateAnnualReport = async (req, res, next) => {
  try {
    const { academic_year } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    const [faculty, students, programs, beneficiaries] = await Promise.all([
      FacultyStaff.find({ academic_year: currentYear }).lean(),
      Student.find({ academic_year: currentYear }).lean(),
      Program.find({ academic_year: currentYear }).lean(),
      Beneficiary.find({ academic_year: currentYear }).lean(),
    ]);

    const facultyColumns = [
      { key: 'employee_id', header: 'Employee ID' },
      { key: 'full_name', header: 'Name', accessor: (r) => `${r.first_name} ${r.last_name}` },
      { key: 'sex', header: 'Sex' },
      { key: 'college', header: 'College' },
      { key: 'department', header: 'Department' },
      { key: 'position', header: 'Position' },
      { key: 'employment_type', header: 'Employment Type' },
      { key: 'gad_training_flag', header: 'GAD Training', accessor: (r) => r.gad_training_flag ? 'Yes' : 'No' },
    ];

    const studentColumns = [
      { key: 'student_id', header: 'Student ID' },
      { key: 'sex', header: 'Sex' },
      { key: 'college', header: 'College' },
      { key: 'course', header: 'Course' },
      { key: 'year_level', header: 'Year Level' },
      { key: 'scholarship_type', header: 'Scholarship' },
      { key: 'gad_activity_flag', header: 'GAD Activity', accessor: (r) => r.gad_activity_flag ? 'Yes' : 'No' },
    ];

    const programColumns = [
      { key: 'program_code', header: 'Code' },
      { key: 'title', header: 'Title' },
      { key: 'compliance_classification', header: 'Classification' },
      { key: 'budget', header: 'Budget' },
      { key: 'budget_utilized', header: 'Utilized' },
      { key: 'status', header: 'Status' },
    ];

    const beneficiaryColumns = [
      { key: 'name', header: 'Name' },
      { key: 'sex', header: 'Sex' },
      { key: 'sector', header: 'Sector' },
      { key: 'college_or_office', header: 'College/Office' },
    ];

    const excelBuffer = generateExcel([
      { name: 'Faculty & Staff', data: faculty, columns: facultyColumns },
      { name: 'Students', data: students, columns: studentColumns },
      { name: 'GAD Programs', data: programs, columns: programColumns },
      { name: 'Beneficiaries', data: beneficiaries, columns: beneficiaryColumns },
    ]);

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'REPORT_GENERATED',
      entity: 'System',
      description: `Generated annual GAD report for ${currentYear}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=GEMS_Annual_Report_${currentYear}.xlsx`);
    res.status(200).send(excelBuffer);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generateFacultyReport,
  generateStudentReport,
  generateProgramReport,
  generateBeneficiaryReport,
  generateAnnualReport,
};
