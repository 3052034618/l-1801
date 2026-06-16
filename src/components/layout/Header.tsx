import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  User,
  LogOut,
  ChevronDown,
  AlertTriangle,
  Clock,
  X,
  Check,
  MessageSquare,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useStationStore } from '@/store/useStationStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useApplicationStore } from '@/store/useApplicationStore';
import { ROLE_LABELS } from '@/types';
import { getDepartmentName, getEmployeeById, employees } from '@/utils/mock';

export default function Header() {
  const { currentUser, logout, switchUser } = useAuthStore();
  const { alerts, getUnresolvedAlerts, resolveAlert } = useStationStore();
  const { getPendingTasks } = useTaskStore();
  const { getPendingApplications } = useApplicationStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showRoleSwitch, setShowRoleSwitch] = useState(false);

  const unresolvedAlerts = getUnresolvedAlerts();
  const pendingTasks = getPendingTasks();
  const pendingApps = getPendingApplications(currentUser?.departmentId);

  const notificationCount = unresolvedAlerts.length + pendingTasks.length + pendingApps.length;

  useEffect(() => {
    useTaskStore.getState().checkOverdueTasks();
  }, []);

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'conflict':
        return <AlertTriangle size={16} className="text-danger" />;
      case 'overdue':
        return <Clock size={16} className="text-warning" />;
      default:
        return <MessageSquare size={16} className="text-primary-600" />;
    }
  };

  const getAlertLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'border-l-danger bg-red-50';
      case 'warning':
        return 'border-l-warning bg-amber-50';
      default:
        return 'border-l-primary-500 bg-primary-50';
    }
  };

  const handleResolveAlert = (alertId: string) => {
    resolveAlert(alertId);
  };

  const handleSwitchUser = (userId: string) => {
    switchUser(userId);
    setShowRoleSwitch(false);
  };

  if (!currentUser) return null;

  return (
    <header className="fixed top-0 right-0 left-0 h-16 bg-white/80 backdrop-blur-lg border-b border-gray-100 z-30 pl-[240px]">
      <div className="h-full px-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">
            欢迎回来，{currentUser.name}
          </h2>
          <p className="text-xs text-gray-500">
            {ROLE_LABELS[currentUser.role]} · {getDepartmentName(currentUser.departmentId)}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Bell size={20} className="text-gray-600" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-danger text-white text-xs font-medium rounded-full flex items-center justify-center animate-pulse">
                  {notificationCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50"
                >
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-800">通知中心</h3>
                    <span className="text-xs text-gray-500">{notificationCount} 条未读</span>
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {unresolvedAlerts.length > 0 && (
                      <div className="px-4 py-2">
                        <p className="text-xs font-medium text-gray-500 mb-2">异常告警</p>
                        {unresolvedAlerts.slice(0, 5).map((alert) => (
                          <div
                            key={alert.id}
                            className={`p-3 mb-2 rounded-lg border-l-4 ${getAlertLevelColor(alert.level)}`}
                          >
                            <div className="flex items-start gap-2">
                              {getAlertIcon(alert.type)}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-800">{alert.title}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{alert.message}</p>
                                <p className="text-xs text-gray-400 mt-1">{alert.createdAt}</p>
                              </div>
                              <button
                                onClick={() => handleResolveAlert(alert.id)}
                                className="p-1 hover:bg-white/50 rounded transition-colors"
                              >
                                <Check size={14} className="text-success" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {pendingApps.length > 0 && (
                      <div className="px-4 py-2 border-t border-gray-50">
                        <p className="text-xs font-medium text-gray-500 mb-2">待审批</p>
                        {pendingApps.slice(0, 3).map((app) => {
                          const emp = getEmployeeById(app.employeeId);
                          return (
                            <div key={app.id} className="p-3 mb-2 rounded-lg bg-primary-50 border-l-4 border-l-primary-500">
                              <p className="text-sm font-medium text-gray-800">
                                {emp?.name} 的工位申请
                              </p>
                              <p className="text-xs text-gray-500">{app.reason}</p>
                              <p className="text-xs text-gray-400 mt-1">{app.createdAt}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {pendingTasks.length > 0 && (
                      <div className="px-4 py-2 border-t border-gray-50">
                        <p className="text-xs font-medium text-gray-500 mb-2">待处理任务</p>
                        {pendingTasks.slice(0, 3).map((task) => {
                          const emp = getEmployeeById(task.employeeId);
                          return (
                            <div key={task.id} className="p-3 mb-2 rounded-lg bg-amber-50 border-l-4 border-l-warning">
                              <p className="text-sm font-medium text-gray-800">
                                搬迁任务 - {emp?.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                计划日期: {task.scheduledDate}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">{task.createdAt}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {notificationCount === 0 && (
                      <div className="p-8 text-center">
                        <Check size={40} className="text-success mx-auto mb-2 opacity-50" />
                        <p className="text-gray-500">暂无未读通知</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center text-white font-medium">
                {currentUser.name.charAt(0)}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-gray-800">{currentUser.name}</p>
                <p className="text-xs text-gray-500">{ROLE_LABELS[currentUser.role]}</p>
              </div>
              <ChevronDown size={16} className="text-gray-400" />
            </button>

            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50"
                >
                  <div className="p-4 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center text-white font-medium text-lg">
                        {currentUser.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{currentUser.name}</p>
                        <p className="text-sm text-gray-500">{currentUser.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      onClick={() => {
                        setShowRoleSwitch(true);
                        setShowUserMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <User size={18} className="text-gray-400" />
                      <span className="text-sm text-gray-700">切换角色</span>
                    </button>
                    <button
                      onClick={logout}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left"
                    >
                      <LogOut size={18} className="text-danger" />
                      <span className="text-sm text-danger">退出登录</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showRoleSwitch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
            onClick={() => setShowRoleSwitch(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">切换角色</h3>
                <button
                  onClick={() => setShowRoleSwitch(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              <div className="space-y-2">
                {employees.slice(0, 8).map((user) => (
                  <button
                    key={user.id}
                    onClick={() => handleSwitchUser(user.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                      user.id === currentUser.id
                        ? 'bg-primary-50 border-2 border-primary-500'
                        : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                    }`}
                  >
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center text-white font-medium">
                      {user.name.charAt(0)}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-gray-800">{user.name}</p>
                      <p className="text-sm text-gray-500">{ROLE_LABELS[user.role]}</p>
                    </div>
                    {user.id === currentUser.id && (
                      <Check size={20} className="text-primary-600" />
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
