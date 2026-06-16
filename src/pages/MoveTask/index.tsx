import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Search,
  Filter,
  Download,
  MapPin,
  Calendar,
  Clock,
  User,
  Phone,
  Building2,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Play,
  Bell,
  X,
  ChevronDown,
  ArrowRight,
  AlertCircle,
  QrCode,
  CheckCircle2,
  Loader2,
  DollarSign,
} from 'lucide-react';
import type { MoveTask, TaskStatus, Priority, WorkOrder } from '@/types';
import { TASK_STATUS_LABELS, PRIORITY_LABELS } from '@/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useStationStore } from '@/store/useStationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getEmployeeName, getStationCode, getAreaName } from '@/utils/mock';
import { exportMoveTasksToExcel } from '@/utils/excel';
import { cn } from '@/lib/utils';

const statusColors: Record<TaskStatus, string> = {
  pending: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-500',
  overdue: 'bg-red-100 text-red-700',
};

const priorityColors: Record<Priority, string> = {
  high: 'bg-red-500',
  medium: 'bg-orange-500',
  low: 'bg-gray-400',
};

const priorityBadgeColors: Record<Priority, string> = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-orange-100 text-orange-700',
  low: 'bg-gray-100 text-gray-600',
};

interface TaskCardProps {
  task: MoveTask;
  onClick: () => void;
  index: number;
}

const TaskCard = ({ task, onClick, index }: TaskCardProps) => {
  const progress = useMemo(() => {
    if (task.status === 'completed') return 100;
    if (task.status === 'cancelled') return 0;
    if (task.status === 'overdue') return 50;
    if (task.status === 'in_progress') return 60;
    return task.propertyNotified ? 20 : 0;
  }, [task.status, task.propertyNotified]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -2, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
      onClick={onClick}
      className="relative bg-white rounded-2xl border border-gray-100 p-6 cursor-pointer transition-all hover:border-blue-200"
    >
      {task.priority === 'high' && (
        <div className="absolute top-0 right-0">
          <div className={cn('w-0 h-0', 'border-t-[40px] border-t-red-500 border-l-[40px] border-l-transparent')} />
          <span className="absolute top-1 right-1 text-white text-xs font-bold transform rotate-45">急</span>
        </div>
      )}

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-mono text-gray-400">{task.id}</span>
          <span className={cn('px-3 py-1 rounded-full text-xs font-medium', statusColors[task.status])}>
            {TASK_STATUS_LABELS[task.status]}
          </span>
          <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', priorityBadgeColors[task.priority])}>
            {PRIORITY_LABELS[task.priority]}优先
          </span>
        </div>
      </div>

      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
          <User className="w-4 h-4 text-gray-400" />
          {getEmployeeName(task.employeeId)}
        </h3>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <MapPin className="w-4 h-4 text-gray-400" />
          <span>{task.fromStationId ? getStationCode(task.fromStationId) : '无'}</span>
          <ArrowRight className="w-4 h-4 text-blue-400" />
          <span className="font-medium text-blue-600">{getStationCode(task.toStationId)}</span>
          <span className="text-gray-400">({getAreaName(useStationStore.getState().getStationById(task.toStationId)?.areaId || '')})</span>
        </div>
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
        <div className="flex items-center gap-1">
          <Calendar className="w-4 h-4" />
          <span>计划: {task.scheduledDate}</span>
        </div>
        <div className="flex items-center gap-1">
          <Package className="w-4 h-4" />
          <span>{task.workOrders.length} 个工单</span>
        </div>
        <div className="flex items-center gap-1">
          <DollarSign className="w-4 h-4" />
          <span>¥{task.workOrders.reduce((sum, wo) => sum + wo.cost, 0)}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">任务进度</span>
          <span className="font-medium text-gray-700">{progress}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, delay: index * 0.05 + 0.2 }}
            className={cn(
              'h-full rounded-full',
              progress === 100 ? 'bg-green-500' :
              progress >= 60 ? 'bg-blue-500' :
              progress >= 20 ? 'bg-orange-500' : 'bg-gray-400'
            )}
          />
        </div>
      </div>
    </motion.div>
  );
};

