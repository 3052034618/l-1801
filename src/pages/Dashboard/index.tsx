import { useState, useEffect, useMemo, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  LayoutGrid,
  Users,
  SquareCheckBig,
  FileText,
  Clock,
  AlertTriangle,
  TrendingUp,
  CheckCircle,
  XCircle,
  Bell,
  MessageCircle,
  ChevronRight,
  Calendar,
  MapPin,
} from 'lucide-react';
import { useStationStore } from '@/store/useStationStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useApplicationStore } from '@/store/useApplicationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getEmployeeName, getStationCode, getAreaName } from '@/utils/mock';
import type { StationApplication, MoveTask, Alert, DailyReport } from '@/types';

const useCountUp = (target: number, duration = 1500) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * target));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [target, duration]);

  return count;
};

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
  delay: number;
  suffix?: string;
}

const StatCard = ({ title, value, icon, gradient, delay, suffix = '' }: StatCardProps) => {
  const displayValue = useCountUp(value);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`relative overflow-hidden rounded-2xl p-6 text-white shadow-lg ${gradient}`}
    >
      <div className="absolute right-0 top-0 h-32 w-32 opacity-20">
        <div className="absolute right-4 top-4">{icon}</div>
      </div>
      <div className="relative z-10">
        <p className="text-sm font-medium opacity-90">{title}</p>
        <p className="mt-2 font-mono text-4xl font-bold tracking-tight">
          {displayValue.toLocaleString()}
          <span className="text-lg font-medium">{suffix}</span>
        </p>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20" />
      <motion.div
        className="absolute bottom-0 left-0 h-1 bg-white/60"
        initial={{ width: 0 }}
        animate={{ width: '100%' }}
        transition={{ duration: 1, delay: delay + 0.3, ease: 'easeOut' }}
      />
    </motion.div>
  );
};

type TimeRange = '7' | '30' | '90';

const getChartData = (reports: DailyReport[], range: TimeRange) => {
  const days = parseInt(range);
  const filtered = reports.slice(-days);
  
  return filtered.map((report) => {
    const data: Record<string, string | number> = {
      date: report.date.slice(5),
    };
    report.areaStats.forEach((stat) => {
      const shortName = stat.areaName.replace(/区-/, '');
      data[shortName] = Math.round(stat.utilization * 100);
    });
    return data;
  });
};

const lineColors = ['#1e3a8a', '#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981'];

