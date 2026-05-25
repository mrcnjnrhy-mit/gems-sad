const FacultyStaff = require('../models/FacultyStaff');
const Student = require('../models/Student');
const Program = require('../models/Program');
const Beneficiary = require('../models/Beneficiary');
const AuditLog = require('../models/AuditLog');
const { getCurrentAcademicYear } = require('../utils/helpers');

/**
 * @swagger
 * /dashboard/stats:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get dashboard KPI statistics
 *     parameters:
 *       - in: query
 *         name: academic_year
 *         schema:
 *           type: string
 *       - in: query
 *         name: semester
 *         schema:
 *           type: string
 *       - in: query
 *         name: college
 *         schema:
 *           type: string
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const { academic_year, semester, college } = req.query;

    // When no year is specified we show all-time totals.
    // Only narrow by year when the caller explicitly passes one.
    const yearFilter = academic_year ? { academic_year } : {};

    // Build per-collection filters
    const facultyFilter = { ...yearFilter };
    const studentFilter = { ...yearFilter };
    const programFilter = { ...yearFilter };
    const beneficiaryFilter = { ...yearFilter };

    if (college) {
      facultyFilter.college = college;
      studentFilter.college = college;
    }
    if (semester) studentFilter.semester = semester;

    // Run all queries in parallel for performance
    const [
      facultyStats,
      studentStats,
      programStats,
      beneficiaryStats,
      recentActivity,
      availableYears,
    ] = await Promise.all([
      // Faculty sex disaggregation
      FacultyStaff.aggregate([
        { $match: { ...facultyFilter, isDeleted: false } },
        { $group: { _id: '$sex', count: { $sum: 1 } } },
      ]),

      // Student sex disaggregation
      Student.aggregate([
        { $match: { ...studentFilter, isDeleted: false } },
        { $group: { _id: '$sex', count: { $sum: 1 } } },
      ]),

      // Program status / budget breakdown
      Program.aggregate([
        { $match: { ...programFilter, isDeleted: false } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            total_budget: { $sum: '$budget' },
            total_utilized: { $sum: '$budget_utilized' },
          },
        },
      ]),

      // Beneficiary sex disaggregation
      Beneficiary.aggregate([
        { $match: { ...beneficiaryFilter, isDeleted: false } },
        { $group: { _id: '$sex', count: { $sum: 1 } } },
      ]),

      // Recent audit logs
      AuditLog.find({ status: 'SUCCESS' })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('user_info action entity description createdAt'),

      // Distinct academic years that actually have data (for the UI dropdown)
      FacultyStaff.distinct('academic_year').then((yrs) =>
        yrs.filter(Boolean).sort().reverse()
      ),
    ]);

    // Process faculty stats
    const facultyByGender = { Male: 0, Female: 0, 'Prefer not to say': 0 };
    facultyStats.forEach((s) => {
      if (s._id in facultyByGender) facultyByGender[s._id] = s.count;
    });
    const totalFaculty = Object.values(facultyByGender).reduce((a, b) => a + b, 0);

    // Process student stats
    const studentByGender = { Male: 0, Female: 0, 'Prefer not to say': 0 };
    studentStats.forEach((s) => {
      if (s._id in studentByGender) studentByGender[s._id] = s.count;
    });
    const totalStudents = Object.values(studentByGender).reduce((a, b) => a + b, 0);

    // Process program stats
    let totalPrograms = 0;
    let ongoingPrograms = 0;
    let totalBudget = 0;
    let totalUtilized = 0;
    programStats.forEach((p) => {
      totalPrograms += p.count;
      if (p._id === 'Ongoing') ongoingPrograms = p.count;
      totalBudget += p.total_budget;
      totalUtilized += p.total_utilized;
    });

    // Process beneficiary stats
    const beneficiaryByGender = { Male: 0, Female: 0, 'Prefer not to say': 0 };
    beneficiaryStats.forEach((b) => {
      if (b._id in beneficiaryByGender) beneficiaryByGender[b._id] = b.count;
    });
    const totalBeneficiaries = Object.values(beneficiaryByGender).reduce((a, b) => a + b, 0);

    // Gender participation rate
    const totalPersons = totalFaculty + totalStudents;
    const femaleCount = facultyByGender.Female + studentByGender.Female;
    const participationRate = totalPersons > 0 ? ((femaleCount / totalPersons) * 100).toFixed(1) : 0;

    res.status(200).json({
      success: true,
      data: {
        // Reflects the filter actually applied; "All Years" when none was specified
        academic_year: academic_year || 'All Years',
        available_years: availableYears,
        kpis: {
          totalFaculty,
          totalStudents,
          totalPrograms,
          totalBeneficiaries,
          ongoingPrograms,
          totalBudget,
          budgetUtilizationRate: totalBudget > 0 ? ((totalUtilized / totalBudget) * 100).toFixed(1) : 0,
          participationRate: parseFloat(participationRate),
        },
        genderDistribution: {
          faculty: {
            male: facultyByGender.Male,
            female: facultyByGender.Female,
            other: facultyByGender['Prefer not to say'],
            total: totalFaculty,
          },
          students: {
            male: studentByGender.Male,
            female: studentByGender.Female,
            other: studentByGender['Prefer not to say'],
            total: totalStudents,
          },
          beneficiaries: {
            male: beneficiaryByGender.Male,
            female: beneficiaryByGender.Female,
            other: beneficiaryByGender['Prefer not to say'],
            total: totalBeneficiaries,
          },
        },
        programStatus: programStats,
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get department/college breakdown
 */
