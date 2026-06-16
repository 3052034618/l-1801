import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import {
  BarChart3,
  Clock,
  TrendingUp,
  CheckCircle2,
  MapPin,
  Calendar,
  Download,
  FileText,
  FileSpreadsheet,
  Loader2,
  CheckCircle,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  LayoutGrid,
  Users,
} from 'lucide-react';
import { useStationStore } from '@/store/useStationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { exportReportToPDF } from '@/utils/pdf';
import { exportReportToExcel } from '@/utils/excel';
import type { DailyReport, AreaStat } from '@/types';

type TimeRange = '7' | '30' | '90';

interface ExportState {
  pdf: 'idle' | 'loading' | 'success' | 'error';
  excel: 'idle' | 'loading' | 'success' | 'error';
}

const useCountUp = (target: number, duration = 1500, decimals = 0) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const value = easeOutQuart * target;
      setCount(decimals > 0 ? Number(value.toFixed(decimals)) : Math.floor(value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [target, duration, decimals]);

  return count;
};

const StatCard = ({
  title,
  value,
  unit,
  icon,
  gradient,
  delay,
  trend,
  trendValue,
}: {
  title: string;
  value: number;
  unit: string;
  icon: React.ReactNode;
  gradient: string;
  delay: number;
  trend?: 'up' | 'down';
  trendValue?: number;
}) => {
  const displayValue = useCountUp(value, 1500, unit === '%' ? 1 : 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`card relative overflow-hidden p-6 ${gradient}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="mt-2 flex items-baseline gap-1">
            <span className="font-mono text-3xl font-bold text-gray-900">
              {displayValue.toLocaleString()}
            </span>
            <span className="text-sm font-medium text-gray-500">{unit}</span>
          </p>
          {trend !== undefined && trendValue !== undefined && (
            <div className="mt-2 flex items-center gap-1">
              {trend === 'up' ? (
                <ArrowUpRight className="h-4 w-4 text-green-500" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-red-500" />
              )}
              <span className={`text-xs font-medium ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {trendValue > 0 ? '+' : ''}{trendValue.toFixed(1)}{unit} 较上周
              </span>
            </div>
          )}
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/80 shadow-sm">
          {icon}
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
    </motion.div>
  );
};

