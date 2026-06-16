import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Users,
  LayoutGrid,
  Monitor,
  Wrench,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  User,
  Phone,
  Mail,
  Building2,
  Filter,
  X,
  ChevronRight,
  AlertCircle,
  History,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { useStationStore } from '@/store/useStationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getEmployeeName, getAreaName, getEmployeeById, getDepartmentById } from '@/utils/mock';
import { STATION_TYPE_LABELS, STATION_STATUS_LABELS } from '@/types';
import type { Station, StationType, StationStatus, StationHistory } from '@/types';
import { cn } from '@/lib/utils';

type TypeFilter = StationType | 'all';
type StatusFilter = StationStatus | 'all';

const StationCard = ({
  station,
  onClick,
  index,
}: {
  station: Station;
  onClick: () => void;
  index: number;
}) => {
  const statusConfig = {
    occupied: {
      bg: 'bg-cyan-100',
      border: 'border-cyan-400',
      text: 'text-cyan-700',
    },
    available: {
      bg: 'bg-emerald-100',
      border: 'border-emerald-400',
      text: 'text-emerald-700',
    },
    maintenance: {
      bg: 'bg-gray-100',
      border: 'border-gray-400',
      text: 'text-gray-600',
    },
  };

  const config = statusConfig[station.status];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: index * 0.02 }}
      whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        'aspect-square cursor-pointer rounded-xl border-2 p-3 flex flex-col items-center justify-center transition-all shadow-sm hover:shadow-lg',
        config.bg,
        config.border
      )}
    >
      <span className={cn('font-bold text-sm', config.text)}>{station.code}</span>
      <span className="text-xs text-gray-500 mt-1">
        {STATION_TYPE_LABELS[station.type]}
      </span>
      {station.status === 'occupied' && station.currentEmployeeId && (
        <div className="mt-2 flex items-center gap-1">
          <User className="w-3 h-3 text-cyan-600" />
          <span className="text-xs text-cyan-700 truncate max-w-full">
            {getEmployeeName(station.currentEmployeeId)}
          </span>
        </div>
      )}
      {station.status === 'maintenance' && (
        <Wrench className="w-4 h-4 text-gray-500 mt-2" />
      )}
    </motion.div>
  );
};