const TrendChart = () => {
  const { dailyReports } = useStationStore();
  const [timeRange, setTimeRange] = useState<TimeRange>('30');

  const chartData = useMemo(
    () => getChartData(dailyReports, timeRange),
    [dailyReports, timeRange]
  );

  const areaNames = useMemo(() => {
    if (chartData.length === 0) return [];
    return Object.keys(chartData[0]).filter((key) => key !== 'date');
  }, [chartData]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="card"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">工位使用率趋势</h3>
            <p className="text-sm text-gray-500">各区域近{timeRange}天使用率变化</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(['7', '30', '90'] as TimeRange[]).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                timeRange === range
                  ? 'bg-primary-700 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {range}天
            </button>
          ))}
        </div>
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}%`}
              domain={[0, 100]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                padding: '12px',
              }}
              formatter={(value: number) => [`${value}%`, '使用率']}
              labelStyle={{ color: '#374151', fontWeight: 600, marginBottom: '8px' }}
            />
            <Legend
              iconType="circle"
              wrapperStyle={{ paddingTop: '20px' }}
              formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
            />
            {areaNames.map((name, index) => (
              <Line
                key={name}
                type="monotone"
                dataKey={name}
                stroke={lineColors[index % lineColors.length]}
                strokeWidth={2}
                dot={{ r: 0 }}
                activeDot={{ r: 6, strokeWidth: 2, stroke: 'white' }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

interface TaskItemProps {
  task: {
    id: string;
    type: 'approval' | 'move' | 'confirm';
    title: string;
    description: string;
    time: string;
    priority: 'high' | 'medium' | 'low';
    data: StationApplication | MoveTask;
  };
  onAction: (id: string, action: string) => void;
  delay: number;
}

const TaskItem = forwardRef<HTMLDivElement, TaskItemProps>(({ task, onAction, delay }, ref) => {
  const priorityColors = {
    high: 'bg-red-100 text-red-700',
    medium: 'bg-amber-100 text-amber-700',
    low: 'bg-gray-100 text-gray-600',
  };

  const priorityLabels = {
    high: '高优先',
    medium: '中优先',
    low: '低优先',
  };

  const typeIcons = {
    approval: <FileText className="h-5 w-5 text-primary-600" />,
    move: <MapPin className="h-5 w-5 text-cyan-600" />,
    confirm: <CheckCircle className="h-5 w-5 text-green-600" />,
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ x: 4, backgroundColor: 'rgba(248, 250, 252, 1)' }}
      className="flex items-center gap-4 rounded-xl p-4 transition-colors"
    >
      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gray-100">
        {typeIcons[task.type]}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h4 className="truncate font-medium text-gray-900">{task.title}</h4>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityColors[task.priority]}`}>
            {priorityLabels[task.priority]}
          </span>
        </div>
        <p className="mt-1 truncate text-sm text-gray-500">{task.description}</p>
        <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
          <Clock className="h-3 w-3" />
          <span>{task.time}</span>
        </div>
      </div>
      <div className="flex gap-2">
        {task.type === 'approval' && (
          <>
            <button
              onClick={() => onAction(task.id, 'approve')}
              className="rounded-lg bg-green-50 p-2 text-green-600 transition-colors hover:bg-green-100"
              title="通过"
            >
              <CheckCircle className="h-4 w-4" />
            </button>
            <button
              onClick={() => onAction(task.id, 'reject')}
              className="rounded-lg bg-red-50 p-2 text-red-500 transition-colors hover:bg-red-100"
              title="拒绝"
            >
              <XCircle className="h-4 w-4" />
            </button>
          </>
        )}
        {task.type === 'move' && (
          <button
            onClick={() => onAction(task.id, 'notify')}
            className="rounded-lg bg-cyan-50 p-2 text-cyan-600 transition-colors hover:bg-cyan-100"
            title="通知物业"
          >
            <Bell className="h-4 w-4" />
          </button>
        )}
        {task.type === 'confirm' && (
          <button
            onClick={() => onAction(task.id, 'confirm')}
            className="rounded-lg bg-primary-50 p-2 text-primary-600 transition-colors hover:bg-primary-100"
            title="确认完成"
          >
            <CheckCircle className="h-4 w-4" />
          </button>
        )}
        <button className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
});
TaskItem.displayName = 'TaskItem';

