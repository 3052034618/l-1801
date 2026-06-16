import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Filter,
  Download,
  ChevronDown,
  ChevronUp,
  User,
  Calendar,
  MapPin,
  FileText,
  Truck,
  X,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  Clock,
  Package,
  DollarSign,
  Loader2,
  Eye,
  SquareCheck,
  LayoutList,
  Square,
} from 'lucide-react';
import type { StationApplication, MoveTask, ApplicationStatus, TaskStatus } from '@/types';
import { APPLICATION_STATUS_LABELS, TASK_STATUS_LABELS, STATION_TYPE_LABELS, PRIORITY_LABELS } from '@/types';
import { useApplicationStore } from '@/store/useApplicationStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getEmployeeName, getStationCode, getAreaName, getDepartmentById, employees, getStationById } from '@/utils/mock';
import { exportHistoryToExcel } from '@/utils/excel';
import { cn } from '@/lib/utils';

type HistoryRecord = StationApplication | MoveTask;

type FilterTab = 'all' | 'my_applications' | 'my_tasks';

type SortField = 'createdAt' | 'date' | 'status';

type SortOrder = 'asc' | 'desc';

interface QueryParams {
  employeeId: string;
  stationCode: string;
  startDate: string;
  endDate: string;
  status: string;
}

const applicationStatusColors: Record<ApplicationStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

const taskStatusColors: Record<TaskStatus, string> = {
  pending: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-500',
  overdue: 'bg-red-100 text-red-700',
};

const isApplication = (record: HistoryRecord): record is StationApplication => {
  return 'expectedAreaId' in record;
};

const isTask = (record: HistoryRecord): record is MoveTask => {
  return 'scheduledDate' in record;
};

const getRecordDate = (record: HistoryRecord): string => {
  return record.createdAt;
};

const getRecordStatus = (record: HistoryRecord): string => {
  return record.status;
};

const getStatusLabel = (record: HistoryRecord): string => {
  if (isApplication(record)) {
    return APPLICATION_STATUS_LABELS[record.status];
  }
  return TASK_STATUS_LABELS[record.status as TaskStatus];
};

const getStatusColor = (record: HistoryRecord): string => {
  if (isApplication(record)) {
    return applicationStatusColors[record.status];
  }
  return taskStatusColors[record.status as TaskStatus];
};

interface DetailModalProps {
  record: HistoryRecord;
  onClose: () => void;
}