const StatCard = ({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm"
  >
    <div className="flex items-center gap-3">
      <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', color)}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500">{title}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  </motion.div>
);

const HistoryTimeline = ({ history }: { history: StationHistory[] }) => {
  const sortedHistory = [...history].sort((a, b) => 
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );

  if (sortedHistory.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-gray-400">
        <History className="w-8 h-8 mb-2" />
        <p className="text-sm">暂无使用记录</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
      <div className="space-y-4">
        {sortedHistory.map((item, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            className="relative pl-10"
          >
            <div className={cn(
              'absolute left-2 top-1.5 w-4 h-4 rounded-full border-2',
              item.endDate 
                ? 'bg-gray-100 border-gray-400' 
                : 'bg-cyan-100 border-cyan-500'
            )}>
              {!item.endDate && (
                <motion.div
                  animate={{ scale: [1, 1.5, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 rounded-full bg-cyan-400 opacity-50"
                />
              )}
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-900">
                  {getEmployeeName(item.employeeId)}
                </span>
                <span className={cn(
                  'text-xs px-2 py-0.5 rounded-full',
                  item.endDate 
                    ? 'bg-gray-100 text-gray-600' 
                    : 'bg-cyan-100 text-cyan-700'
                )}>
                  {item.endDate ? '已结束' : '使用中'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {item.startDate}
                </span>
                {item.endDate && (
                  <>
                    <ChevronRight className="w-3 h-3" />
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {item.endDate}
                    </span>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const StationDetailModal = ({
  station,
  onClose,
}: {
  station: Station;
  onClose: () => void;
}) => {
  const { updateStationStatus, addOperationLog } = useStationStore();
  const { currentUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'info' | 'history' | 'equipment'>('info');
  const [isUpdating, setIsUpdating] = useState(false);

  const currentEmployee = station.currentEmployeeId 
    ? getEmployeeById(station.currentEmployeeId) 
    : null;
  const department = currentEmployee 
    ? getDepartmentById(currentEmployee.departmentId) 
    : null;

  const handleStatusChange = async (newStatus: StationStatus) => {
    setIsUpdating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      updateStationStatus(station.id, newStatus);
      addOperationLog({
        operatorId: currentUser?.id || '',
        action: newStatus === 'maintenance' ? '标记维护中' : '恢复使用',
        targetType: 'station',
        targetId: station.id,
        details: { stationCode: station.code },
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const statusConfig = {
    occupied: {
      bg: 'bg-cyan-100',
      border: 'border-cyan-400',
      text: 'text-cyan-700',
      label: '已占用',
    },
    available: {
      bg: 'bg-emerald-100',
      border: 'border-emerald-400',
      text: 'text-emerald-700',
      label: '空闲',
    },
    maintenance: {
      bg: 'bg-gray-100',
      border: 'border-gray-400',
      text: 'text-gray-600',
      label: '维护中',
    },
  };

  const config = statusConfig[station.status];

  const tabs = [
    { key: 'info', label: '基本信息', icon: Monitor },
    { key: 'history', label: '使用记录', icon: History },
    { key: 'equipment', label: '设备清单', icon: Settings },
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        >
          <div className={cn('p-6 border-b', config.bg)}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900">{station.code}</h2>
                  <span className={cn(
                    'px-3 py-1 rounded-full text-sm font-medium border',
                    config.bg,
                    config.border,
                    config.text
                  )}>
                    {config.label}
                  </span>
                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-white/60 text-gray-700 border border-gray-200">
                    {STATION_TYPE_LABELS[station.type]}
                  </span>
                </div>
                <p className="text-gray-600 mt-1 flex items-center gap-1">
                  <Building2 className="w-4 h-4" />
                  {getAreaName(station.areaId)}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/50 transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
          </div>

          <div className="flex border-b">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors',
                  activeTab === tab.key
                    ? 'text-primary-700 border-b-2 border-primary-700 bg-primary-50'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 overflow-y-auto max-h-[60vh]">
            <AnimatePresence mode="wait">
              {activeTab === 'info' && (
                <motion.div
                  key="info"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="bg-gray-50 rounded-xl p-5">
                    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <Monitor className="w-5 h-5 text-primary-600" />
                      工位信息
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">工位编号</p>
                        <p className="font-medium text-gray-900">{station.code}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">工位类型</p>
                        <p className="font-medium text-gray-900">
                          {STATION_TYPE_LABELS[station.type]}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">当前状态</p>
                        <p className={cn('font-medium', config.text)}>
                          {STATION_STATUS_LABELS[station.status]}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">创建日期</p>
                        <p className="font-medium text-gray-900">{station.createdAt}</p>
                      </div>
                    </div>
                  </div>

                  {currentEmployee && (
                    <div className="bg-cyan-50 rounded-xl p-5 border border-cyan-100">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <User className="w-5 h-5 text-cyan-600" />
                        当前使用人
                      </h3>
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-cyan-200 flex items-center justify-center">
                          <User className="w-8 h-8 text-cyan-600" />
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-gray-900 text-lg">{currentEmployee.name}</p>
                          <p className="text-sm text-gray-600">{department?.name}</p>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {currentEmployee.email}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {currentEmployee.phone}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {!currentEmployee && station.status !== 'maintenance' && (
                    <div className="bg-emerald-50 rounded-xl p-5 border border-emerald-100">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-8 h-8 text-emerald-500" />
                        <div>
                          <p className="font-semibold text-emerald-700">工位空闲</p>
                          <p className="text-sm text-emerald-600">该工位当前可分配使用</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {station.status === 'maintenance' && (
                    <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
                      <div className="flex items-center gap-3">
                        <Wrench className="w-8 h-8 text-amber-500" />
                        <div>
                          <p className="font-semibold text-amber-700">维护中</p>
                          <p className="text-sm text-amber-600">该工位当前正在维护，暂不可用</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3">
                    {station.status !== 'maintenance' ? (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleStatusChange('maintenance')}
                        disabled={isUpdating}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 text-white rounded-xl font-medium hover:bg-amber-600 transition-colors disabled:opacity-50"
                      >
                        <Wrench className="w-5 h-5" />
                        标记维护中
                      </motion.button>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleStatusChange('available')}
                        disabled={isUpdating}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 text-white rounded-xl font-medium hover:bg-emerald-600 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle className="w-5 h-5" />
                        恢复使用
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'history' && (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <History className="w-5 h-5 text-primary-600" />
                    历史使用记录
                  </h3>
                  <HistoryTimeline history={station.history} />
                </motion.div>
              )}

              {activeTab === 'equipment' && (
                <motion.div
                  key="equipment"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-primary-600" />
                    设备清单
                  </h3>
                  {station.equipment.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {station.equipment.map((item, index) => (
                        <motion.span
                          key={index}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2, delay: index * 0.05 }}
                          className="px-4 py-2 bg-gradient-to-r from-primary-50 to-cyan-50 text-primary-700 rounded-lg border border-primary-100 text-sm font-medium"
                        >
                          {item}
                        </motion.span>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                      <Monitor className="w-12 h-12 mb-3" />
                      <p className="text-sm">暂无设备信息</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default function StationLedger() {
  const { areas, stations, selectedAreaId, setSelectedAreaId, getStationsByArea } = useStationStore();
  const { currentUser } = useAuthStore();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const availableAreas = useMemo(() => {
    if (!currentUser) return areas;
    if (currentUser.role === 'admin' || currentUser.role === 'property') {
      return areas;
    }
    const department = getDepartmentById(currentUser.departmentId);
    const allocatedAreaIds = department?.allocatedAreas || [];
    return areas.filter(
      (area) =>
        allocatedAreaIds.includes(area.id) ||
        area.departmentId === currentUser.departmentId ||
        area.departmentId === null
    );
  }, [areas, currentUser]);

  const activeAreaId = selectedAreaId || availableAreas[0]?.id || '';

  const areaStations = useMemo(() => {
    if (!activeAreaId) return [];
    return getStationsByArea(activeAreaId);
  }, [activeAreaId, getStationsByArea]);

  const filteredStations = useMemo(() => {
    return areaStations.filter((station) => {
      if (typeFilter !== 'all' && station.type !== typeFilter) return false;
      if (statusFilter !== 'all' && station.status !== statusFilter) return false;
      return true;
    });
  }, [areaStations, typeFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = areaStations.length;
    const occupied = areaStations.filter((s) => s.status === 'occupied').length;
    const available = areaStations.filter((s) => s.status === 'available').length;
    const maintenance = areaStations.filter((s) => s.status === 'maintenance').length;
    const utilization = total > 0 ? Math.round((occupied / total) * 100) : 0;

    return { total, occupied, available, maintenance, utilization };
  }, [areaStations]);

  const typeOptions: { value: TypeFilter; label: string }[] = [
    { value: 'all', label: '全部类型' },
    { value: 'independent', label: '独立工位' },
    { value: 'shared', label: '共享工位' },
    { value: 'open', label: '开放工位' },
  ];

  const statusOptions: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: '全部状态' },
    { value: 'occupied', label: '已占用' },
    { value: 'available', label: '空闲' },
    { value: 'maintenance', label: '维护中' },
  ];

  const activeArea = areas.find((a) => a.id === activeAreaId);

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="lg:w-64 flex-shrink-0"
      >
        <div className="card h-full overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary-600" />
              区域列表
            </h2>
            <p className="text-xs text-gray-500 mt-1">共 {availableAreas.length} 个区域</p>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {availableAreas.map((area, index) => (
              <motion.button
                key={area.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                whileHover={{ x: 4 }}
                onClick={() => setSelectedAreaId(area.id)}
                className={cn(
                  'w-full text-left p-3 rounded-xl mb-1 transition-all',
                  activeAreaId === area.id
                    ? 'bg-primary-50 text-primary-700 border border-primary-200'
                    : 'hover:bg-gray-50 text-gray-700 border border-transparent'
                )}
              >
                <div className="font-medium text-sm">{area.name}</div>
                <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <LayoutGrid className="w-3 h-3" />
                    {area.totalStations}个工位
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {area.floor}层
                  </span>
                </div>
                {activeAreaId === area.id && (
                  <motion.div
                    layoutId="activeAreaIndicator"
                    className="h-1.5 w-1.5 rounded-full bg-primary-500 mt-2"
                  />
                )}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex-1 flex flex-col overflow-hidden"
      >
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900">
            {activeArea?.name || '工位台账'}
          </h1>
          <p className="text-gray-500 mt-1">
            管理和查看所有工位的使用状态
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <StatCard
            title="总工位数"
            value={stats.total}
            icon={<LayoutGrid className="w-5 h-5 text-primary-600" />}
            color="bg-primary-100"
          />
          <StatCard
            title="已占用"
            value={stats.occupied}
            icon={<Users className="w-5 h-5 text-cyan-600" />}
            color="bg-cyan-100"
          />
          <StatCard
            title="空闲"
            value={stats.available}
            icon={<CheckCircle className="w-5 h-5 text-emerald-600" />}
            color="bg-emerald-100"
          />
          <StatCard
            title="使用率"
            value={stats.utilization}
            icon={<TrendingUp className="w-5 h-5 text-amber-600" />}
            color="bg-amber-100"
          />
        </div>

        <div className="card flex-1 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold text-gray-900">工位平面图</h3>
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-cyan-100 border border-cyan-400" />
                  已占用
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400" />
                  空闲
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-gray-100 border border-gray-400" />
                  维护中
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  showFilters
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                <Filter className="w-4 h-4" />
                筛选
                {(typeFilter !== 'all' || statusFilter !== 'all') && (
                  <span className="w-5 h-5 rounded-full bg-primary-500 text-white text-xs flex items-center justify-center">
                    {(typeFilter !== 'all' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0)}
                  </span>
                )}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-b border-gray-100 overflow-hidden"
              >
                <div className="p-4 flex flex-wrap gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      工位类型
                    </label>
                    <div className="flex gap-2">
                      {typeOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => setTypeFilter(option.value)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                            typeFilter === option.value
                              ? 'bg-primary-500 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      工位状态
                    </label>
                    <div className="flex gap-2">
                      {statusOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => setStatusFilter(option.value)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                            statusFilter === option.value
                              ? 'bg-primary-500 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(typeFilter !== 'all' || statusFilter !== 'all') && (
                    <button
                      onClick={() => {
                        setTypeFilter('all');
                        setStatusFilter('all');
                      }}
                      className="self-end px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
                    >
                      <XCircle className="w-4 h-4" />
                      重置
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 overflow-y-auto p-4">
            {filteredStations.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
                {filteredStations.map((station, index) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    index={index}
                    onClick={() => setSelectedStation(station)}
                  />
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <AlertCircle className="w-12 h-12 mb-3" />
                <p className="text-sm">没有符合条件的工位</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedStation && (
          <StationDetailModal
            station={selectedStation}
            onClose={() => setSelectedStation(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