const getDepartmentBreakdown = async (req, res, next) => {
  try {
    const { academic_year, type = 'faculty' } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    let Model = type === 'student' ? Student : FacultyStaff;

    const breakdown = await Model.aggregate([
      { $match: { academic_year: currentYear, isDeleted: false } },
      {
        $group: {
          _id: {
            college: '$college',
            sex: '$sex',
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.college',
          genders: {
            $push: {
              sex: '$_id.sex',
              count: '$count',
            },
          },
          total: { $sum: '$count' },
        },
      },
      { $sort: { total: -1 } },
    ]);

    // Reshape data for charts
    const chartData = breakdown.map((dept) => {
      const genderMap = { Male: 0, Female: 0, 'Prefer not to say': 0 };
      dept.genders.forEach((g) => {
        if (g.sex in genderMap) genderMap[g.sex] = g.count;
      });
      return {
        college: dept._id || 'Unknown',
        male: genderMap.Male,
        female: genderMap.Female,
        other: genderMap['Prefer not to say'],
        total: dept.total,
      };
    });

    res.status(200).json({ success: true, data: chartData });
  } catch (error) {
    next(error);
  }
};

/**
 * Get trend data (by academic year)
 */
const getTrendData = async (req, res, next) => {
  try {
    const years = [];
    const currentYear = new Date().getFullYear();
    for (let i = 4; i >= 0; i--) {
      years.push(`${currentYear - i}-${currentYear - i + 1}`);
    }

    const trendData = await Promise.all(
      years.map(async (year) => {
        const [faculty, students, programs, beneficiaries] = await Promise.all([
          FacultyStaff.countDocuments({ academic_year: year, isDeleted: false }),
          Student.countDocuments({ academic_year: year, isDeleted: false }),
          Program.countDocuments({ academic_year: year, isDeleted: false }),
          Beneficiary.countDocuments({ academic_year: year, isDeleted: false }),
        ]);
        return { year, faculty, students, programs, beneficiaries };
      })
    );

    res.status(200).json({ success: true, data: trendData });
  } catch (error) {
    next(error);
  }
};

/**
 * Get GAD training statistics
 */
const getGADTrainingStats = async (req, res, next) => {
  try {
    const { academic_year } = req.query;
    const currentYear = academic_year || getCurrentAcademicYear();

    const stats = await FacultyStaff.aggregate([
      { $match: { academic_year: currentYear, isDeleted: false } },
      {
        $group: {
          _id: {
            sex: '$sex',
            gad_training: '$gad_training_flag',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // Reshape
    const result = {
      trained_male: 0,
      trained_female: 0,
      trained_other: 0,
      untrained_male: 0,
      untrained_female: 0,
      untrained_other: 0,
    };

    stats.forEach((s) => {
      const key = s._id.gad_training ? 'trained' : 'untrained';
      const genderMap = { Male: 'male', Female: 'female', 'Prefer not to say': 'other' };
      const gender = genderMap[s._id.sex] || 'other';
      result[`${key}_${gender}`] = s.count;
    });

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDepartmentBreakdown,
  getTrendData,
  getGADTrainingStats,
};