const TaskList = () => {
  const { applications, getPendingApplications } = useApplicationStore();
  const { moveTasks, getPendingTasks } = useTaskStore();
  const { currentUser } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'all' | 'approval' | 'move' | 'confirm'>('all');

  const tasks = useMemo(() => {
    const result: TaskItemProps['task'][] = [];

    const deptId = currentUser?.departmentId;
    const pendingApps = deptId ? getPendingApplications(deptId) : getPendingApplications();
    
    pendingApps.forEach((app) => {
      result.push({
        id: `app-${app.id}`,
        type: 'approval',
        title: `${getEmployeeName(app.employeeId)} 的工位申请`,
        description: `期望区域: ${getAreaName(app.expectedAreaId)}`,
        time: app.createdAt,
        priority: 'high',
        data: app,
      });
    });

    const pendingTasks = getPendingTasks();
    pendingTasks.forEach((task) => {
      if (task.status === 'pending' && !task.propertyNotified) {
        result.push({
          id: `task-notify-${task.id}`,
          type: 'move',
          title: `${getEmployeeName(task.employeeId)} 的搬迁任务`,
          description: `${getStationCode(task.fromStationId || '')} → ${getStationCode(task.toStationId)}`,
          time: task.scheduledDate,
          priority: task.priority,
          data: task,
        });
      }
    });

    const confirmTasks = moveTasks.filter((t) => t.status === 'in_progress' || (t.status === 'pending' && t.propertyNotified));
    confirmTasks.forEach((task) => {
      result.push({
        id: `task-confirm-${task.id}`,
        type: 'confirm',
        title: `${getEmployeeName(task.employeeId)} 待确认工位`,
        description: `目标工位: ${getStationCode(task.toStationId)}`,
        time: task.scheduledDate,
        priority: task.priority,
        data: task,
      });
    });

    return result;
  }, [applications, moveTasks, currentUser, getPendingApplications, getPendingTasks]);

  const filteredTasks = useMemo(() => {
    if (activeTab === 'all') return tasks;
    return tasks.filter((t) => t.type === activeTab);
  }, [tasks, activeTab]);

  const handleAction = (id: string, action: string) => {
    console.log(`Action ${action} on ${id}`);
  };

  const tabs = [
    { key: 'all', label: '全部', count: tasks.length },
    { key: 'approval', label: '待审批', count: tasks.filter((t) => t.type === 'approval').length },
    { key: 'move', label: '待搬迁', count: tasks.filter((t) => t.type === 'move').length },
    { key: 'confirm', label: '待确认', count: tasks.filter((t) => t.type === 'confirm').length },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="card"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">待办任务</h3>
            <p className="text-sm text-gray-500">共 {tasks.length} 项待处理</p>
          </div>
        </div>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === tab.key ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="max-h-96 space-y-1 overflow-y-auto pr-2">
        <AnimatePresence mode="popLayout">
          {filteredTasks.length > 0 ? (
            filteredTasks.map((task, index) => (
              <TaskItem
                key={task.id}
                task={task}
                onAction={handleAction}
                delay={0.05 * index}
              />
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-12 text-gray-400"
            >
              <CheckCircle className="mb-3 h-12 w-12 text-gray-300" />
              <p className="text-sm">暂无待办任务</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

interface AlertItemProps {
  alert: Alert;
  onResolve: (id: string) => void;
  delay: number;
}

const AlertItem = ({ alert, onResolve, delay }: AlertItemProps) => {
  const levelConfig = {
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      icon: <AlertTriangle className="h-5 w-5 text-red-500" />,
      badge: 'badge-danger',
    },
    warning: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      icon: <Bell className="h-5 w-5 text-amber-500" />,
      badge: 'badge-warning',
    },
    info: {
      bg: 'bg-cyan-50',
      border: 'border-cyan-200',
      icon: <MessageCircle className="h-5 w-5 text-cyan-500" />,
      badge: 'badge-success',
    },
  };

  const typeLabels = {
    conflict: '工位冲突',
    overdue: '搬迁超时',
    abnormal: '异常告警',
  };

  const config = levelConfig[alert.level];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay }}
      className={`rounded-xl border ${config.border} ${config.bg} p-4 ${alert.level === 'error' && !alert.resolved ? 'alert-pulse' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-white">
          {config.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-gray-900">{alert.title}</h4>
            <span className={config.badge}>{typeLabels[alert.type]}</span>
            {alert.pushedToWechat && (
              <span className="badge bg-green-100 text-green-700">
                <MessageCircle className="mr-1 h-3 w-3" />
                已推送
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-600">{alert.message}</p>
          <p className="mt-2 text-xs text-gray-400">{alert.createdAt}</p>
        </div>
        <div className="flex flex-col gap-2">
          {!alert.resolved && (
            <button
              onClick={() => onResolve(alert.id)}
              className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50"
            >
              标记已解决
            </button>
          )}
          {alert.resolved && (
            <span className="rounded-lg bg-green-100 px-3 py-1.5 text-sm font-medium text-green-700">
              已解决
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const AlertPanel = () => {
  const { alerts, getUnresolvedAlerts, resolveAlert } = useStationStore();

  const [showResolved, setShowResolved] = useState(false);

  const displayAlerts = useMemo(() => {
    if (showResolved) return alerts;
    return getUnresolvedAlerts();
  }, [alerts, showResolved, getUnresolvedAlerts]);

  const handleResolve = (id: string) => {
    resolveAlert(id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.6 }}
      className="card"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">异常告警</h3>
            <p className="text-sm text-gray-500">
              {getUnresolvedAlerts().length} 项未解决
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowResolved(!showResolved)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
            showResolved
              ? 'bg-primary-700 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {showResolved ? '显示未解决' : '显示全部'}
        </button>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {displayAlerts.length > 0 ? (
            displayAlerts.map((alert, index) => (
              <AlertItem
                key={alert.id}
                alert={alert}
                onResolve={handleResolve}
                delay={0.05 * index}
              />
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-12 text-gray-400"
            >
              <CheckCircle className="mb-3 h-12 w-12 text-green-300" />
              <p className="text-sm">暂无异常告警</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default function Dashboard() {
  const { stations, dailyReports, getUnresolvedAlerts } = useStationStore();
  const { getPendingApplications } = useApplicationStore();
  const { currentUser } = useAuthStore();

  const stats = useMemo(() => {
    const total = stations.length;
    const occupied = stations.filter((s) => s.status === 'occupied').length;
    const available = stations.filter((s) => s.status === 'available').length;
    
    const today = new Date().toISOString().split('T')[0];
    const todayApplications = dailyReports[dailyReports.length - 1]?.areaStats.length || 0;
    
    const deptId = currentUser?.departmentId;
    const pendingApprovals = deptId 
      ? getPendingApplications(deptId).length 
      : getPendingApplications().length;
    
    const alerts = getUnresolvedAlerts().length;

    return { total, occupied, available, todayApplications, pendingApprovals, alerts };
  }, [stations, dailyReports, currentUser, getPendingApplications, getUnresolvedAlerts]);

  const statCards = [
    {
      title: '总工位数',
      value: stats.total,
      icon: <LayoutGrid className="h-24 w-24" />,
      gradient: 'bg-gradient-to-br from-primary-700 to-primary-900',
      suffix: '个',
    },
    {
      title: '已占用',
      value: stats.occupied,
      icon: <Users className="h-24 w-24" />,
      gradient: 'bg-gradient-to-br from-cyan-500 to-cyan-700',
      suffix: '个',
    },
    {
      title: '空闲工位',
      value: stats.available,
      icon: <SquareCheckBig className="h-24 w-24" />,
      gradient: 'bg-gradient-to-br from-amber-500 to-amber-700',
      suffix: '个',
    },
    {
      title: '今日申请',
      value: stats.todayApplications,
      icon: <FileText className="h-24 w-24" />,
      gradient: 'bg-gradient-to-br from-green-500 to-green-700',
      suffix: '条',
    },
    {
      title: '待审批',
      value: stats.pendingApprovals,
      icon: <Clock className="h-24 w-24" />,
      gradient: 'bg-gradient-to-br from-purple-500 to-purple-700',
      suffix: '条',
    },
    {
      title: '异常告警',
      value: stats.alerts,
      icon: <AlertTriangle className="h-24 w-24" />,
      gradient: 'bg-gradient-to-br from-red-500 to-red-700',
      suffix: '条',
    },
  ];

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-gray-900">
          欢迎回来，{currentUser?.name || '管理员'}
        </h1>
        <p className="mt-1 text-gray-500">
          {new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card, index) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            icon={card.icon}
            gradient={card.gradient}
            delay={0.05 * index}
            suffix={card.suffix}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <TrendChart />
        <TaskList />
      </div>

      <AlertPanel />
    </div>
  );
}
