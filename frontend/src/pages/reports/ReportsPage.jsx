import React, { useState } from 'react';
import { FileText, Download, Users, GraduationCap, BookOpen, Heart, Archive, FileSpreadsheet, FileType2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { reportService } from '../../services/reportService';
import toast from 'react-hot-toast';
import { cn } from '../../utils/cn';

const ACADEMIC_YEARS = ['2025-2026', '2024-2025', '2023-2024', '2022-2023', '2021-2022'];

const REPORT_CARDS = [
  {
    id: 'faculty',
    title: 'Faculty & Staff Report',
    description: 'Sex-disaggregated faculty and staff demographics, GAD training status, employment types',
    icon: Users,
    color: 'blue',
    formats: ['csv', 'excel'],
    filters: ['academic_year', 'college', 'sex', 'employment_type'],
  },
  {
    id: 'students',
    title: 'Student Demographics Report',
    description: 'Student sex-disaggregated data, courses, year levels, scholarship types',
    icon: GraduationCap,
    color: 'purple',
    formats: ['csv', 'excel'],
    filters: ['academic_year', 'college', 'sex', 'year_level', 'semester'],
  },
  {
    id: 'programs',
    title: 'GAD Budget Utilization Report',
    description: 'Program budget allocation, utilization rates, funding sources, compliance classification',
    icon: BookOpen,
    color: 'emerald',
    formats: ['csv', 'excel'],
    filters: ['academic_year', 'status'],
  },
  {
    id: 'beneficiaries',
    title: 'Beneficiary Statistics Report',
    description: 'Beneficiary demographics, program participation, event attendance',
    icon: Heart,
    color: 'red',
    formats: ['csv', 'excel'],
    filters: ['academic_year', 'sector', 'sex'],
  },
  {
    id: 'annual',
    title: 'Annual GAD Report',
    description: 'Comprehensive annual report with all data: faculty, students, programs, beneficiaries',
    icon: Archive,
    color: 'yellow',
    formats: ['excel'],
    filters: ['academic_year'],
    highlight: true,
  },
];

const COLOR_MAP = {
  blue: { icon: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/30', border: 'border-blue-200 dark:border-blue-800' },
  purple: { icon: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/30', border: 'border-purple-200 dark:border-purple-800' },
  emerald: { icon: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/30', border: 'border-emerald-200 dark:border-emerald-800' },
  red: { icon: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/30', border: 'border-red-200 dark:border-red-800' },
  yellow: { icon: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/30', border: 'border-yellow-200 dark:border-yellow-800' },
};

function ReportCard({ report, onGenerate, loading }) {
  const [localFilters, setLocalFilters] = useState({ academic_year: '2024-2025', format: 'excel' });
  const colors = COLOR_MAP[report.color];
  const Icon = report.icon;

  const hasFilter = (name) => report.filters?.includes(name);

  return (
    <div className={cn(
      'card p-5 flex flex-col gap-4',
      report.highlight && 'ring-2 ring-yellow-400 dark:ring-yellow-600',
    )}>
      <div className="flex items-start gap-3">
        <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', colors.bg)}>
          <Icon className={cn('w-6 h-6', colors.icon)} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{report.title}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{report.description}</p>
          {report.highlight && (
            <span className="badge badge-yellow text-xs mt-1">Recommended</span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2">
        {hasFilter('academic_year') && (
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Academic Year</label>
            <select
              value={localFilters.academic_year}
              onChange={(e) => setLocalFilters((f) => ({ ...f, academic_year: e.target.value }))}
              className="select text-xs py-1.5"
            >
              {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>
        )}
        {hasFilter('college') && (
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">College</label>
            <input type="text" placeholder="All colleges" value={localFilters.college || ''} onChange={(e) => setLocalFilters((f) => ({ ...f, college: e.target.value }))} className="input text-xs py-1.5" />
          </div>
        )}
        {hasFilter('sex') && (
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Sex</label>
            <select value={localFilters.sex || ''} onChange={(e) => setLocalFilters((f) => ({ ...f, sex: e.target.value }))} className="select text-xs py-1.5">
              <option value="">All</option><option>Male</option><option>Female</option>
            </select>
          </div>
        )}
        {hasFilter('status') && (
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Status</label>
            <select value={localFilters.status || ''} onChange={(e) => setLocalFilters((f) => ({ ...f, status: e.target.value }))} className="select text-xs py-1.5">
              <option value="">All</option>
              {['Ongoing', 'Completed', 'Approved', 'Draft'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        )}
        {hasFilter('year_level') && (
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Year Level</label>
            <select value={localFilters.year_level || ''} onChange={(e) => setLocalFilters((f) => ({ ...f, year_level: e.target.value }))} className="select text-xs py-1.5">
              <option value="">All</option>
              {['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate'].map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>
        )}
        {hasFilter('sector') && (
          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Sector</label>
            <select value={localFilters.sector || ''} onChange={(e) => setLocalFilters((f) => ({ ...f, sector: e.target.value }))} className="select text-xs py-1.5">
              <option value="">All</option>
              {['Faculty', 'Staff', 'Student', 'Administrator'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Format + Generate Button */}
      <div className="flex items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-700">
        {report.formats.length > 1 && (
          <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            {report.formats.map((fmt) => (
              <button
                key={fmt}
                onClick={() => setLocalFilters((f) => ({ ...f, format: fmt }))}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1',
                  localFilters.format === fmt
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
              >
                {fmt === 'excel' ? <FileSpreadsheet size={12} /> : <FileType2 size={12} />}
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => onGenerate(report.id, { ...localFilters, format: localFilters.format })}
          disabled={loading === report.id}
          className={cn('btn-primary btn-sm flex-1 justify-center', colors.bg)}
        >
          {loading === report.id ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Download size={14} />
              Generate Report
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const [loadingReport, setLoadingReport] = useState(null);

  const handleGenerate = async (reportId, filters) => {
    setLoadingReport(reportId);
    try {
      switch (reportId) {
        case 'faculty': await reportService.generateFacultyReport(filters); break;
        case 'students': await reportService.generateStudentReport(filters); break;
        case 'programs': await reportService.generateProgramReport(filters); break;
        case 'beneficiaries': await reportService.generateBeneficiaryReport(filters); break;
        case 'annual': await reportService.generateAnnualReport(filters); break;
        default: break;
      }
      toast.success('Report downloaded successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoadingReport(null);
    }
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Reports"
        subtitle="Generate and export sex-disaggregated reports for GAD compliance"
        breadcrumbs={['Reports']}
      />

      {/* Info Banner */}
      <div className="card p-4 border-l-4 border-primary-500">
        <div className="flex items-start gap-3">
          <FileText className="text-primary-600 w-5 h-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Report Export Information</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Reports are compliant with RA 9710 (Magna Carta of Women) and RA 10173 (Data Privacy Act).
              Anonymized student records remain anonymized in all exports. Select your filters and format before generating.
            </p>
          </div>
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_CARDS.map((report) => (
          <ReportCard
            key={report.id}
            report={report}
            onGenerate={handleGenerate}
            loading={loadingReport}
          />
        ))}
      </div>
    </div>
  );
}
