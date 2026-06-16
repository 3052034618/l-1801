import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Filter,
  Users,
  Calendar,
  MapPin,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  ChevronRight,
  X,
  Check,
  AlertCircle,
  User,
  ArrowRight,
  Trash2,
  Play,
  Eye,
  Wrench,
  Loader2,
} from 'lucide-react';
import type {
  BatchMove,
  BatchMoveStatus,
  ConflictItem,
  Employee,
} from '@/types';
import {
  BATCH_MOVE_STATUS_LABELS,
  PRIORITY_LABELS,
} from '@/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useStationStore } from '@/store/useStationStore';
import { useAuthStore } from '@/store/useAuthStore';
import {
  employees,
  getEmployeeName,
  getDepartmentName,
  getAreaName,
  getEmployeeById,
} from '@/utils/mock';
import { detectConflicts, calculatePriority } from '@/utils/algorithm';
import { cn } from '@/lib/utils';

const statusColors: Record<BatchMoveStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  confirmed: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-orange-100 text-orange-700',
  completed: 'bg-green-100 text-green-700',
};

const conflictTypeLabels: Record<string, string> = {
  permission: '权限冲突',
  overlap: '工位重叠',
  priority: '优先级冲突',
};

interface BatchMoveCardProps {
  batch: BatchMove;
  onClick: () => void;
  index: number;
}

const BatchMoveCard = ({ batch, onClick, index }: BatchMoveCardProps) => {
  const unresolvedConflicts = batch.conflicts.filter((c) => !c.resolved).length;
  const totalTasks = useTaskStore
    .getState()
    .moveTasks.filter((t) => t.batchMoveId === batch.id).length;
  const completedTasks = useTaskStore
    .getState()
    .moveTasks.filter((t) => t.batchMoveId === batch.id && t.status === 'completed').length;

  const progress = useMemo(() => {
    if (batch.status === 'completed') return 100;
    if (batch.status === 'draft') return 0;
    if (batch.status === 'confirmed') return 20;
    if (totalTasks === 0) return 30;
    return Math.round((completedTasks / totalTasks) * 100);
  }, [batch.status, totalTasks, completedTasks]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -2, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
      onClick={onClick}
      className={cn(
        'relative bg-white rounded-2xl border p-6 cursor-pointer transition-all hover:border-blue-200',
        unresolvedConflicts > 0 && 'border-red-300 alert-pulse'
      )}
    >
      {unresolvedConflicts > 0 && (
        <div className="absolute -top-2 -right-2">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3" />
            {unresolvedConflicts} 项冲突
          </motion.div>
        </div>
      )}

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className={cn('px-3 py-1 rounded-full text-xs font-medium', statusColors[batch.status])}>
            {BATCH_MOVE_STATUS_LABELS[batch.status]}
          </span>
        </div>
        <span className="text-xs font-mono text-gray-400">{batch.createdAt}</span>
      </div>

      <h3 className="text-lg font-semibold text-gray-900 mb-2">{batch.name}</h3>
      <p className="text-sm text-gray-500 mb-4 line-clamp-2">{batch.description}</p>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-gray-400" />
          <span>目标区域: {getAreaName(batch.targetAreaId)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>
            {batch.scheduledStartDate} ~ {batch.scheduledEndDate}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400" />
          <span>搬迁人员: {batch.employeeIds.length} 人</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">执行进度</span>
          <span className="font-medium text-gray-700">{progress}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, delay: index * 0.05 + 0.2 }}
            className={cn(
              'h-full rounded-full',
              progress === 100
                ? 'bg-green-500'
                : progress >= 50
                ? 'bg-blue-500'
                : progress >= 20
                ? 'bg-orange-500'
                : 'bg-gray-400'
            )}
          />
        </div>
      </div>
    </motion.div>
  );
};

interface StepIndicatorProps {
  currentStep: number;
  steps: string[];
}

