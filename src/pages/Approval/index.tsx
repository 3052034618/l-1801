import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Building2,
  User,
  Calendar,
  FileText,
  MapPin,
  Monitor,
  Star,
  CheckSquare,
  Square,
  Loader2,
  MessageSquare,
  ArrowUpDown,
} from 'lucide-react';
import type { StationApplication, ApplicationStatus } from '@/types';
import { APPLICATION_STATUS_LABELS, STATION_TYPE_LABELS } from '@/types';
import { useApplicationStore } from '@/store/useApplicationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useStationStore } from '@/store/useStationStore';
import {
  getEmployeeName,
  getDepartmentName,
  getAreaName,
  getStationCode,
  departments,
  getEmployeeById,
} from '@/utils/mock';
import { cn } from '@/lib/utils';

type TabType = 'pending' | 'history';

export default function ApprovalManagement() {
  const { currentUser } = useAuthStore();
  const { areas, getStationById } = useStationStore();
  const {
    applications,
    getPendingApplications,
    approveApplication,
    rejectApplication,
    batchApprove,
  } = useApplicationStore();

  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [searchName, setSearchName] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedApplication, setSelectedApplication] = useState<StationApplication | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [approvalComment, setApprovalComment] = useState('');
  const [selectedStationId, setSelectedStationId] = useState<string>('');
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [isBatchApproving, setIsBatchApproving] = useState(false);
  const [sortField, setSortField] = useState<'createdAt' | 'expectedMoveDate'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const pageSize = 5;

  const pendingApplications = useMemo(() => {
    const pending = getPendingApplications(
      currentUser?.role === 'admin' ? undefined : currentUser?.departmentId
    );
    return pending;
  }, [applications, currentUser]);

  const historyApplications = useMemo(() => {
    const history = applications.filter((a) => a.status !== 'pending');
    if (currentUser?.role !== 'admin') {
      return history.filter((a) => a.approverId === currentUser?.id);
    }
    return history;
  }, [applications, currentUser]);

  const filteredList = useMemo(() => {
    const list = activeTab === 'pending' ? pendingApplications : historyApplications;

    let filtered = [...list];

    if (searchName) {
      filtered = filtered.filter((a) =>
        getEmployeeName(a.employeeId).toLowerCase().includes(searchName.toLowerCase())
      );
    }

    if (selectedDepartment) {
      filtered = filtered.filter((a) => {
        const emp = getEmployeeById(a.employeeId);
        return emp?.departmentId === selectedDepartment;
      });
    }

    filtered.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (sortOrder === 'asc') {
        return aVal.localeCompare(bVal);
      }
      return bVal.localeCompare(aVal);
    });

    return filtered;
  }, [
    activeTab,
    pendingApplications,
    historyApplications,
    searchName,
    selectedDepartment,
    sortField,
    sortOrder,
  ]);

  const totalPages = Math.ceil(filteredList.length / pageSize);
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage]);

  const handleSort = (field: 'createdAt' | 'expectedMoveDate') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === paginatedList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedList.map((a) => a.id));
    }
  };

  const handleSelectItem = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleViewDetail = (application: StationApplication) => {
    setSelectedApplication(application);
    setSelectedStationId(application.recommendedStations[0]?.stationId || '');
    setApprovalComment('');
    setShowDetailModal(true);
  };

  const handleApprove = async () => {
    if (!selectedApplication || !selectedStationId || !currentUser) return;

    setIsApproving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      approveApplication(
        selectedApplication.id,
        currentUser.id,
        approvalComment || '审批通过',
        selectedStationId
      );
      setShowDetailModal(false);
      setSelectedIds([]);
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (!selectedApplication || !currentUser) return;
    if (!approvalComment.trim()) {
      alert('请填写驳回原因');
      return;
    }

    setIsRejecting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      rejectApplication(selectedApplication.id, currentUser.id, approvalComment);
      setShowDetailModal(false);
      setSelectedIds([]);
    } finally {
      setIsRejecting(false);
    }
  };

  const handleBatchApprove = async () => {
    if (selectedIds.length === 0 || !currentUser) return;

    setIsBatchApproving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      batchApprove(selectedIds, currentUser.id);
      setSelectedIds([]);
    } finally {
      setIsBatchApproving(false);
    }
  };

  const renderStars = (score: number) => {
    const stars = Math.round(score / 20);
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={cn(
              'w-3.5 h-3.5',
              i < stars ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
            )}
          />
        ))}
        <span className="ml-1 text-xs font-semibold text-gray-700">{score}分</span>
      </div>
    );
  };

  const getStatusBadge = (status: ApplicationStatus) => {
    const styles = {
      pending: 'bg-amber-100 text-amber-700 border-amber-200',
      approved: 'bg-cyan-100 text-cyan-700 border-cyan-200',
      rejected: 'bg-red-100 text-red-700 border-red-200',
    };
    const icons = {
      pending: Clock,
      approved: CheckCircle,
      rejected: XCircle,
    };
    const Icon = icons[status];
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border',
          styles[status]
        )}
      >
        <Icon className="w-3.5 h-3.5" />
        {APPLICATION_STATUS_LABELS[status]}
      </span>
    );
  };

  const getStationTypeBadge = (type: string) => {
    const styles = {
      independent: 'bg-purple-100 text-purple-700',
      shared: 'bg-blue-100 text-blue-700',
      open: 'bg-green-100 text-green-700',
    };
    return (
      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', styles[type as keyof typeof styles])}>
        {STATION_TYPE_LABELS[type as keyof typeof STATION_TYPE_LABELS]}
      </span>
    );
  };

  const availableDepartments = useMemo(() => {
    if (currentUser?.role === 'admin') {
      return departments;
    }
    return departments.filter((d) => d.id === currentUser?.departmentId);
  }, [currentUser]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">审批管理</h1>
        <p className="text-gray-500">管理工位申请的审批流程，查看审批历史记录</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => {
              setActiveTab('pending');
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            className={cn(
              'flex items-center gap-2 px-6 py-4 font-medium text-sm border-b-2 transition-colors',
              activeTab === 'pending'
                ? 'border-blue-500 text-blue-600 bg-blue-50/50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            )}
          >
            <Clock className="w-4 h-4" />
            待审批
            {pendingApplications.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                {pendingApplications.length}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab('history');
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            className={cn(
              'flex items-center gap-2 px-6 py-4 font-medium text-sm border-b-2 transition-colors',
              activeTab === 'history'
                ? 'border-blue-500 text-blue-600 bg-blue-50/50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            )}
          >
            <FileText className="w-4 h-4" />
            审批历史
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索申请人姓名..."
                value={searchName}
                onChange={(e) => {
                  setSearchName(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={selectedDepartment}
                onChange={(e) => {
                  setSelectedDepartment(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 text-sm bg-white"
              >
                <option value="">全部部门</option>
                {availableDepartments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {activeTab === 'pending' && selectedIds.length > 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={handleBatchApprove}
                disabled={isBatchApproving}
                className="ml-auto flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-medium text-sm hover:from-green-600 hover:to-emerald-600 transition-all shadow-lg shadow-green-200 disabled:opacity-50"
              >
                {isBatchApproving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    批量审批中...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    批量通过 ({selectedIds.length})
                  </>
                )}
              </motion.button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {activeTab === 'pending' && (
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={handleSelectAll}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      {selectedIds.length === paginatedList.length && paginatedList.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-blue-500" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-300" />
                      )}
                    </button>
                  </th>
                )}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  申请人
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  部门
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  期望工位
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                  onClick={() => handleSort('expectedMoveDate')}
                >
                  <div className="flex items-center gap-1">
                    期望搬迁日期
                    <ArrowUpDown
                      className={cn(
                        'w-3.5 h-3.5 transition-colors',
                        sortField === 'expectedMoveDate' ? 'text-blue-500' : 'text-gray-300'
                      )}
                    />
                  </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  状态
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                  onClick={() => handleSort('createdAt')}
                >
                  <div className="flex items-center gap-1">
                    申请时间
                    <ArrowUpDown
                      className={cn(
                        'w-3.5 h-3.5 transition-colors',
                        sortField === 'createdAt' ? 'text-blue-500' : 'text-gray-300'
                      )}
                    />
                  </div>
                </th>
                {activeTab === 'history' && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    审批人
                  </th>
                )}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {paginatedList.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTab === 'pending' ? 8 : 9}
                    className="px-4 py-16 text-center"
                  >
                    <div className="flex flex-col items-center">
                      <AlertCircle className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500">暂无{activeTab === 'pending' ? '待审批' : '审批历史'}记录</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedList.map((application, index) => (
                  <motion.tr
                    key={application.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-gray-50/50 transition-colors"
                  >
                    {activeTab === 'pending' && (
                      <td className="px-4 py-4">
                        <button
                          onClick={() => handleSelectItem(application.id)}
                          className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          {selectedIds.includes(application.id) ? (
                            <CheckSquare className="w-5 h-5 text-blue-500" />
                          ) : (
                            <Square className="w-5 h-5 text-gray-300" />
                          )}
                        </button>
                      </td>
                    )}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-medium text-sm">
                          {getEmployeeName(application.employeeId).charAt(0)}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {getEmployeeName(application.employeeId)}
                          </div>
                          <div className="text-xs text-gray-500">
                            {getEmployeeById(application.employeeId)?.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-700">
                        {getDepartmentName(getEmployeeById(application.employeeId)?.departmentId || '')}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          <span className="text-sm text-gray-700">
                            {getAreaName(application.expectedAreaId)}
                          </span>
                        </div>
                        {getStationTypeBadge(application.expectedType)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-sm text-gray-700">{application.expectedMoveDate}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">{getStatusBadge(application.status)}</td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-500">{application.createdAt}</span>
                    </td>
                    {activeTab === 'history' && (
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          <span className="text-sm text-gray-700">
                            {application.approverId ? getEmployeeName(application.approverId) : '-'}
                          </span>
                        </div>
                      </td>
                    )}
                    <td className="px-4 py-4">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleViewDetail(application)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        查看详情
                      </motion.button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              共 <span className="font-medium text-gray-700">{filteredList.length}</span> 条记录，
              第 <span className="font-medium text-gray-700">{currentPage}</span> /{' '}
              <span className="font-medium text-gray-700">{totalPages}</span> 页
            </div>
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={cn(
                  'p-2 rounded-lg border transition-colors',
                  currentPage === 1
                    ? 'border-gray-100 text-gray-300 cursor-not-allowed'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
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
                      'w-9 h-9 rounded-lg text-sm font-medium transition-colors',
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
                  'p-2 rounded-lg border transition-colors',
                  currentPage === totalPages
                    ? 'border-gray-100 text-gray-300 cursor-not-allowed'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                )}
              >
                <ChevronRight className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showDetailModal && selectedApplication && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDetailModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">申请详情</h3>
                      <p className="text-xs text-gray-500">申请编号：{selectedApplication.id}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <User className="w-4 h-4 text-blue-500" />
                        申请人信息
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">姓名</span>
                          <span className="font-medium text-gray-900">
                            {getEmployeeName(selectedApplication.employeeId)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">部门</span>
                          <span className="font-medium text-gray-900">
                            {getDepartmentName(
                              getEmployeeById(selectedApplication.employeeId)?.departmentId || ''
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">级别</span>
                          <span className="font-medium text-gray-900">
                            {getEmployeeById(selectedApplication.employeeId)?.level}级
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-amber-500" />
                        申请信息
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">期望区域</span>
                          <span className="font-medium text-gray-900">
                            {getAreaName(selectedApplication.expectedAreaId)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">工位类型</span>
                          <span className="font-medium text-gray-900">
                            {STATION_TYPE_LABELS[selectedApplication.expectedType]}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">期望搬迁日期</span>
                          <span className="font-medium text-gray-900">
                            {selectedApplication.expectedMoveDate}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-gray-500" />
                      申请原因
                    </h4>
                    <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700">
                      {selectedApplication.reason}
                    </div>
                  </div>

                  <div className="mb-6">
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-green-500" />
                      推荐工位
                    </h4>
                    {selectedApplication.recommendedStations.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <AlertCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                        <p>暂无推荐工位</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {selectedApplication.recommendedStations.map((rec, index) => {
                          const station = getStationById(rec.stationId);
                          if (!station) return null;

                          const isSelected = selectedStationId === rec.stationId;

                          return (
                            <motion.div
                              key={rec.stationId}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                              whileHover={{ scale: 1.02 }}
                              onClick={() =>
                                selectedApplication.status === 'pending' &&
                                setSelectedStationId(rec.stationId)
                              }
                              className={cn(
                                'relative rounded-xl p-4 border-2 transition-all',
                                selectedApplication.status === 'pending'
                                  ? 'cursor-pointer'
                                  : 'cursor-default',
                                isSelected
                                  ? 'border-blue-500 bg-blue-50 shadow-lg shadow-blue-100'
                                  : 'border-gray-200 bg-white hover:border-blue-300'
                              )}
                            >
                              {isSelected && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="absolute -top-2 -right-2"
                                >
                                  <CheckCircle className="w-6 h-6 text-blue-500 fill-white" />
                                </motion.div>
                              )}

                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-gray-900">
                                  {getStationCode(rec.stationId)}
                                </span>
                                {getStationTypeBadge(station.type)}
                              </div>

                              <div className="mb-2">{renderStars(rec.score)}</div>

                              <div className="flex items-center gap-1 text-xs text-gray-600 mb-2">
                                <MapPin className="w-3 h-3 text-gray-400" />
                                {getAreaName(station.areaId)}
                              </div>

                              <div className="flex items-center gap-1 text-xs text-gray-600 mb-3">
                                <Monitor className="w-3 h-3 text-gray-400" />
                                <span className="truncate">
                                  {station.equipment.slice(0, 2).join('、')}
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-1">
                                {rec.reasons.slice(0, 2).map((reason, i) => (
                                  <span
                                    key={i}
                                    className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full"
                                  >
                                    {reason}
                                  </span>
                                ))}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {selectedApplication.status !== 'pending' && (
                    <div className="mb-6">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-purple-500" />
                        审批意见
                      </h4>
                      <div
                        className={cn(
                          'rounded-xl p-4 text-sm',
                          selectedApplication.status === 'approved'
                            ? 'bg-cyan-50 border border-cyan-100'
                            : 'bg-red-50 border border-red-100'
                        )}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {selectedApplication.status === 'approved' ? (
                            <CheckCircle className="w-4 h-4 text-cyan-600" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600" />
                          )}
                          <span
                            className={cn(
                              'font-medium',
                              selectedApplication.status === 'approved'
                                ? 'text-cyan-700'
                                : 'text-red-700'
                            )}
                          >
                            {selectedApplication.status === 'approved' ? '已通过' : '已驳回'}
                          </span>
                          <span className="text-gray-500 text-xs ml-auto">
                            审批人：{selectedApplication.approverId ? getEmployeeName(selectedApplication.approverId) : ''}
                          </span>
                        </div>
                        <p className="text-gray-700">{selectedApplication.approvalComment}</p>
                        {selectedApplication.assignedStationId && (
                          <div className="mt-2 pt-2 border-t border-gray-200">
                            <span className="text-gray-500 text-xs">分配工位：</span>
                            <span className="font-medium text-gray-900">
                              {getStationCode(selectedApplication.assignedStationId)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedApplication.status === 'pending' && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-blue-500" />
                        审批意见
                      </h4>
                      <textarea
                        value={approvalComment}
                        onChange={(e) => setApprovalComment(e.target.value)}
                        rows={3}
                        placeholder="请填写审批意见（驳回时必填）..."
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 text-sm resize-none"
                      />
                    </div>
                  )}
                </div>

                {selectedApplication.status === 'pending' && (
                  <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex items-center justify-end gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowDetailModal(false)}
                      className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors"
                    >
                      取消
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleReject}
                      disabled={isRejecting}
                      className="flex items-center gap-2 px-5 py-2.5 bg-red-500 text-white rounded-xl font-medium text-sm hover:bg-red-600 transition-colors shadow-lg shadow-red-200 disabled:opacity-50"
                    >
                      {isRejecting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          驳回中...
                        </>
                      ) : (
                        <>
                          <X className="w-4 h-4" />
                          驳回
                        </>
                      )}
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleApprove}
                      disabled={isApproving || !selectedStationId}
                      className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-medium text-sm hover:from-green-600 hover:to-emerald-600 transition-all shadow-lg shadow-green-200 disabled:opacity-50"
                    >
                      {isApproving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          审批中...
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          通过
                        </>
                      )}
                    </motion.button>
                  </div>
                )}

                {selectedApplication.status !== 'pending' && (
                  <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex items-center justify-end">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowDetailModal(false)}
                      className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors"
                    >
                      关闭
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
