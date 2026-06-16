import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings as SettingsIcon,
  Building2,
  Layers,
  FileText,
  Users,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Download,
  Filter,
  Search,
  ChevronLeft,
  ChevronRight,
  Building,
  User,
  Shield,
  Calendar,
  Clock,
  Monitor,
  Coffee,
  Warehouse,
} from 'lucide-react';
import { useStationStore } from '@/store/useStationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { areas, departments, employees, getDepartmentName, getEmployeeName } from '@/utils/mock';
import { exportLogsToExcel } from '@/utils/excel';
import type { Area, OperationLog, StationType, UserRole, TargetType } from '@/types';
import { STATION_TYPE_LABELS, ROLE_LABELS } from '@/types';

type TabKey = 'areas' | 'station-types' | 'logs' | 'roles';

interface StationTypeConfig {
  type: StationType;
  minLevel: number;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const stationTypeConfigs: StationTypeConfig[] = [
  {
    type: 'independent',
    minLevel: 6,
    description: '独立办公室，私密性强，适合管理层和资深员工',
    icon: <Building className="h-6 w-6" />,
    color: 'from-primary-600 to-primary-800',
  },
  {
    type: 'shared',
    minLevel: 4,
    description: '共享工位，多人共用，适合核心团队成员',
    icon: <Users className="h-6 w-6" />,
    color: 'from-cyan-500 to-cyan-700',
  },
  {
    type: 'open',
    minLevel: 1,
    description: '开放办公区，灵活自由，适合新员工和临时访客',
    icon: <Coffee className="h-6 w-6" />,
    color: 'from-amber-500 to-amber-700',
  },
];

const actionLabels: Record<string, string> = {
  '提交工位申请': '工位申请',
  '审批通过': '审批通过',
  '审批驳回': '审批驳回',
  '创建批量搬迁计划': '创建计划',
  '确认场地就绪': '场地确认',
  '扫码确认工位': '工位确认',
};

const targetTypeLabels: Record<TargetType, string> = {
  application: '工位申请',
  task: '搬迁任务',
  station: '工位',
  employee: '员工',
  setting: '系统设置',
};

export default function Settings() {
  const [activeTab, setActiveTab] = useState<TabKey>('areas');
  const { operationLogs, addOperationLog } = useStationStore();
  const { currentUser, switchUser } = useAuthStore();
  const [areaList, setAreaList] = useState<Area[]>(areas);

  const [showAreaModal, setShowAreaModal] = useState(false);
  const [editingArea, setEditingArea] = useState<Area | null>(null);
  const [areaForm, setAreaForm] = useState({
    name: '',
    floor: 1,
    departmentId: '',
    totalStations: 0,
    availableStations: 0,
  });

  const [typeConfigs, setTypeConfigs] = useState<StationTypeConfig[]>(stationTypeConfigs);

  const [logFilter, setLogFilter] = useState({
    action: '',
    targetType: '',
    startDate: '',
    endDate: '',
  });
  const [logPage, setLogPage] = useState(1);
  const pageSize = 10;

  const [searchKeyword, setSearchKeyword] = useState('');

  const tabs = [
    { key: 'areas', label: '区域管理', icon: <Building2 className="h-4 w-4" /> },
    { key: 'station-types', label: '工位类型', icon: <Layers className="h-4 w-4" /> },
    { key: 'logs', label: '操作日志', icon: <FileText className="h-4 w-4" /> },
    { key: 'roles', label: '用户角色', icon: <Users className="h-4 w-4" /> },
  ];

  const handleOpenAreaModal = (area?: Area) => {
    if (area) {
      setEditingArea(area);
      setAreaForm({
        name: area.name,
        floor: area.floor,
        departmentId: area.departmentId || '',
        totalStations: area.totalStations,
        availableStations: area.availableStations,
      });
    } else {
      setEditingArea(null);
      setAreaForm({
        name: '',
        floor: 1,
        departmentId: '',
        totalStations: 0,
        availableStations: 0,
      });
    }
    setShowAreaModal(true);
  };

  const handleSaveArea = () => {
    if (!areaForm.name.trim()) return;

    if (editingArea) {
      setAreaList((prev) =>
        prev.map((a) =>
          a.id === editingArea.id
            ? {
                ...a,
                name: areaForm.name,
                floor: areaForm.floor,
                departmentId: areaForm.departmentId || null,
                totalStations: areaForm.totalStations,
                availableStations: areaForm.availableStations,
              }
            : a
        )
      );
      addOperationLog({
        operatorId: currentUser?.id || '',
        action: '编辑区域',
        targetType: 'setting',
        targetId: editingArea.id,
        details: { areaName: areaForm.name },
      });
    } else {
      const newArea: Area = {
        id: `area-${Date.now()}`,
        name: areaForm.name,
        floor: areaForm.floor,
        departmentId: areaForm.departmentId || null,
        totalStations: areaForm.totalStations,
        availableStations: areaForm.availableStations,
      };
      setAreaList((prev) => [...prev, newArea]);
      addOperationLog({
        operatorId: currentUser?.id || '',
        action: '新增区域',
        targetType: 'setting',
        targetId: newArea.id,
        details: { areaName: areaForm.name },
      });
    }
    setShowAreaModal(false);
  };

  const handleDeleteArea = (id: string) => {
    if (window.confirm('确定要删除该区域吗？')) {
      setAreaList((prev) => prev.filter((a) => a.id !== id));
      addOperationLog({
        operatorId: currentUser?.id || '',
        action: '删除区域',
        targetType: 'setting',
        targetId: id,
        details: {},
      });
    }
  };

  const handleLevelChange = (type: StationType, value: number) => {
    setTypeConfigs((prev) =>
      prev.map((c) => (c.type === type ? { ...c, minLevel: value } : c))
    );
    addOperationLog({
      operatorId: currentUser?.id || '',
      action: '调整工位级别要求',
      targetType: 'setting',
      targetId: type,
      details: { type, minLevel: value },
    });
  };

  const filteredLogs = useMemo(() => {
    return operationLogs.filter((log) => {
      if (logFilter.action && log.action !== logFilter.action) return false;
      if (logFilter.targetType && log.targetType !== logFilter.targetType) return false;
      if (logFilter.startDate && log.createdAt < logFilter.startDate) return false;
      if (logFilter.endDate && log.createdAt > logFilter.endDate + ' 23:59:59') return false;
      return true;
    });
  }, [operationLogs, logFilter]);

  const paginatedLogs = useMemo(() => {
    const start = (logPage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, logPage]);

  const totalPages = Math.ceil(filteredLogs.length / pageSize);

  const handleExportLogs = () => {
    exportLogsToExcel(filteredLogs);
    addOperationLog({
      operatorId: currentUser?.id || '',
      action: '导出操作日志',
      targetType: 'setting',
      targetId: 'logs',
      details: { count: filteredLogs.length },
    });
  };

  const handleSwitchUser = (userId: string) => {
    switchUser(userId);
  };

  const roleColors: Record<UserRole, string> = {
    employee: 'bg-gray-100 text-gray-700',
    manager: 'bg-primary-100 text-primary-700',
    admin: 'bg-cyan-100 text-cyan-700',
    property: 'bg-amber-100 text-amber-700',
  };

  const roleIcons: Record<UserRole, React.ReactNode> = {
    employee: <User className="h-4 w-4" />,
    manager: <Shield className="h-4 w-4" />,
    admin: <SettingsIcon className="h-4 w-4" />,
    property: <Warehouse className="h-4 w-4" />,
  };

  const filteredEmployees = useMemo(() => {
    if (!searchKeyword) return employees;
    const keyword = searchKeyword.toLowerCase();
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(keyword) ||
        e.email.toLowerCase().includes(keyword) ||
        ROLE_LABELS[e.role].includes(keyword)
    );
  }, [searchKeyword]);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center gap-4"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
          <SettingsIcon className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">系统设置</h1>
          <p className="text-sm text-gray-500">管理系统基础配置和权限设置</p>
        </div>
      </motion.div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as TabKey)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'areas' && (
          <motion.div
            key="areas"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="card"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">办公区域管理</h2>
                <p className="text-sm text-gray-500">共 {areaList.length} 个区域</p>
              </div>
              <button
                onClick={() => handleOpenAreaModal()}
                className="btn-primary flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                新增区域
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header rounded-l-lg">区域名称</th>
                    <th className="table-header">楼层</th>
                    <th className="table-header">所属部门</th>
                    <th className="table-header">总工位数</th>
                    <th className="table-header">可用工位</th>
                    <th className="table-header">使用率</th>
                    <th className="table-header rounded-r-lg">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {areaList.map((area, index) => (
                    <motion.tr
                      key={area.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            <Building2 className="h-4 w-4" />
                          </div>
                          <span className="font-medium text-gray-900">{area.name}</span>
                        </div>
                      </td>
                      <td className="table-cell">{area.floor}F</td>
                      <td className="table-cell">
                        {area.departmentId ? (
                          <span className="badge badge-info">
                            {getDepartmentName(area.departmentId)}
                          </span>
                        ) : (
                          <span className="badge badge-gray">公共区域</span>
                        )}
                      </td>
                      <td className="table-cell font-mono">{area.totalStations}</td>
                      <td className="table-cell">
                        <span className="font-mono text-cyan-600">{area.availableStations}</span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-200">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{
                                width: `${((area.totalStations - area.availableStations) / area.totalStations) * 100}%`,
                              }}
                              transition={{ duration: 0.8, delay: index * 0.1 }}
                              className="h-full bg-gradient-to-r from-primary-500 to-primary-700"
                            />
                          </div>
                          <span className="text-xs text-gray-500">
                            {(((area.totalStations - area.availableStations) / area.totalStations) * 100).toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleOpenAreaModal(area)}
                            className="rounded-lg p-2 text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                            title="编辑"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteArea(area.id)}
                            className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'station-types' && (
          <motion.div
            key="station-types"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">工位类型级别配置</h2>
              <p className="text-sm text-gray-500 mb-6">
                调整不同类型工位的最低级别要求，级别范围 1-10
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {typeConfigs.map((config, index) => (
                  <motion.div
                    key={config.type}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-card hover:shadow-card-hover transition-all"
                  >
                    <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${config.color}`} />
                    <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${config.color} text-white mb-4`}>
                      {config.icon}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-1">
                      {STATION_TYPE_LABELS[config.type]}
                    </h3>
                    <p className="text-sm text-gray-500 mb-6">{config.description}</p>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">最低级别要求</span>
                        <span className="text-2xl font-bold text-primary-700 font-mono">
                          {config.minLevel}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={config.minLevel}
                        onChange={(e) => handleLevelChange(config.type, parseInt(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-700"
                      />
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>1 级</span>
                        <span>5 级</span>
                        <span>10 级</span>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <p className="text-xs text-gray-500">
                        符合条件员工：
                        <span className="font-semibold text-gray-700">
                          {' '}
                          {employees.filter((e) => e.level >= config.minLevel).length} 人
                        </span>
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">员工级别分布</h3>
              <div className="space-y-4">
                {[...Array(10)].map((_, i) => {
                  const level = 10 - i;
                  const count = employees.filter((e) => e.level === level).length;
                  const maxCount = Math.max(...Array.from({ length: 10 }, (_, j) => employees.filter((e) => e.level === j + 1).length));
                  return (
                    <motion.div
                      key={level}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-4"
                    >
                      <span className="w-16 text-sm font-medium text-gray-600">
                        {level} 级
                      </span>
                      <div className="flex-1 h-8 overflow-hidden rounded-lg bg-gray-100">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(count / maxCount) * 100}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05 }}
                          className="h-full bg-gradient-to-r from-primary-500 to-primary-700 flex items-center justify-end pr-3"
                        >
                          {count > 0 && (
                            <span className="text-xs font-medium text-white">{count} 人</span>
                          )}
                        </motion.div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'logs' && (
          <motion.div
            key="logs"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="card"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">操作日志</h2>
                <p className="text-sm text-gray-500">共 {filteredLogs.length} 条记录</p>
              </div>
              <button
                onClick={handleExportLogs}
                className="btn-success flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                导出 Excel
              </button>
            </div>

            <div className="mb-6 flex flex-wrap gap-4 p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">筛选条件：</span>
              </div>
              <div className="flex-1 min-w-[160px]">
                <select
                  value={logFilter.action}
                  onChange={(e) => setLogFilter((prev) => ({ ...prev, action: e.target.value }))}
                  className="input text-sm py-2"
                >
                  <option value="">全部操作</option>
                  {Object.entries(actionLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[160px]">
                <select
                  value={logFilter.targetType}
                  onChange={(e) => setLogFilter((prev) => ({ ...prev, targetType: e.target.value }))}
                  className="input text-sm py-2"
                >
                  <option value="">全部类型</option>
                  {Object.entries(targetTypeLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[140px]">
                <input
                  type="date"
                  value={logFilter.startDate}
                  onChange={(e) => setLogFilter((prev) => ({ ...prev, startDate: e.target.value }))}
                  className="input text-sm py-2"
                  placeholder="开始日期"
                />
              </div>
              <div className="flex-1 min-w-[140px]">
                <input
                  type="date"
                  value={logFilter.endDate}
                  onChange={(e) => setLogFilter((prev) => ({ ...prev, endDate: e.target.value }))}
                  className="input text-sm py-2"
                  placeholder="结束日期"
                />
              </div>
              <button
                onClick={() => setLogFilter({ action: '', targetType: '', startDate: '', endDate: '' })}
                className="btn-secondary text-sm py-2"
              >
                重置
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header rounded-l-lg">操作时间</th>
                    <th className="table-header">操作人</th>
                    <th className="table-header">操作类型</th>
                    <th className="table-header">目标类型</th>
                    <th className="table-header">目标ID</th>
                    <th className="table-header rounded-r-lg">操作详情</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedLogs.map((log, index) => (
                    <motion.tr
                      key={log.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3 text-gray-400" />
                          <span className="font-mono text-xs">{log.createdAt}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-100 text-primary-600 text-xs font-medium">
                            {getEmployeeName(log.operatorId).charAt(0)}
                          </div>
                          <span>{getEmployeeName(log.operatorId)}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="badge badge-info">
                          {actionLabels[log.action] || log.action}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className="badge badge-gray">
                          {targetTypeLabels[log.targetType]}
                        </span>
                      </td>
                      <td className="table-cell font-mono text-xs text-gray-500">
                        {log.targetId}
                      </td>
                      <td className="table-cell max-w-xs">
                        <div className="truncate text-xs text-gray-500">
                          {JSON.stringify(log.details)}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {paginatedLogs.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-16 text-gray-400"
              >
                <FileText className="mb-3 h-12 w-12 text-gray-300" />
                <p className="text-sm">暂无操作日志</p>
              </motion.div>
            )}

            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  显示 {(logPage - 1) * pageSize + 1} - {Math.min(logPage * pageSize, filteredLogs.length)} 条，
                  共 {filteredLogs.length} 条
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    disabled={logPage === 1}
                    className="btn-secondary p-2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setLogPage(page)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${
                        logPage === page
                          ? 'bg-primary-700 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setLogPage((p) => Math.min(totalPages, p + 1))}
                    disabled={logPage === totalPages}
                    className="btn-secondary p-2"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'roles' && (
          <motion.div
            key="roles"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="card">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">用户角色切换</h2>
                  <p className="text-sm text-gray-500">演示环境下快速切换不同角色账号，体验不同权限功能</p>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="搜索用户..."
                    className="input pl-10 w-64"
                  />
                </div>
              </div>

              <div className="mb-6 p-4 bg-primary-50 rounded-xl border border-primary-100">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-primary-700">当前登录用户</p>
                    <p className="font-semibold text-primary-900">
                      {currentUser?.name}
                      <span className={`ml-2 badge ${roleColors[currentUser?.role || 'employee']}`}>
                        {roleIcons[currentUser?.role || 'employee']}
                        <span className="ml-1">{ROLE_LABELS[currentUser?.role || 'employee']}</span>
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEmployees.map((employee, index) => (
                  <motion.div
                    key={employee.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    whileHover={{ y: -2, scale: 1.01 }}
                    onClick={() => handleSwitchUser(employee.id)}
                    className={`relative flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      currentUser?.id === employee.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-100 bg-white hover:border-primary-200 hover:bg-gray-50'
                    }`}
                  >
                    {currentUser?.id === employee.id && (
                      <div className="absolute top-3 right-3">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-white">
                          <Check className="h-3 w-3" />
                        </div>
                      </div>
                    )}
                    <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl text-white text-lg font-bold bg-gradient-to-br ${
                      employee.role === 'admin' ? 'from-cyan-500 to-cyan-700' :
                      employee.role === 'manager' ? 'from-primary-500 to-primary-700' :
                      employee.role === 'property' ? 'from-amber-500 to-amber-700' :
                      'from-gray-400 to-gray-600'
                    }`}>
                      {employee.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-gray-900 truncate">{employee.name}</h4>
                        <span className={`badge ${roleColors[employee.role]} flex-shrink-0`}>
                          {roleIcons[employee.role]}
                          <span className="ml-1">{ROLE_LABELS[employee.role]}</span>
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 truncate">{employee.email}</p>
                      <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Monitor className="h-3 w-3" />
                          {employee.level} 级
                        </span>
                        <span className="flex items-center gap-1">
                          <Building className="h-3 w-3" />
                          {getDepartmentName(employee.departmentId)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {filteredEmployees.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-16 text-gray-400"
                >
                  <Users className="mb-3 h-12 w-12 text-gray-300" />
                  <p className="text-sm">未找到匹配的用户</p>
                </motion.div>
              )}
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">角色权限说明</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    role: 'employee' as UserRole,
                    title: '普通员工',
                    permissions: ['申请工位', '查看我的工位', '扫码确认搬迁', '查看个人信息'],
                  },
                  {
                    role: 'manager' as UserRole,
                    title: '部门经理',
                    permissions: ['审批本部门工位申请', '查看部门工位统计', '发起批量搬迁', '管理部门员工'],
                  },
                  {
                    role: 'admin' as UserRole,
                    title: '行政管理员',
                    permissions: ['区域管理', '工位类型配置', '查看所有统计报表', '系统设置', '操作日志'],
                  },
                  {
                    role: 'property' as UserRole,
                    title: '物业人员',
                    permissions: ['确认场地就绪', '管理搬运工单', '标记任务完成', '查看搬迁任务'],
                  },
                ].map((item, index) => (
                  <motion.div
                    key={item.role}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="rounded-xl border border-gray-100 p-5 bg-gray-50"
                  >
                    <div className={`inline-flex items-center gap-2 ${roleColors[item.role]} px-3 py-1.5 rounded-lg mb-4`}>
                      {roleIcons[item.role]}
                      <span className="font-semibold">{item.title}</span>
                    </div>
                    <ul className="space-y-2">
                      {item.permissions.map((perm, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                          {perm}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAreaModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50"
              onClick={() => setShowAreaModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2"
            >
              <div className="rounded-2xl bg-white p-6 shadow-2xl">
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="text-xl font-bold text-gray-900">
                    {editingArea ? '编辑区域' : '新增区域'}
                  </h3>
                  <button
                    onClick={() => setShowAreaModal(false)}
                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="label">区域名称</label>
                    <input
                      type="text"
                      value={areaForm.name}
                      onChange={(e) => setAreaForm((prev) => ({ ...prev, name: e.target.value }))}
                      className="input"
                      placeholder="请输入区域名称"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">楼层</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={areaForm.floor}
                        onChange={(e) => setAreaForm((prev) => ({ ...prev, floor: parseInt(e.target.value) || 1 }))}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label">所属部门</label>
                      <select
                        value={areaForm.departmentId}
                        onChange={(e) => setAreaForm((prev) => ({ ...prev, departmentId: e.target.value }))}
                        className="input"
                      >
                        <option value="">公共区域</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">总工位数</label>
                      <input
                        type="number"
                        min="0"
                        value={areaForm.totalStations}
                        onChange={(e) => setAreaForm((prev) => ({ ...prev, totalStations: parseInt(e.target.value) || 0 }))}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label">可用工位</label>
                      <input
                        type="number"
                        min="0"
                        max={areaForm.totalStations}
                        value={areaForm.availableStations}
                        onChange={(e) => setAreaForm((prev) => ({ ...prev, availableStations: Math.min(parseInt(e.target.value) || 0, prev.totalStations) }))}
                        className="input"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => setShowAreaModal(false)}
                    className="btn-secondary flex-1"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveArea}
                    disabled={!areaForm.name.trim()}
                    className="btn-primary flex-1"
                  >
                    {editingArea ? '保存修改' : '创建区域'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