const TimeRangeSelector = ({
  value,
  onChange,
}: {
  value: TimeRange;
  onChange: (range: TimeRange) => void;
}) => {
  const ranges: { key: TimeRange; label: string }[] = [
    { key: '7', label: '近7天' },
    { key: '30', label: '近30天' },
    { key: '90', label: '近90天' },
  ];

  return (
    <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
      {ranges.map((range) => (
        <button
          key={range.key}
          onClick={() => onChange(range.key)}
          className={`relative rounded-lg px-4 py-2 text-sm font-medium transition-all ${
            value === range.key
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          {range.label}
          {value === range.key && (
            <motion.div
              layoutId="timeRangeIndicator"
              className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary-600"
            />
          )}
        </button>
      ))}
    </div>
  );
};

const CHART_COLORS = ['#1e3a8a', '#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981', '#ec4899', '#6366f1'];

const getTrendData = (reports: DailyReport[], range: TimeRange) => {
  const days = parseInt(range);
  const filtered = reports.slice(-days);

  return filtered.map((report) => ({
    date: report.date.slice(5),
    使用率: Math.round(report.overallUtilization * 1000) / 10,
    空闲时长: Math.round(report.averageIdleHours * 10) / 10,
    搬迁完成率: Math.round(report.moveCompletionRate * 1000) / 10,
  }));
};

const getAreaChartData = (latestReport: DailyReport | undefined) => {
  if (!latestReport) return [];

  return latestReport.areaStats
    .slice()
    .sort((a, b) => b.utilization - a.utilization)
    .map((stat, index) => ({
      name: stat.areaName.replace(/区-/, ''),
      fullName: stat.areaName,
      使用率: Math.round(stat.utilization * 1000) / 10,
      空闲时长: Math.round(stat.avgIdleHours * 10) / 10,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }));
};

const getPieData = (latestReport: DailyReport | undefined) => {
  if (!latestReport) return [];

  return latestReport.areaStats.map((stat, index) => ({
    name: stat.areaName.replace(/区-/, ''),
    value: stat.occupiedStations,
    total: stat.totalStations,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));
};

const TrendChartSection = ({
  reports,
  timeRange,
  chartRef,
}: {
  reports: DailyReport[];
  timeRange: TimeRange;
  chartRef: React.RefObject<HTMLDivElement>;
}) => {
  const [activeMetric, setActiveMetric] = useState<'utilization' | 'idle' | 'completion'>('utilization');

  const trendData = useMemo(() => getTrendData(reports, timeRange), [reports, timeRange]);

  const metricConfig = {
    utilization: {
      key: '使用率',
      color: '#1e3a8a',
      unit: '%',
      domain: [0, 100] as [number, number],
    },
    idle: {
      key: '空闲时长',
      color: '#f59e0b',
      unit: '小时',
      domain: [0, 'auto'] as [number, 'auto'],
    },
    completion: {
      key: '搬迁完成率',
      color: '#10b981',
      unit: '%',
      domain: [0, 100] as [number, number],
    },
  };

  const currentConfig = metricConfig[activeMetric];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-lg">
          <p className="mb-2 text-sm font-semibold text-gray-900">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="font-medium">{entry.name}:</span> {entry.value}
              {entry.name === '空闲时长' ? ' 小时' : '%'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="card"
      ref={chartRef}
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">趋势分析</h3>
            <p className="text-sm text-gray-500">多维度指标变化趋势</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(['utilization', 'idle', 'completion'] as const).map((metric) => (
            <button
              key={metric}
              onClick={() => setActiveMetric(metric)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                activeMetric === metric
                  ? 'bg-primary-700 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {metric === 'utilization' ? '使用率' : metric === 'idle' ? '空闲时长' : '完成率'}
            </button>
          ))}
        </div>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trendData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={currentConfig.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={currentConfig.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}${currentConfig.unit === '%' ? '%' : ''}`}
              domain={currentConfig.domain}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              iconType="circle"
              wrapperStyle={{ paddingTop: '20px' }}
              formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
            />
            <Area
              type="monotone"
              dataKey={currentConfig.key}
              stroke={currentConfig.color}
              strokeWidth={2}
              fill="url(#colorGradient)"
              dot={{ r: 0 }}
              activeDot={{ r: 6, strokeWidth: 2, stroke: 'white' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

const AreaChartSection = ({ latestReport }: { latestReport: DailyReport | undefined }) => {
  const areaData = useMemo(() => getAreaChartData(latestReport), [latestReport]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = areaData.find((d) => d.name === label);
      return (
        <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-lg">
          <p className="mb-2 text-sm font-semibold text-gray-900">{data?.fullName || label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="font-medium">{entry.name}:</span> {entry.value}
              {entry.name === '空闲时长' ? ' 小时' : '%'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="card"
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">各区域使用率排名</h3>
          <p className="text-sm text-gray-500">按使用率降序排列</p>
        </div>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={areaData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
            <XAxis
              type="number"
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}%`}
              domain={[0, 100]}
            />
            <YAxis
              dataKey="name"
              type="category"
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              width={100}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="使用率"
              radius={[0, 4, 4, 0]}
              animationDuration={1000}
            >
              {areaData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

const PieChartSection = ({ latestReport }: { latestReport: DailyReport | undefined }) => {
  const pieData = useMemo(() => getPieData(latestReport), [latestReport]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const utilization = Math.round((data.value / data.total) * 1000) / 10;
      return (
        <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-lg">
          <p className="mb-2 text-sm font-semibold text-gray-900">{data.name}</p>
          <p className="text-sm text-gray-600">
            <span className="font-medium">已占用:</span> {data.value}/{data.total} 个
          </p>
          <p className="text-sm text-gray-600">
            <span className="font-medium">使用率:</span> {utilization}%
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.6 }}
      className="card"
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <LayoutGrid className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">工位分布</h3>
          <p className="text-sm text-gray-500">各区域占用情况</p>
        </div>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
              animationDuration={1000}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              iconType="circle"
              layout="vertical"
              verticalAlign="middle"
              align="right"
              formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

const AreaDetailTable = ({ latestReport }: { latestReport: DailyReport | undefined }) => {
  const areaStats = useMemo(
    () => latestReport?.areaStats.slice().sort((a, b) => b.utilization - a.utilization) || [],
    [latestReport]
  );

  const getUtilizationColor = (utilization: number) => {
    if (utilization >= 0.8) return 'text-green-600 bg-green-50';
    if (utilization >= 0.6) return 'text-primary-600 bg-primary-50';
    if (utilization >= 0.4) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.7 }}
      className="card"
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
          <MapPin className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">区域明细</h3>
          <p className="text-sm text-gray-500">各区域详细数据统计</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="table-header">区域名称</th>
              <th className="table-header text-center">总工位数</th>
              <th className="table-header text-center">已占用</th>
              <th className="table-header text-center">空闲</th>
              <th className="table-header text-center">使用率</th>
              <th className="table-header text-center">平均空闲时长</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {areaStats.map((stat, index) => (
                <motion.tr
                  key={stat.areaId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.05 * index }}
                  className="border-b border-gray-50 transition-colors hover:bg-gray-50"
                >
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      />
                      <span className="font-medium text-gray-900">{stat.areaName}</span>
                    </div>
                  </td>
                  <td className="table-cell text-center font-mono">{stat.totalStations}</td>
                  <td className="table-cell text-center font-mono">
                    <span className="font-medium text-primary-700">{stat.occupiedStations}</span>
                  </td>
                  <td className="table-cell text-center font-mono">
                    <span className="font-medium text-gray-500">
                      {stat.totalStations - stat.occupiedStations}
                    </span>
                  </td>
                  <td className="table-cell text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${getUtilizationColor(
                        stat.utilization
                      )}`}
                    >
                      {(stat.utilization * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="table-cell text-center font-mono">
                    {stat.avgIdleHours.toFixed(1)} 小时
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

const ExportButton = ({
  type,
  state,
  onClick,
  icon,
  label,
}: {
  type: 'pdf' | 'excel';
  state: ExportState['pdf'];
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) => {
  const stateConfig = {
    idle: { text: label, icon, className: 'bg-primary-700 text-white hover:bg-primary-800' },
    loading: { text: '导出中...', icon: <Loader2 className="h-4 w-4 animate-spin" />, className: 'bg-gray-400 text-white cursor-not-allowed' },
    success: { text: '导出成功', icon: <CheckCircle className="h-4 w-4" />, className: 'bg-green-600 text-white' },
    error: { text: '导出失败', icon: <AlertCircle className="h-4 w-4" />, className: 'bg-red-600 text-white' },
  };

  const config = stateConfig[state];

  return (
    <button
      onClick={onClick}
      disabled={state === 'loading'}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${config.className}`}
    >
      {config.icon}
      <span>{config.text}</span>
    </button>
  );
};

export default function Reports() {
  const { dailyReports } = useStationStore();
  const { currentUser } = useAuthStore();
  const [timeRange, setTimeRange] = useState<TimeRange>('30');
  const [exportState, setExportState] = useState<ExportState>({ pdf: 'idle', excel: 'idle' });
  const chartRef = useRef<HTMLDivElement>(null);

  const latestReport = dailyReports[dailyReports.length - 1];
  const previousReport = dailyReports[dailyReports.length - 8];

  const stats = useMemo(() => {
    if (!latestReport) return null;

    const overallUtilization = latestReport.overallUtilization * 100;
    const averageIdleHours = latestReport.averageIdleHours;
    const moveCompletionRate = latestReport.moveCompletionRate * 100;

    let utilizationTrend: 'up' | 'down' = 'up';
    let utilizationTrendValue = 0;
    let idleTrend: 'up' | 'down' = 'up';
    let idleTrendValue = 0;

    if (previousReport) {
      utilizationTrendValue = overallUtilization - previousReport.overallUtilization * 100;
      utilizationTrend = utilizationTrendValue >= 0 ? 'up' : 'down';
      idleTrendValue = averageIdleHours - previousReport.averageIdleHours;
      idleTrend = idleTrendValue >= 0 ? 'up' : 'down';
    }

    const topArea = latestReport.areaStats.slice().sort((a, b) => b.utilization - a.utilization)[0];

    return {
      overallUtilization,
      averageIdleHours,
      moveCompletionRate,
      topAreaName: topArea?.areaName || '-',
      topAreaUtilization: (topArea?.utilization || 0) * 100,
      utilizationTrend,
      utilizationTrendValue,
      idleTrend,
      idleTrendValue,
    };
  }, [latestReport, previousReport]);

  const handleExportPDF = async () => {
    if (!latestReport) return;

    setExportState((prev) => ({ ...prev, pdf: 'loading' }));
    try {
      await exportReportToPDF(dailyReports, chartRef.current);
      setExportState((prev) => ({ ...prev, pdf: 'success' }));
      setTimeout(() => setExportState((prev) => ({ ...prev, pdf: 'idle' })), 2000);
    } catch (error) {
      console.error('PDF export failed:', error);
      setExportState((prev) => ({ ...prev, pdf: 'error' }));
      setTimeout(() => setExportState((prev) => ({ ...prev, pdf: 'idle' })), 2000);
    }
  };

  const handleExportExcel = () => {
    if (!latestReport) return;

    setExportState((prev) => ({ ...prev, excel: 'loading' }));
    try {
      exportReportToExcel(dailyReports);
      setExportState((prev) => ({ ...prev, excel: 'success' }));
      setTimeout(() => setExportState((prev) => ({ ...prev, excel: 'idle' })), 2000);
    } catch (error) {
      console.error('Excel export failed:', error);
      setExportState((prev) => ({ ...prev, excel: 'error' }));
      setTimeout(() => setExportState((prev) => ({ ...prev, excel: 'idle' })), 2000);
    }
  };

  if (!stats || !latestReport) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center text-gray-500">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary-600" />
          <p className="mt-2">加载数据中...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: '整体使用率',
      value: stats.overallUtilization,
      unit: '%',
      icon: <Users className="h-5 w-5 text-primary-600" />,
      gradient: 'bg-gradient-to-br from-primary-50 to-white',
      trend: stats.utilizationTrend,
      trendValue: stats.utilizationTrendValue,
    },
    {
      title: '平均空闲时长',
      value: stats.averageIdleHours,
      unit: '小时/天',
      icon: <Clock className="h-5 w-5 text-amber-600" />,
      gradient: 'bg-gradient-to-br from-amber-50 to-white',
      trend: stats.idleTrend,
      trendValue: stats.idleTrendValue,
    },
    {
      title: '搬迁完成率',
      value: stats.moveCompletionRate,
      unit: '%',
      icon: <CheckCircle2 className="h-5 w-5 text-green-600" />,
      gradient: 'bg-gradient-to-br from-green-50 to-white',
    },
    {
      title: '最高使用率区域',
      value: stats.topAreaUtilization,
      unit: '%',
      icon: <MapPin className="h-5 w-5 text-cyan-600" />,
      gradient: 'bg-gradient-to-br from-cyan-50 to-white',
    },
  ];

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数据报表</h1>
          <p className="mt-1 text-gray-500">工位资源使用情况统计与分析</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
          <div className="flex gap-2">
            <ExportButton
              type="pdf"
              state={exportState.pdf}
              onClick={handleExportPDF}
              icon={<FileText className="h-4 w-4" />}
              label="导出PDF"
            />
            <ExportButton
              type="excel"
              state={exportState.excel}
              onClick={handleExportExcel}
              icon={<FileSpreadsheet className="h-4 w-4" />}
              label="导出Excel"
            />
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, index) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            unit={card.unit}
            icon={card.icon}
            gradient={card.gradient}
            delay={0.05 * index}
            trend={card.trend}
            trendValue={card.trendValue}
          />
        ))}
      </div>

      <TrendChartSection reports={dailyReports} timeRange={timeRange} chartRef={chartRef} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <AreaChartSection latestReport={latestReport} />
        <PieChartSection latestReport={latestReport} />
      </div>

      <AreaDetailTable latestReport={latestReport} />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-center text-sm text-gray-500"
      >
        <div className="flex items-center justify-center gap-2">
          <Calendar className="h-4 w-4" />
          <span>
            数据更新时间: {latestReport.date} | 报表由 {currentUser?.name || '管理员'} 生成
          </span>
        </div>
      </motion.div>
    </div>
  );
}