const StepIndicator = ({ currentStep, steps }: StepIndicatorProps) => (
  <div className="flex items-center justify-center mb-8">
    {steps.map((step, index) => (
      <div key={index} className="flex items-center">
        <div className="flex flex-col items-center">
          <motion.div
            animate={{
              backgroundColor: index < currentStep ? '#10b981' : index === currentStep ? '#3b82f6' : '#e5e7eb',
              color: index <= currentStep ? '#ffffff' : '#9ca3af',
            }}
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-colors'
            )}
          >
            {index < currentStep ? <Check className="w-5 h-5" /> : index + 1}
          </motion.div>
          <span
            className={cn(
              'mt-2 text-xs font-medium',
              index === currentStep ? 'text-blue-600' : index < currentStep ? 'text-green-600' : 'text-gray-400'
            )}
          >
            {step}
          </span>
        </div>
        {index < steps.length - 1 && (
          <div className="w-16 h-1 mx-2 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: index < currentStep ? '100%' : '0%' }}
              transition={{ duration: 0.3 }}
              className="h-full bg-green-500"
            />
          </div>
        )}
      </div>
    ))}
  </div>
);

interface EmployeeSelectorProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

const EmployeeSelector = ({ selectedIds, onChange }: EmployeeSelectorProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');

  const departments = useMemo(() => {
    const deptMap = new Map<string, string>();
    employees.forEach((emp) => {
      deptMap.set(emp.departmentId, getDepartmentName(emp.departmentId));
    });
    return Array.from(deptMap.entries()).map(([id, name]) => ({ id, name }));
  }, []);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (departmentFilter !== 'all' && emp.departmentId !== departmentFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          emp.name.toLowerCase().includes(query) ||
          getDepartmentName(emp.departmentId).toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [searchQuery, departmentFilter]);

  const toggleEmployee = (empId: string) => {
    if (selectedIds.includes(empId)) {
      onChange(selectedIds.filter((id) => id !== empId));
    } else {
      onChange([...selectedIds, empId]);
    }
  };

  const removeSelected = (empId: string) => {
    onChange(selectedIds.filter((id) => id !== empId));
  };

  return (
    <div className="space-y-4">
      {selectedIds.length > 0 && (
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-blue-800">
              已选择 {selectedIds.length} 人
            </span>
            <button
              onClick={() => onChange([])}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              清空选择
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {selectedIds.map((id) => {
                const emp = getEmployeeById(id);
                if (!emp) return null;
                return (
                  <motion.span
                    key={id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-white rounded-full text-sm text-gray-700 border border-blue-200"
                  >
                    <User className="w-3 h-3 text-blue-400" />
                    {emp.name}
                    <button
                      onClick={() => removeSelected(id)}
                      className="ml-1 text-gray-400 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.span>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="搜索员工姓名、部门..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
          />
        </div>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
        >
          <option value="all">全部部门</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id}>
              {dept.name}
            </option>
          ))}
        </select>
      </div>

      <div className="max-h-80 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100">
        {filteredEmployees.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
            <p>未找到匹配的员工</p>
          </div>
        ) : (
          filteredEmployees.map((emp) => (
            <motion.div
              key={emp.id}
              whileHover={{ backgroundColor: '#f8fafc' }}
              onClick={() => toggleEmployee(emp.id)}
              className={cn(
                'flex items-center justify-between p-4 cursor-pointer transition-colors',
                selectedIds.includes(emp.id) && 'bg-blue-50'
              )}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                  {emp.name.charAt(0)}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{emp.name}</p>
                  <p className="text-sm text-gray-500">
                    {getDepartmentName(emp.departmentId)} · 级别 {emp.level}
                  </p>
                </div>
              </div>
              <div
                className={cn(
                  'w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors',
                  selectedIds.includes(emp.id)
                    ? 'bg-blue-500 border-blue-500'
                    : 'border-gray-300'
                )}
              >
                {selectedIds.includes(emp.id) && <Check className="w-4 h-4 text-white" />}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

interface ConflictDisplayProps {
  conflicts: ConflictItem[];
  onResolve?: (conflict: ConflictItem) => void;
  onViewDetail?: (conflict: ConflictItem) => void;
}

const ConflictDisplay = ({ conflicts, onResolve, onViewDetail }: ConflictDisplayProps) => {
  if (conflicts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-green-50 rounded-xl p-8 text-center"
      >
        <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
        <h3 className="text-lg font-semibold text-green-800 mb-2">检测通过</h3>
        <p className="text-green-600">未发现任何冲突，可以继续执行</p>
      </motion.div>
    );
  }

  const unresolvedCount = conflicts.filter((c) => !c.resolved).length;

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'rounded-xl p-4 flex items-center gap-3',
          unresolvedCount > 0 ? 'bg-red-50 border-2 border-red-300 alert-pulse' : 'bg-yellow-50 border border-yellow-200'
        )}
      >
        <AlertTriangle
          className={cn('w-6 h-6', unresolvedCount > 0 ? 'text-red-500' : 'text-yellow-500')}
        />
        <div>
          <p className={cn('font-semibold', unresolvedCount > 0 ? 'text-red-800' : 'text-yellow-800')}>
            检测到 {conflicts.length} 项冲突
          </p>
          <p className={cn('text-sm', unresolvedCount > 0 ? 'text-red-600' : 'text-yellow-600')}>
            {unresolvedCount} 项未解决，{conflicts.length - unresolvedCount} 项已解决
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {conflicts.map((conflict, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={cn(
              'rounded-xl p-4 border transition-all',
              conflict.resolved
                ? 'bg-gray-50 border-gray-200'
                : 'bg-red-50 border-red-300'
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                {conflict.resolved ? (
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded text-xs font-medium',
                        conflict.resolved
                          ? 'bg-gray-200 text-gray-600'
                          : 'bg-red-100 text-red-700'
                      )}
                    >
                      {conflictTypeLabels[conflict.type] || conflict.type}
                    </span>
                    <span className="text-sm font-medium text-gray-900">
                      {getEmployeeName(conflict.employeeId)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{conflict.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!conflict.resolved && onResolve && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onResolve(conflict)}
                    className="px-3 py-1.5 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-1"
                  >
                    <Wrench className="w-3 h-3" />
                    修复
                  </motion.button>
                )}
                {onViewDetail && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onViewDetail(conflict)}
                    className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    详情
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

interface ConflictDetailModalProps {
  conflict: ConflictItem;
  onClose: () => void;
  onResolve: () => void;
}

const ConflictDetailModal = ({ conflict, onClose, onResolve }: ConflictDetailModalProps) => {
  const employee = getEmployeeById(conflict.employeeId);
  const department = employee ? getDepartmentName(employee.departmentId) : '未知';

  const getFixSuggestions = () => {
    switch (conflict.type) {
      case 'permission':
        return [
          '调整该员工到其部门有权限的区域',
          '申请该区域的临时使用权限',
          '从搬迁计划中移除该员工',
        ];
      case 'overlap':
        return [
          '为该员工重新分配其他可用工位',
          '调整其他员工的工位分配',
          '增加目标区域的工位数量',
        ];
      default:
        return ['请联系系统管理员处理'];
    }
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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-bold text-gray-900">冲突详情</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-red-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs font-medium">
                {conflictTypeLabels[conflict.type]}
              </span>
              <span className={cn(
                'px-2 py-0.5 rounded text-xs font-medium',
                conflict.resolved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              )}>
                {conflict.resolved ? '已解决' : '未解决'}
              </span>
            </div>
            <p className="text-gray-700">{conflict.description}</p>
          </div>

          {employee && (
            <div className="bg-gray-50 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">涉及员工</h3>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold text-lg">
                  {employee.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{employee.name}</p>
                  <p className="text-sm text-gray-500">{department} · 级别 {employee.level}</p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-yellow-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-yellow-600" />
              修复建议
            </h3>
            <ul className="space-y-2">
              {getFixSuggestions().map((suggestion, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-yellow-200 text-yellow-800 flex items-center justify-center text-xs font-semibold flex-shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="text-gray-700">{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
          >
            关闭
          </button>
          {!conflict.resolved && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onResolve}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:from-green-600 hover:to-emerald-600 transition-colors flex items-center gap-2"
            >
              <Wrench className="w-4 h-4" />
              一键修复
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

interface CreatePlanModalProps {
  onClose: () => void;
  onCreated: (batchId: string) => void;
}

const CreatePlanModal = ({ onClose, onCreated }: CreatePlanModalProps) => {
  const steps = ['创建计划', '添加人员', '冲突检测', '确认执行'];
  const [currentStep, setCurrentStep] = useState(0);
  const [creating, setCreating] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    targetAreaId: '',
    scheduledStartDate: '',
    scheduledEndDate: '',
    employeeIds: [] as string[],
  });

  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [selectedConflict, setSelectedConflict] = useState<ConflictItem | null>(null);
  const [runDetection, setRunDetection] = useState(false);

  const { areas } = useStationStore();
  const { createBatchMove, confirmBatchMove } = useTaskStore();

  const updateForm = (data: Partial<typeof formData>) => {
    setFormData({ ...formData, ...data });
  };

  const handleNext = () => {
    if (currentStep === 0) {
      if (!formData.name || !formData.targetAreaId || !formData.scheduledStartDate || !formData.scheduledEndDate) {
        alert('请填写完整的计划信息');
        return;
      }
    } else if (currentStep === 1) {
      if (formData.employeeIds.length === 0) {
        alert('请至少选择一名员工');
        return;
      }
      setRunDetection(true);
      const detected = detectConflicts(formData.employeeIds, formData.targetAreaId);
      setConflicts(detected);
    } else if (currentStep === 2) {
      const unresolved = conflicts.filter((c) => !c.resolved).length;
      if (unresolved > 0) {
        if (!window.confirm(`存在 ${unresolved} 项未解决的冲突，是否继续执行？`)) {
          return;
        }
      }
    }
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleResolve = (conflict: ConflictItem) => {
    setConflicts(
      conflicts.map((c) =>
        c.employeeId === conflict.employeeId && c.type === conflict.type
          ? { ...c, resolved: true }
          : c
      )
    );
  };

  const handleCreate = async () => {
    setCreating(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const newBatch = createBatchMove({
      ...formData,
    });

    if (newBatch) {
      confirmBatchMove(newBatch.id);
      onCreated(newBatch.id);
    }
    setCreating(false);
  };

  const canGoNext = () => {
    switch (currentStep) {
      case 0:
        return formData.name && formData.targetAreaId && formData.scheduledStartDate && formData.scheduledEndDate;
      case 1:
        return formData.employeeIds.length > 0;
      case 2:
        return true;
      default:
        return true;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">计划名称 *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => updateForm({ name: e.target.value })}
                placeholder="请输入计划名称"
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">计划描述</label>
              <textarea
                value={formData.description}
                onChange={(e) => updateForm({ description: e.target.value })}
                placeholder="请输入计划描述"
                rows={3}
                className="input resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">目标区域 *</label>
              <select
                value={formData.targetAreaId}
                onChange={(e) => updateForm({ targetAreaId: e.target.value })}
                className="input"
              >
                <option value="">请选择目标区域</option>
                {areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name} (可用工位: {area.availableStations}/{area.totalStations})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">开始日期 *</label>
                <input
                  type="date"
                  value={formData.scheduledStartDate}
                  onChange={(e) => updateForm({ scheduledStartDate: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">结束日期 *</label>
                <input
                  type="date"
                  value={formData.scheduledEndDate}
                  onChange={(e) => updateForm({ scheduledEndDate: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </motion.div>
        );

      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <EmployeeSelector
              selectedIds={formData.employeeIds}
              onChange={(ids) => updateForm({ employeeIds: ids })}
            />
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            {!runDetection ? (
              <div className="text-center py-12">
                <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-yellow-500" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">准备检测冲突</h3>
                <p className="text-gray-500 mb-6">
                  系统将自动检测权限冲突和工位重叠冲突
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setRunDetection(true);
                    const detected = detectConflicts(formData.employeeIds, formData.targetAreaId);
                    setConflicts(detected);
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium hover:from-blue-600 hover:to-purple-600 transition-colors flex items-center gap-2 mx-auto"
                >
                  <Search className="w-5 h-5" />
                  开始检测
                </motion.button>
              </div>
            ) : (
              <ConflictDisplay
                conflicts={conflicts}
                onResolve={handleResolve}
                onViewDetail={(c) => setSelectedConflict(c)}
              />
            )}
          </motion.div>
        );

      case 3:
        const unresolvedCount = conflicts.filter((c) => !c.resolved).length;

        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-blue-500" />
                计划摘要
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">计划名称</p>
                  <p className="font-medium text-gray-900">{formData.name}</p>
                </div>
                <div>
                  <p className="text-gray-500">目标区域</p>
                  <p className="font-medium text-gray-900">{getAreaName(formData.targetAreaId)}</p>
                </div>
                <div>
                  <p className="text-gray-500">时间窗口</p>
                  <p className="font-medium text-gray-900">
                    {formData.scheduledStartDate} ~ {formData.scheduledEndDate}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">搬迁人数</p>
                  <p className="font-medium text-gray-900">{formData.employeeIds.length} 人</p>
                </div>
                <div>
                  <p className="text-gray-500">冲突状态</p>
                  <p className={cn(
                    'font-medium',
                    unresolvedCount > 0 ? 'text-red-600' : 'text-green-600'
                  )}>
                    {unresolvedCount > 0 ? `${unresolvedCount} 项未解决` : '全部已解决'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-500" />
                优先级预览
              </h3>
              <div className="max-h-60 overflow-y-auto space-y-2">
                {formData.employeeIds.slice(0, 10).map((empId) => {
                  const emp = getEmployeeById(empId);
                  if (!emp) return null;
                  const priority = calculatePriority(empId, emp.departmentId);
                  return (
                    <div
                      key={empId}
                      className="flex items-center justify-between p-3 bg-white rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-sm font-semibold">
                          {emp.name.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">{emp.name}</span>
                      </div>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-xs font-medium',
                          priority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : priority === 'medium'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {PRIORITY_LABELS[priority]}优先级
                      </span>
                    </div>
                  );
                })}
                {formData.employeeIds.length > 10 && (
                  <p className="text-center text-sm text-gray-500 pt-2">
                    还有 {formData.employeeIds.length - 10} 人...
                  </p>
                )}
              </div>
            </div>

            {unresolvedCount > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-red-800">存在未解决的冲突</p>
                    <p className="text-sm text-red-600">
                      未解决的冲突可能导致任务创建失败或搬迁过程出现问题，建议返回修复后再执行。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        );

      default:
        return null;
    }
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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">创建批量搬迁计划</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 pt-8">
          <StepIndicator currentStep={currentStep} steps={steps} />
        </div>

        <div className="px-6 pb-6 overflow-y-auto max-h-[calc(90vh-280px)]">
          {renderStepContent()}
        </div>

        <div className="flex items-center justify-between p-6 border-t border-gray-100 bg-gray-50">
          <button
            onClick={handlePrev}
            disabled={currentStep === 0}
            className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            上一步
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
            >
              取消
            </button>
            {currentStep === steps.length - 1 ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCreate}
                disabled={creating}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:from-green-600 hover:to-emerald-600 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    创建中...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    确认执行
                  </>
                )}
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={!canGoNext()}
                className="px-6 py-2.5 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                下一步
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedConflict && (
          <ConflictDetailModal
            conflict={selectedConflict}
            onClose={() => setSelectedConflict(null)}
            onResolve={() => {
              handleResolve(selectedConflict);
              setSelectedConflict(null);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

interface BatchMoveDetailModalProps {
  batch: BatchMove;
  onClose: () => void;
  onRunDetection: () => void;
  onConfirm: () => void;
}

const BatchMoveDetailModal = ({
  batch,
  onClose,
  onRunDetection,
  onConfirm,
}: BatchMoveDetailModalProps) => {
  const [selectedConflict, setSelectedConflict] = useState<ConflictItem | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'conflicts' | 'tasks'>('overview');

  const tasks = useTaskStore
    .getState()
    .moveTasks.filter((t) => t.batchMoveId === batch.id);

  const handleResolve = (conflict: ConflictItem) => {
    const updatedConflicts = batch.conflicts.map((c) =>
      c.employeeId === conflict.employeeId && c.type === conflict.type
        ? { ...c, resolved: true }
        : c
    );
    useTaskStore.setState((state) => ({
      batchMoves: state.batchMoves.map((b) =>
        b.id === batch.id ? { ...b, conflicts: updatedConflicts } : b
      ),
    }));
  };

  const tabs = [
    { key: 'overview', label: '概览' },
    { key: 'conflicts', label: `冲突 (${batch.conflicts.length})` },
    { key: 'tasks', label: `任务 (${tasks.length})` },
  ];

  const unresolvedCount = batch.conflicts.filter((c) => !c.resolved).length;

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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">{batch.name}</h2>
            <span className={cn('px-3 py-1 rounded-full text-xs font-medium', statusColors[batch.status])}>
              {BATCH_MOVE_STATUS_LABELS[batch.status]}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex border-b border-gray-100">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={cn(
                'flex-1 px-6 py-4 text-sm font-medium transition-colors relative',
                activeTab === tab.key
                  ? 'text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {tab.label}
              {activeTab === tab.key && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500"
                />
              )}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4">基本信息</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">计划描述</p>
                    <p className="font-medium text-gray-900">{batch.description || '无'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">目标区域</p>
                    <p className="font-medium text-gray-900 flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      {getAreaName(batch.targetAreaId)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">时间窗口</p>
                    <p className="font-medium text-gray-900 flex items-center gap-1">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      {batch.scheduledStartDate} ~ {batch.scheduledEndDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">创建时间</p>
                    <p className="font-medium text-gray-900">{batch.createdAt}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-500" />
                  搬迁人员 ({batch.employeeIds.length} 人)
                </h3>
                <div className="flex flex-wrap gap-2">
                  {batch.employeeIds.map((empId) => {
                    const emp = getEmployeeById(empId);
                    if (!emp) return null;
                    const priority = calculatePriority(empId, emp.departmentId);
                    return (
                      <div
                        key={empId}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-gray-200"
                      >
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-semibold">
                          {emp.name.charAt(0)}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{emp.name}</span>
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-xs font-medium',
                            priority === 'high'
                              ? 'bg-red-100 text-red-700'
                              : priority === 'medium'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-gray-100 text-gray-600'
                          )}
                        >
                          {PRIORITY_LABELS[priority]}
                        </span>
                      </div>
                    );
                  })}
                  {batch.employeeIds.length === 0 && (
                    <p className="text-gray-400">暂无人员</p>
                  )}
                </div>
              </div>

              {unresolvedCount > 0 && (
                <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6 alert-pulse">
                  <div className="flex items-start gap-4">
                    <AlertTriangle className="w-8 h-8 text-red-500 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-red-800 mb-1">存在未解决冲突</h3>
                      <p className="text-red-600 mb-4">
                        该计划存在 {unresolvedCount} 项未解决的冲突，请先处理冲突后再确认执行。
                      </p>
                      <button
                        onClick={() => setActiveTab('conflicts')}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
                      >
                        查看冲突详情
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'conflicts' && (
            <ConflictDisplay
              conflicts={batch.conflicts}
              onResolve={handleResolve}
              onViewDetail={(c) => setSelectedConflict(c)}
            />
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Clock className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium text-gray-500">暂无任务</p>
                  <p className="text-sm">确认计划后将自动生成搬迁任务</p>
                </div>
              ) : (
                tasks.map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-gray-50 rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                          {getEmployeeName(task.employeeId).charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {getEmployeeName(task.employeeId)}
                          </p>
                          <p className="text-sm text-gray-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {task.fromStationId ? task.fromStationId : '无'}
                            <ArrowRight className="w-3 h-3" />
                            <span className="text-blue-600">{task.toStationId}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-xs font-medium',
                            task.priority === 'high'
                              ? 'bg-red-100 text-red-700'
                              : task.priority === 'medium'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-gray-100 text-gray-600'
                          )}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
          >
            关闭
          </button>
          {batch.status === 'draft' && (
            <>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onRunDetection}
                className="px-5 py-2.5 rounded-xl bg-purple-500 text-white font-medium hover:bg-purple-600 transition-colors flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                重新检测
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onConfirm}
                disabled={unresolvedCount > 0}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:from-green-600 hover:to-emerald-600 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                确认执行
              </motion.button>
            </>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedConflict && (
          <ConflictDetailModal
            conflict={selectedConflict}
            onClose={() => setSelectedConflict(null)}
            onResolve={() => {
              handleResolve(selectedConflict);
              setSelectedConflict(null);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default function BatchMovePage() {
  const { batchMoves, runConflictDetection, confirmBatchMove } = useTaskStore();
  const { currentUser } = useAuthStore();

  const [statusFilter, setStatusFilter] = useState<BatchMoveStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<BatchMove | null>(null);

  const statusOptions: { value: BatchMoveStatus | 'all'; label: string }[] = [
    { value: 'all', label: '全部状态' },
    { value: 'draft', label: '草稿' },
    { value: 'confirmed', label: '已确认' },
    { value: 'in_progress', label: '进行中' },
    { value: 'completed', label: '已完成' },
  ];

  const filteredBatches = useMemo(() => {
    return batchMoves.filter((batch) => {
      if (statusFilter !== 'all' && batch.status !== statusFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          batch.name.toLowerCase().includes(query) ||
          batch.description.toLowerCase().includes(query) ||
          getAreaName(batch.targetAreaId).toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [batchMoves, statusFilter, searchQuery]);

  const handleCreated = (batchId: string) => {
    setShowCreateModal(false);
    const newBatch = useTaskStore.getState().getBatchMoveById(batchId);
    if (newBatch) {
      setSelectedBatch(newBatch);
    }
  };

  const handleRunDetection = () => {
    if (selectedBatch) {
      runConflictDetection(selectedBatch.id);
      const updated = useTaskStore.getState().getBatchMoveById(selectedBatch.id);
      if (updated) {
        setSelectedBatch(updated);
      }
    }
  };

  const handleConfirm = () => {
    if (selectedBatch && window.confirm('确定要确认并执行该批量搬迁计划吗？')) {
      confirmBatchMove(selectedBatch.id);
      const updated = useTaskStore.getState().getBatchMoveById(selectedBatch.id);
      if (updated) {
        setSelectedBatch(updated);
      }
    }
  };

  const stats = useMemo(() => {
    const total = batchMoves.length;
    const draft = batchMoves.filter((b) => b.status === 'draft').length;
    const inProgress = batchMoves.filter((b) => b.status === 'in_progress' || b.status === 'confirmed').length;
    const completed = batchMoves.filter((b) => b.status === 'completed').length;
    const withConflicts = batchMoves.filter((b) => b.conflicts.some((c) => !c.resolved)).length;
    return { total, draft, inProgress, completed, withConflicts };
  }, [batchMoves]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">批量搬迁管理</h1>
              <p className="text-gray-500">管理批量工位搬迁计划，检测冲突并跟踪执行进度</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium hover:from-blue-600 hover:to-purple-600 transition-colors flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              新建计划
            </motion.button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6"
        >
          {[
            { label: '总计划数', value: stats.total, color: 'blue' },
            { label: '草稿', value: stats.draft, color: 'gray' },
            { label: '进行中', value: stats.inProgress, color: 'orange' },
            { label: '已完成', value: stats.completed, color: 'green' },
            { label: '有冲突', value: stats.withConflicts, color: 'red' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.15 + index * 0.05 }}
              className="bg-white rounded-xl p-4 border border-gray-100"
            >
              <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
              <p
                className={cn(
                  'text-2xl font-bold',
                  stat.color === 'blue' && 'text-blue-600',
                  stat.color === 'gray' && 'text-gray-600',
                  stat.color === 'orange' && 'text-orange-600',
                  stat.color === 'green' && 'text-green-600',
                  stat.color === 'red' && 'text-red-600'
                )}
              >
                {stat.value}
              </p>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="搜索计划名称、描述、目标区域..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <div className="flex gap-2">
                {statusOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setStatusFilter(option.value)}
                    className={cn(
                      'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                      statusFilter === option.value
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
            <span>
              共 <span className="font-semibold text-gray-900">{filteredBatches.length}</span> 条记录
            </span>
            {(statusFilter !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  setStatusFilter('all');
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
            {filteredBatches.length > 0 ? (
              filteredBatches.map((batch, index) => (
                <BatchMoveCard
                  key={batch.id}
                  batch={batch}
                  onClick={() => setSelectedBatch(batch)}
                  index={index}
                />
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400"
              >
                <Users className="w-16 h-16 mb-4 text-gray-300" />
                <p className="text-lg font-medium text-gray-500">暂无批量搬迁计划</p>
                <p className="text-sm">点击"新建计划"按钮创建第一个批量搬迁计划</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showCreateModal && (
          <CreatePlanModal
            onClose={() => setShowCreateModal(false)}
            onCreated={handleCreated}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedBatch && (
          <BatchMoveDetailModal
            batch={selectedBatch}
            onClose={() => setSelectedBatch(null)}
            onRunDetection={handleRunDetection}
            onConfirm={handleConfirm}
          />
        )}
      </AnimatePresence>
    </div>
  );
}