interface TaskDetailModalProps {
  task: MoveTask;
  onClose: () => void;
  onNotifyProperty: () => void;
  onStartMove: () => void;
  onConfirmComplete: () => void;
  onCancelTask: () => void;
  onShowQRCode: () => void;
}

const TaskDetailModal = ({
  task,
  onClose,
  onNotifyProperty,
  onStartMove,
  onConfirmComplete,
  onCancelTask,
  onShowQRCode,
}: TaskDetailModalProps) => {
  const [workOrderExpanded, setWorkOrderExpanded] = useState(true);

  const progress = useMemo(() => {
    if (task.status === 'completed') return 100;
    if (task.status === 'cancelled') return 0;
    if (task.status === 'overdue') return 50;
    if (task.status === 'in_progress') return 60;
    return task.propertyNotified ? 20 : 0;
  }, [task.status, task.propertyNotified]);

  const canNotify = task.status === 'pending' && !task.propertyNotified;
  const canStart = task.status === 'pending' && task.propertyNotified;
  const canComplete = task.status === 'in_progress';
  const canCancel = task.status === 'pending' || task.status === 'in_progress';

  const propertyContact = {
    name: '王芳',
    phone: '13800138021',
    company: '顺通物业管理有限公司',
  };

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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">任务详情</h2>
            <span className={cn('px-3 py-1 rounded-full text-sm font-medium', statusColors[task.status])}>
              {TASK_STATUS_LABELS[task.status]}
            </span>
            <span className={cn('w-3 h-3 rounded-full', priorityColors[task.priority])} title={`${PRIORITY_LABELS[task.priority]}优先级`} />
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-500" />
                员工信息
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">员工姓名</p>
                  <p className="font-semibold text-gray-900">{getEmployeeName(task.employeeId)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">任务编号</p>
                  <p className="font-mono text-gray-900">{task.id}</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-orange-500" />
                搬迁信息
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-500">原工位</p>
                  <p className="font-semibold text-gray-900">{task.fromStationId ? getStationCode(task.fromStationId) : '无'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">新工位</p>
                  <p className="font-semibold text-blue-600">{getStationCode(task.toStationId)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">所在区域</p>
                  <p className="font-semibold text-gray-900">
                    {getAreaName(useStationStore.getState().getStationById(task.toStationId)?.areaId || '')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">计划日期</p>
                  <p className="font-semibold text-gray-900">{task.scheduledDate}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-purple-500" />
                任务进度
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">完成进度</span>
                  <span className="font-bold text-gray-900">{progress}%</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.8 }}
                    className={cn(
                      'h-full rounded-full',
                      progress === 100 ? 'bg-green-500' :
                      progress >= 60 ? 'bg-blue-500' :
                      progress >= 20 ? 'bg-orange-500' : 'bg-gray-400'
                    )}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>创建任务</span>
                  <span>通知物业</span>
                  <span>开始搬迁</span>
                  <span>确认完成</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 overflow-hidden">
              <button
                onClick={() => setWorkOrderExpanded(!workOrderExpanded)}
                className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-cyan-500" />
                  搬运工单信息 ({task.workOrders.length})
                </h3>
                <ChevronDown className={cn('w-5 h-5 text-gray-500 transition-transform', workOrderExpanded && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {workOrderExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="p-5 space-y-4">
                      {task.workOrders.map((wo: WorkOrder, index: number) => (
                        <div key={wo.id} className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-3">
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
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Package className="w-4 h-4 text-gray-400" />
                              <span>搬运物品: {wo.items.join('、')}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <DollarSign className="w-4 h-4 text-gray-400" />
                              <span>费用: ¥{wo.cost}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <Calendar className="w-4 h-4 text-gray-400" />
                              <span>创建时间: {wo.createdAt}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-green-500" />
                物业联系方式
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-500">联系人</p>
                  <p className="font-semibold text-gray-900">{propertyContact.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">联系电话</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-1">
                    <Phone className="w-4 h-4 text-green-500" />
                    {propertyContact.phone}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">物业公司</p>
                  <p className="font-semibold text-gray-900">{propertyContact.company}</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-500 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <div>
                <p><span className="font-medium">创建时间:</span> {task.createdAt}</p>
                {task.confirmedAt && <p><span className="font-medium">确认时间:</span> {task.confirmedAt}</p>}
                {task.propertyNotified && <p className="text-green-600">✓ 已通知物业</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
          >
            关闭
          </button>
          {canCancel && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onCancelTask}
              className="px-5 py-2.5 rounded-xl border border-red-200 text-red-600 font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              取消任务
            </motion.button>
          )}
          {canNotify && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onNotifyProperty}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 text-white font-medium hover:bg-cyan-600 transition-colors flex items-center gap-2"
            >
              <Bell className="w-4 h-4" />
              通知物业
            </motion.button>
          )}
          {canStart && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onStartMove}
              className="px-5 py-2.5 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 transition-colors flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              开始搬迁
            </motion.button>
          )}
          {canComplete && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onShowQRCode}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:from-green-600 hover:to-emerald-600 transition-colors flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              扫码确认
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

interface QRCodeModalProps {
  task: MoveTask;
  onClose: () => void;
  onConfirm: () => void;
}

const QRCodeModal = ({ task, onClose, onConfirm }: QRCodeModalProps) => {
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const qrValue = JSON.stringify({
    taskId: task.id,
    stationId: task.toStationId,
    employeeId: task.employeeId,
    timestamp: Date.now(),
  });

  const handleConfirm = async () => {
    setConfirming(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setConfirmed(true);
    setTimeout(() => {
      onConfirm();
    }, 1000);
  };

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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">扫码确认工位</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 text-center">
          {confirmed ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="py-8"
            >
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">确认成功！</h3>
              <p className="text-gray-500">工位已成功确认</p>
            </motion.div>
          ) : (
            <>
              <p className="text-gray-600 mb-6">
                请员工使用手机扫描下方二维码，确认工位状态
              </p>
              
              <div className="bg-white p-6 rounded-xl border-2 border-dashed border-gray-200 mb-6 inline-block">
                <QRCodeSVG
                  value={qrValue}
                  size={200}
                  level="H"
                  includeMargin={false}
                />
              </div>

              <div className="text-left bg-blue-50 rounded-xl p-4 mb-6">
                <p className="text-sm text-blue-800 mb-2 font-medium">工位信息</p>
                <div className="space-y-1 text-sm text-blue-700">
                  <p>员工: <span className="font-medium">{getEmployeeName(task.employeeId)}</span></p>
                  <p>工位: <span className="font-medium">{getStationCode(task.toStationId)}</span></p>
                  <p>区域: <span className="font-medium">{getAreaName(useStationStore.getState().getStationById(task.toStationId)?.areaId || '')}</span></p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-5 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
                >
                  取消
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleConfirm}
                  disabled={confirming}
                  className="flex-1 px-5 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:from-green-600 hover:to-emerald-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {confirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      确认中...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      确认完成
                    </>
                  )}
                </motion.button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default function MoveTaskPage() {
  const { moveTasks, updateTaskStatus, notifyProperty, confirmTask, checkOverdueTasks } = useTaskStore();
  const { currentUser } = useAuthStore();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [selectedTask, setSelectedTask] = useState<MoveTask | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    checkOverdueTasks();
  }, [checkOverdueTasks]);

  const filteredTasks = useMemo(() => {
    return moveTasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const employeeName = getEmployeeName(task.employeeId).toLowerCase();
        const fromStation = task.fromStationId ? getStationCode(task.fromStationId).toLowerCase() : '';
        const toStation = getStationCode(task.toStationId).toLowerCase();
        const taskId = task.id.toLowerCase();
        
        return (
          employeeName.includes(query) ||
          fromStation.includes(query) ||
          toStation.includes(query) ||
          taskId.includes(query)
        );
      }
      
      return true;
    });
  }, [moveTasks, statusFilter, priorityFilter, searchQuery]);

  const handleNotifyProperty = () => {
    if (selectedTask) {
      notifyProperty(selectedTask.id);
      setSelectedTask({ ...selectedTask, propertyNotified: true });
    }
  };

  const handleStartMove = () => {
    if (selectedTask) {
      updateTaskStatus(selectedTask.id, 'in_progress');
      setSelectedTask({ ...selectedTask, status: 'in_progress' });
    }
  };

  const handleShowQRCode = () => {
    setShowQRCode(true);
  };

  const handleConfirmComplete = () => {
    if (selectedTask) {
      confirmTask(selectedTask.id);
      const updatedTask = useTaskStore.getState().getTaskById(selectedTask.id);
      setSelectedTask(updatedTask || null);
      setShowQRCode(false);
    }
  };

  const handleCancelTask = () => {
    if (selectedTask && window.confirm('确定要取消该任务吗？')) {
      updateTaskStatus(selectedTask.id, 'cancelled');
      setSelectedTask({ ...selectedTask, status: 'cancelled' });
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      exportMoveTasksToExcel(filteredTasks);
    } finally {
      setExporting(false);
    }
  };

  const statusOptions: { value: TaskStatus | 'all'; label: string }[] = [
    { value: 'all', label: '全部状态' },
    { value: 'pending', label: '待执行' },
    { value: 'in_progress', label: '进行中' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' },
    { value: 'overdue', label: '已超时' },
  ];

  const priorityOptions: { value: Priority | 'all'; label: string }[] = [
    { value: 'all', label: '全部优先级' },
    { value: 'high', label: '高优先级' },
    { value: 'medium', label: '中优先级' },
    { value: 'low', label: '低优先级' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold text-gray-900 mb-2">搬迁任务管理</h1>
          <p className="text-gray-500">管理所有工位搬迁任务，查看进度并处理相关操作</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="搜索员工姓名、工位编号、任务ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
              />
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setShowStatusDropdown(!showStatusDropdown);
                  setShowPriorityDropdown(false);
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors min-w-[160px] justify-between"
              >
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-700">
                    {statusOptions.find((o) => o.value === statusFilter)?.label}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
              <AnimatePresence>
                {showStatusDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-20"
                  >
                    {statusOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          setStatusFilter(option.value);
                          setShowStatusDropdown(false);
                        }}
                        className={cn(
                          'w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors text-sm',
                          statusFilter === option.value ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700'
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setShowPriorityDropdown(!showPriorityDropdown);
                  setShowStatusDropdown(false);
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors min-w-[160px] justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className={cn('w-3 h-3 rounded-full', priorityFilter !== 'all' ? priorityColors[priorityFilter] : 'bg-gray-300')} />
                  <span className="text-gray-700">
                    {priorityOptions.find((o) => o.value === priorityFilter)?.label}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
              <AnimatePresence>
                {showPriorityDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-20"
                  >
                    {priorityOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          setPriorityFilter(option.value);
                          setShowPriorityDropdown(false);
                        }}
                        className={cn(
                          'w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors text-sm flex items-center gap-2',
                          priorityFilter === option.value ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700'
                        )}
                      >
                        <span className={cn('w-3 h-3 rounded-full', option.value !== 'all' ? priorityColors[option.value] : 'bg-gray-300')} />
                        {option.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium hover:from-blue-600 hover:to-purple-600 transition-colors disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              导出 Excel
            </motion.button>
          </div>

          <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
            <span>共 <span className="font-semibold text-gray-900">{filteredTasks.length}</span> 条记录</span>
            {(statusFilter !== 'all' || priorityFilter !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  setStatusFilter('all');
                  setPriorityFilter('all');
                  setSearchQuery('');
                }}
                className="text-blue-500 hover:text-blue-600 font-medium"
              >
                清除筛选
              </button>
            )}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onClick={() => setSelectedTask(task)}
                  index={index}
                />
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400"
              >
                <Package className="w-16 h-16 mb-4 text-gray-300" />
                <p className="text-lg font-medium text-gray-500">暂无搬迁任务</p>
                <p className="text-sm">当前筛选条件下没有找到相关任务</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {selectedTask && (
          <TaskDetailModal
            task={selectedTask}
            onClose={() => setSelectedTask(null)}
            onNotifyProperty={handleNotifyProperty}
            onStartMove={handleStartMove}
            onConfirmComplete={handleConfirmComplete}
            onCancelTask={handleCancelTask}
            onShowQRCode={handleShowQRCode}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showQRCode && selectedTask && (
          <QRCodeModal
            task={selectedTask}
            onClose={() => setShowQRCode(false)}
            onConfirm={handleConfirmComplete}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