const DetailModal = ({ record, onClose }: DetailModalProps) => {
  if (isApplication(record)) {
    const emp = employees.find(e => e.id === record.employeeId);
    const dept = emp ? getDepartmentById(emp.departmentId) : null;

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">工位申请详情</h2>
                <p className="text-sm text-gray-500">申请编号: {record.id}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)] space-y-6">
            <div className="flex items-center gap-4">
              <span className={cn('px-4 py-2 rounded-full text-sm font-medium', getStatusColor(record))}>
                {getStatusLabel(record)}
              </span>
              <span className="text-sm text-gray-500">
                <Clock className="w-4 h-4 inline mr-1" />
                申请时间: {record.createdAt}
              </span>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-500" />
                申请人信息
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">员工姓名</p>
                  <p className="font-semibold text-gray-900">{getEmployeeName(record.employeeId)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">所在部门</p>
                  <p className="font-semibold text-gray-900">{dept?.name || '未知'}</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-orange-500" />
                申请信息
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-500">期望区域</p>
                  <p className="font-semibold text-gray-900">{getAreaName(record.expectedAreaId)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">工位类型</p>
                  <p className="font-semibold text-gray-900">{STATION_TYPE_LABELS[record.expectedType]}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">期望搬迁日期</p>
                  <p className="font-semibold text-gray-900">{record.expectedMoveDate}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">分配工位</p>
                  <p className="font-semibold text-blue-600">
                    {record.assignedStationId ? getStationCode(record.assignedStationId) : '未分配'}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-500">申请原因</p>
                <p className="font-medium text-gray-900">{record.reason}</p>
              </div>
            </div>

            {record.approvalComment && (
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  审批意见
                </h3>
                <p className="text-gray-700">{record.approvalComment}</p>
                {record.approvedAt && (
                  <p className="text-sm text-gray-500 mt-2">审批时间: {record.approvedAt}</p>
                )}
              </div>
            )}

            {record.recommendedStations && record.recommendedStations.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <LayoutList className="w-5 h-5 text-purple-500" />
                  推荐工位
                </h3>
                <div className="space-y-3">
                  {record.recommendedStations.map((rec, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-medium text-gray-900">{getStationCode(rec.stationId)}</p>
                          <p className="text-sm text-gray-500">{rec.reasons.join('、')}</p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-purple-600">{rec.score}分</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end p-6 border-t border-gray-100 bg-gray-50">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors"
            >
              关闭
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <Truck className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">搬迁任务详情</h2>
              <p className="text-sm text-gray-500">任务编号: {record.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)] space-y-6">
          <div className="flex items-center gap-4">
            <span className={cn('px-4 py-2 rounded-full text-sm font-medium', getStatusColor(record))}>
              {getStatusLabel(record)}
            </span>
            <span className="text-sm text-gray-500">
              <Clock className="w-4 h-4 inline mr-1" />
              创建时间: {record.createdAt}
            </span>
            <span className={cn(
              'px-2 py-1 rounded-full text-xs font-medium',
              record.priority === 'high' ? 'bg-red-100 text-red-700' :
              record.priority === 'medium' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'
            )}>
              {PRIORITY_LABELS[record.priority]}优先
            </span>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-500" />
              员工信息
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">员工姓名</p>
                <p className="font-semibold text-gray-900">{getEmployeeName(record.employeeId)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">任务编号</p>
                <p className="font-mono text-gray-900">{record.id}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-orange-500" />
              搬迁信息
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">原工位</p>
                <p className="font-semibold text-gray-900">
                  {record.fromStationId ? getStationCode(record.fromStationId) : '无'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">新工位</p>
                <p className="font-semibold text-blue-600">{getStationCode(record.toStationId)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">所在区域</p>
                <p className="font-semibold text-gray-900">
                  {getAreaName(getStationById(record.toStationId)?.areaId || '')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">计划日期</p>
                <p className="font-semibold text-gray-900">{record.scheduledDate}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-cyan-500" />
              搬运工单信息
            </h3>
            <div className="space-y-3">
              {record.workOrders.map((wo) => (
                <div key={wo.id} className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-900">{wo.vendorName}</span>
                    <span className={cn(
                      'px-2 py-1 rounded-full text-xs font-medium',
                      wo.status === 'completed' ? 'bg-green-100 text-green-700' :
                      wo.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-600'
                    )}>
                      {wo.status === 'completed' ? '已完成' : wo.status === 'in_progress' ? '进行中' : '待处理'}
                    </span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-600">搬运物品: {wo.items.join('、')}</p>
                    <div className="flex items-center gap-4 text-gray-500">
                      <span><DollarSign className="w-4 h-4 inline mr-1" />¥{wo.cost}</span>
                      <span><Calendar className="w-4 h-4 inline mr-1" />{wo.createdAt}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-500">
            <div className="space-y-1">
              {record.propertyNotified && <p className="text-green-600">✓ 已通知物业</p>}
              {record.confirmedAt && <p>确认时间: {record.confirmedAt}</p>}
              {record.batchMoveId && <p>关联批量计划: {record.batchMoveId}</p>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end p-6 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors"
          >
            关闭
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default function HistoryPage() {
  const { applications } = useApplicationStore();
  const { moveTasks } = useTaskStore();
  const { currentUser } = useAuthStore();

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [queryParams, setQueryParams] = useState<QueryParams>({
    employeeId: '',
    stationCode: '',
    startDate: '',
    endDate: '',
    status: '',
  });
  const [selectedRecords, setSelectedRecords] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedDetail, setSelectedDetail] = useState<HistoryRecord | null>(null);
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [exporting, setExporting] = useState(false);
  const pageSize = 10;

  const allRecords = useMemo(() => {
    return [...applications, ...moveTasks];
  }, [applications, moveTasks]);

  const filteredRecords = useMemo(() => {
    let result = [...allRecords];

    if (filterTab === 'my_applications' && currentUser) {
      result = result.filter(r => isApplication(r) && r.employeeId === currentUser.id);
    } else if (filterTab === 'my_tasks' && currentUser) {
      result = result.filter(r => isTask(r) && r.employeeId === currentUser.id);
    }

    if (queryParams.employeeId) {
      result = result.filter(r => r.employeeId === queryParams.employeeId);
    }

    if (queryParams.stationCode) {
      result = result.filter(r => {
        if (isApplication(r)) {
          return r.assignedStationId && getStationCode(r.assignedStationId).toLowerCase().includes(queryParams.stationCode.toLowerCase());
        }
        const fromMatch = r.fromStationId ? getStationCode(r.fromStationId).toLowerCase().includes(queryParams.stationCode.toLowerCase()) : false;
        const toMatch = getStationCode(r.toStationId).toLowerCase().includes(queryParams.stationCode.toLowerCase());
        return fromMatch || toMatch;
      });
    }

    if (queryParams.startDate) {
      result = result.filter(r => getRecordDate(r) >= queryParams.startDate);
    }

    if (queryParams.endDate) {
      result = result.filter(r => getRecordDate(r) <= queryParams.endDate);
    }

    if (queryParams.status) {
      result = result.filter(r => getRecordStatus(r) === queryParams.status);
    }

    return result;
  }, [allRecords, filterTab, currentUser, queryParams]);

  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'createdAt') {
        comparison = new Date(getRecordDate(a)).getTime() - new Date(getRecordDate(b)).getTime();
      } else if (sortField === 'date') {
        const dateA = isApplication(a) ? a.expectedMoveDate : a.scheduledDate;
        const dateB = isApplication(b) ? b.expectedMoveDate : b.scheduledDate;
        comparison = new Date(dateA).getTime() - new Date(dateB).getTime();
      } else if (sortField === 'status') {
        comparison = getRecordStatus(a).localeCompare(getRecordStatus(b));
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [filteredRecords, sortField, sortOrder]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage]);

  const totalPages = Math.ceil(sortedRecords.length / pageSize);

  const filteredEmployees = useMemo(() => {
    if (!employeeSearch) return employees;
    return employees.filter(e => e.name.toLowerCase().includes(employeeSearch.toLowerCase()));
  }, [employeeSearch]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleSelectAll = () => {
    if (selectedRecords.length === paginatedRecords.length) {
      setSelectedRecords([]);
    } else {
      setSelectedRecords(paginatedRecords.map(r => r.id));
    }
  };

  const handleSelectRecord = (id: string) => {
    if (selectedRecords.includes(id)) {
      setSelectedRecords(selectedRecords.filter(r => r !== id));
    } else {
      setSelectedRecords([...selectedRecords, id]);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      const recordsToExport = selectedRecords.length > 0
        ? allRecords.filter(r => selectedRecords.includes(r.id))
        : sortedRecords;
      exportHistoryToExcel(recordsToExport);
    } finally {
      setExporting(false);
    }
  };

  const handleResetQuery = () => {
    setQueryParams({
      employeeId: '',
      stationCode: '',
      startDate: '',
      endDate: '',
      status: '',
    });
    setEmployeeSearch('');
  };

  const handleSelectEmployee = (employeeId: string) => {
    setQueryParams({ ...queryParams, employeeId });
    setShowEmployeeDropdown(false);
    const emp = employees.find(e => e.id === employeeId);
    setEmployeeSearch(emp?.name || '');
  };

  const statusOptions = [
    { value: '', label: '全部状态' },
    { value: 'pending', label: '待处理' },
    { value: 'approved', label: '已通过' },
    { value: 'rejected', label: '已驳回' },
    { value: 'in_progress', label: '进行中' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' },
    { value: 'overdue', label: '已超时' },
  ];

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-4 h-4 text-gray-400" />;
    return sortOrder === 'asc'
      ? <ArrowUp className="w-4 h-4 text-blue-500" />
      : <ArrowDown className="w-4 h-4 text-blue-500" />;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-bold text-gray-900 mb-2">历史记录查询</h1>
          <p className="text-gray-500">查询和导出工位申请和搬迁任务的历史记录</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6"
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFilterTab('all')}
                className={cn(
                  'px-4 py-2 rounded-xl font-medium transition-all',
                  filterTab === 'all'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                全部
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFilterTab('my_applications')}
                className={cn(
                  'px-4 py-2 rounded-xl font-medium transition-all flex items-center gap-2',
                  filterTab === 'my_applications'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <FileText className="w-4 h-4" />
                我的申请
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFilterTab('my_tasks')}
                className={cn(
                  'px-4 py-2 rounded-xl font-medium transition-all flex items-center gap-2',
                  filterTab === 'my_tasks'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <Truck className="w-4 h-4" />
                我的任务
              </motion.button>
            </div>
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className="p-4 text-gray-500 hover:text-gray-700 transition-colors flex items-center gap-1"
            >
              <Filter className="w-4 h-4" />
              <span className="text-sm">高级筛选</span>
              {showFilterPanel ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </motion.div>

        <AnimatePresence>
          {showFilterPanel && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden mb-6"
            >
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">员工姓名</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={employeeSearch}
                        onChange={(e) => {
                          setEmployeeSearch(e.target.value);
                          setShowEmployeeDropdown(true);
                        }}
                        onFocus={() => setShowEmployeeDropdown(true)}
                        placeholder="搜索员工..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                      />
                    </div>
                    <AnimatePresence>
                      {showEmployeeDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-30 max-h-60 overflow-y-auto"
                        >
                          {filteredEmployees.length > 0 ? (
                            filteredEmployees.map((emp) => (
                              <button
                                key={emp.id}
                                onClick={() => handleSelectEmployee(emp.id)}
                                className={cn(
                                  'w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors text-sm flex items-center justify-between',
                                  queryParams.employeeId === emp.id ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700'
                                )}
                              >
                                <span>{emp.name}</span>
                                {queryParams.employeeId === emp.id && (
                                  <Check className="w-4 h-4" />
                                )}
                              </button>
                            ))
                          ) : (
                            <div className="px-4 py-2 text-sm text-gray-500">未找到匹配的员工</div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">工位编号</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={queryParams.stationCode}
                        onChange={(e) => setQueryParams({ ...queryParams, stationCode: e.target.value })}
                        placeholder="输入工位编号..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">开始日期</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="date"
                        value={queryParams.startDate}
                        onChange={(e) => setQueryParams({ ...queryParams, startDate: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">结束日期</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="date"
                        value={queryParams.endDate}
                        onChange={(e) => setQueryParams({ ...queryParams, endDate: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">状态</label>
                    <select
                      value={queryParams.status}
                      onChange={(e) => setQueryParams({ ...queryParams, status: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <button
                    onClick={handleResetQuery}
                    className="px-4 py-2 text-gray-500 hover:text-gray-700 font-medium"
                  >
                    重置筛选
                  </button>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>
                      共 <span className="font-semibold text-gray-900">{sortedRecords.length}</span> 条记录
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
        >
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                共 <span className="font-semibold text-gray-900">{sortedRecords.length}</span> 条记录
              </span>
              {selectedRecords.length > 0 && (
                <span className="text-sm text-blue-600">
                  已选择 <span className="font-semibold">{selectedRecords.length}</span> 条
                </span>
              )}
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExport}
              disabled={exporting}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all',
                selectedRecords.length > 0 || sortedRecords.length > 0
                  ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              )}
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              导出 Excel
            </motion.button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={handleSelectAll}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      {selectedRecords.length === paginatedRecords.length && paginatedRecords.length > 0 ? (
                        <SquareCheck className="w-5 h-5 text-blue-500" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-300" />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('createdAt')}
                      className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                    >
                      记录类型
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('createdAt')}
                      className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                    >
                      员工姓名
                      <SortIcon field="createdAt" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                    工位信息
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('date')}
                      className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                    >
                      日期
                      <SortIcon field="date" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('status')}
                      className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                    >
                      状态
                      <SortIcon field="status" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {paginatedRecords.length > 0 ? (
                    paginatedRecords.map((record, index) => (
                      <motion.tr
                        key={record.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2, delay: index * 0.05 }}
                        className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-4">
                          <button
                            onClick={() => handleSelectRecord(record.id)}
                            className="p-1 hover:bg-gray-100 rounded"
                          >
                            {selectedRecords.includes(record.id) ? (
                              <SquareCheck className="w-5 h-5 text-blue-500" />
                            ) : (
                              <Square className="w-5 h-5 text-gray-300" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            {isApplication(record) ? (
                              <>
                                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                                  <FileText className="w-4 h-4 text-blue-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900 text-sm">工位申请</p>
                                  <p className="text-xs text-gray-400 font-mono">{record.id}</p>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                                  <Truck className="w-4 h-4 text-orange-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900 text-sm">搬迁任务</p>
                                  <p className="text-xs text-gray-400 font-mono">{record.id}</p>
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                              <User className="w-4 h-4 text-gray-500" />
                            </div>
                            <span className="font-medium text-gray-900">{getEmployeeName(record.employeeId)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {isApplication(record) ? (
                            <div>
                              <p className="text-sm text-gray-900">
                                {record.assignedStationId ? (
                                  <span className="font-medium">{getStationCode(record.assignedStationId)}</span>
                                ) : (
                                  <span className="text-gray-500">未分配</span>
                                )}
                              </p>
                              <p className="text-xs text-gray-400">
                                {getAreaName(record.expectedAreaId)}
                              </p>
                            </div>
                          ) : (
                            <div>
                              <p className="text-sm text-gray-900">
                                {record.fromStationId ? (
                                  <>
                                    <span className="text-gray-500">{getStationCode(record.fromStationId)}</span>
                                    <span className="mx-1 text-gray-400">→</span>
                                  </>
                                ) : null}
                                <span className="font-medium text-blue-600">{getStationCode(record.toStationId)}</span>
                              </p>
                              {record.priority && (
                                <p className="text-xs text-gray-400">
                                  {PRIORITY_LABELS[record.priority]}优先级
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div>
                            <p className="text-sm text-gray-900">
                              {isApplication(record) ? record.expectedMoveDate : record.scheduledDate}
                            </p>
                            <p className="text-xs text-gray-400">{record.createdAt}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={cn('px-3 py-1 rounded-full text-xs font-medium', getStatusColor(record))}>
                            {getStatusLabel(record)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setSelectedDetail(record)}
                            className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                            title="查看详情"
                          >
                            <Eye className="w-4 h-4" />
                          </motion.button>
                        </td>
                      </motion.tr>
                    ))
                  ) : (
                    <motion.tr
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-b border-gray-50"
                    >
                      <td colSpan={7} className="px-4 py-16 text-center">
                        <div className="flex flex-col items-center justify-center text-gray-400">
                          <AlertCircle className="w-12 h-12 mb-3 text-gray-300" />
                          <p className="text-lg font-medium text-gray-500">暂无历史记录</p>
                          <p className="text-sm">当前筛选条件下没有找到相关记录</p>
                        </div>
                      </td>
                    </motion.tr>
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between">
              <div className="text-sm text-gray-500">
                第 {currentPage} / {totalPages} 页，共 {sortedRecords.length} 条记录
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    currentPage === 1
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  <ChevronLeft className="w-5 h-5" />
                </motion.button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <motion.button
                      key={pageNum}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setCurrentPage(pageNum)}
                      className={cn(
                        'w-9 h-9 rounded-lg font-medium text-sm transition-colors',
                        currentPage === pageNum
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      )}
                    >
                      {pageNum}
                    </motion.button>
                  );
                })}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    currentPage === totalPages
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  <ChevronRight className="w-5 h-5" />
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedDetail && (
          <DetailModal record={selectedDetail} onClose={() => setSelectedDetail(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
