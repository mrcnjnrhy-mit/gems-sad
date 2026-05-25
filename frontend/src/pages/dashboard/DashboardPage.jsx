import React, { useEffect, useState } from 'react';
import {
  Users, GraduationCap, BookOpen, Heart, TrendingUp, DollarSign,
  UserCheck, Activity,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, LineChart, Line, AreaChart, Area,
} from 'recharts';
import KPICard from '../../components/common/KPICard';
import PageHeader from '../../components/common/PageHeader';
import { dashboardService } from '../../services/dashboardService';
import { formatCurrency, formatRelativeTime, getActionBadgeClass } from '../../utils/formatters';
import toast from 'react-hot-toast';
import { cn } from '../../utils/cn';

const GENDER_COLORS = ['#3b82f6', '#a855f7', '#6b7280'];
const CHART_COLORS = ['#3b82f6', '#a855f7', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

function GenderPieChart({ data, title }) {
  const chartData = [
    { name: 'Male', value: data?.male || 0, color: GENDER_COLORS[0] },
    { name: 'Female', value: data?.female || 0, color: GENDER_COLORS[1] },
    { name: 'Other', value: data?.other || 0, color: GENDER_COLORS[2] },
  ].filter((d) => d.value > 0);

  if (chartData.length === 0) return null;

  return (
    <div>
      <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3">{title}</h4>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [value.toLocaleString(), name]}
            contentStyle={{
              background: 'rgba(17, 24, 39, 0.95)',
              border: 'none',
              borderRadius: '8px',
              color: '#f9fafb',
              fontSize: '12px',
            }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            formatter={(value) => <span className="text-xs text-gray-600 dark:text-gray-300">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
      {/* Stats below pie */}
      <div className="grid grid-cols-3 gap-2 mt-2">
        {chartData.map((item, idx) => (
          <div key={idx} className="text-center">
            <div className="text-lg font-bold" style={{ color: item.color }}>{item.value.toLocaleString()}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{item.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [deptBreakdown, setDeptBreakdown] = useState([]);
  const [availableYears, setAvailableYears] = useState([]);
  const [loading, setLoading] = useState(true);
  // Empty string = "All Years" (no year filter); a specific year string = filter by that year
  const [filters, setFilters] = useState({ academic_year: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, trendsRes, deptRes] = await Promise.all([
        dashboardService.getStats(filters),
        dashboardService.getTrends(),
        dashboardService.getDepartmentBreakdown({ type: 'faculty', ...filters }),
      ]);
      // statsRes = { success, data: { academic_year, available_years, kpis, ... } }
      setStats(statsRes.data);
      setTrends(trendsRes.data);
      setDeptBreakdown(deptRes.data?.slice(0, 8) || []);
      // Populate the year dropdown with years that actually have records
      if (statsRes.data?.available_years?.length) {
        setAvailableYears(statsRes.data.available_years);
      }
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const kpiCards = stats ? [
    {
      title: 'Total Faculty & Staff',
      value: stats.kpis.totalFaculty,
      subtitle: `${stats.genderDistribution.faculty.female} female, ${stats.genderDistribution.faculty.male} male`,
      icon: Users,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-50 dark:bg-blue-900/30',
    },
    {
      title: 'Total Students',
      value: stats.kpis.totalStudents,
      subtitle: `${stats.genderDistribution.students.female} female, ${stats.genderDistribution.students.male} male`,
      icon: GraduationCap,
      iconColor: 'text-purple-600',
      iconBg: 'bg-purple-50 dark:bg-purple-900/30',
    },
    {
      title: 'GAD Programs',
      value: stats.kpis.totalPrograms,
      subtitle: `${stats.kpis.ongoingPrograms} currently ongoing`,
      icon: BookOpen,
      iconColor: 'text-emerald-600',
      iconBg: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
    {
      title: 'Total Beneficiaries',
      value: stats.kpis.totalBeneficiaries,
      subtitle: `${stats.genderDistribution.beneficiaries.female} female, ${stats.genderDistribution.beneficiaries.male} male`,
      icon: Heart,
      iconColor: 'text-red-500',
      iconBg: 'bg-red-50 dark:bg-red-900/30',
    },
    {
      title: 'Total GAD Budget',
      value: formatCurrency(stats.kpis.totalBudget),
      subtitle: `${stats.kpis.budgetUtilizationRate}% utilization rate`,
      icon: DollarSign,
      iconColor: 'text-yellow-600',
      iconBg: 'bg-yellow-50 dark:bg-yellow-900/30',
    },
    {
      title: 'Female Participation Rate',
      value: `${stats.kpis.participationRate}%`,
      subtitle: 'Across faculty & students',
      icon: TrendingUp,
      iconColor: 'text-teal-600',
      iconBg: 'bg-teal-50 dark:bg-teal-900/30',
    },
  ] : [];

  return (
    <div className="page-container">
      <PageHeader
        title="Dashboard"
        subtitle={`Showing: ${stats?.academic_year || (loading ? '...' : 'All Years')}`}
        breadcrumbs={['Dashboard']}
        actions={
          <select
            value={filters.academic_year}
            onChange={(e) => setFilters({ ...filters, academic_year: e.target.value })}
            className="input w-44 text-sm"
          >
            {/* Empty string = no filter = all-time totals */}
            <option value="">All Years</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading
          ? [...Array(6)].map((_, i) => <KPICard key={i} loading />)
          : kpiCards.map((card, idx) => <KPICard key={idx} {...card} />)
        }
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Gender Distribution */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Gender Distribution</h3>
          {loading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-8 rounded" />)}
            </div>
          ) : stats ? (
            <div className="space-y-4">
              <GenderPieChart data={stats.genderDistribution.faculty} title="Faculty & Staff" />
            </div>
          ) : null}
        </div>

        {/* Students Gender */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Student Demographics</h3>
          {loading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-8 rounded" />)}
            </div>
          ) : stats ? (
            <GenderPieChart data={stats.genderDistribution.students} title="Students by Sex" />
          ) : null}
        </div>

        {/* Program Status */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Program Status</h3>
          {loading ? (
            <div className="skeleton h-48 rounded" />
          ) : stats?.programStatus?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={stats.programStatus}
                  dataKey="count"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {stats.programStatus.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'rgba(17,24,39,0.95)', border: 'none', borderRadius: '8px', color: '#f9fafb', fontSize: '12px' }}
                />
                <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-gray-600 dark:text-gray-300">{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No program data</div>
          )}
        </div>
      </div>

      {/* Trend Chart */}
      <div className="card p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">5-Year Trend Analysis</h3>
        {loading ? (
          <div className="skeleton h-64 rounded" />
        ) : trends.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trends} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="colorFaculty" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: 'none', borderRadius: '8px', color: '#f9fafb', fontSize: '12px' }} />
              <Legend />
              <Area type="monotone" dataKey="faculty" name="Faculty" stroke="#3b82f6" fill="url(#colorFaculty)" strokeWidth={2} />
              <Area type="monotone" dataKey="students" name="Students" stroke="#a855f7" fill="url(#colorStudents)" strokeWidth={2} />
              <Line type="monotone" dataKey="programs" name="Programs" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="beneficiaries" name="Beneficiaries" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">No trend data available</div>
        )}
      </div>

      {/* Department Breakdown + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Department Bar Chart */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Faculty by College</h3>
          {loading ? (
            <div className="skeleton h-64 rounded" />
          ) : deptBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={deptBreakdown} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="college"
                  width={120}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => v.replace('College of ', 'CoL ').substring(0, 20)}
                />
                <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: 'none', borderRadius: '8px', color: '#f9fafb', fontSize: '12px' }} />
                <Legend iconSize={8} />
                <Bar dataKey="male" name="Male" fill="#3b82f6" stackId="a" radius={[0, 4, 4, 0]} />
                <Bar dataKey="female" name="Female" fill="#a855f7" stackId="a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400 text-sm">No data</div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Recent Activity</h3>
          {loading ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="skeleton w-8 h-8 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="skeleton h-3 rounded w-3/4" />
                    <div className="skeleton h-3 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : stats?.recentActivity?.length > 0 ? (
            <div className="space-y-3 overflow-y-auto max-h-72">
              {stats.recentActivity.map((log, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                    <Activity size={14} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {log.user_info?.username || 'System'}
                      </span>
                      <span className={cn('badge text-xs', getActionBadgeClass(log.action))}>
                        {log.action}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                      {log.description}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {formatRelativeTime(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400 text-sm">No recent activity</div>
          )}
        </div>
      </div>
    </div>
  );
}
