import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  Truck,
  Users,
  Building2,
  BarChart3,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: '首页仪表盘', roles: ['employee', 'manager', 'admin', 'property'] },
  { path: '/application', icon: FileText, label: '工位申请', roles: ['employee', 'admin'] },
  { path: '/approval', icon: CheckSquare, label: '审批管理', roles: ['manager', 'admin'] },
  { path: '/move-task', icon: Truck, label: '搬迁任务', roles: ['employee', 'manager', 'admin', 'property'] },
  { path: '/batch-move', icon: Users, label: '批量搬迁', roles: ['admin'] },
  { path: '/station-ledger', icon: Building2, label: '工位台账', roles: ['admin', 'property'] },
  { path: '/reports', icon: BarChart3, label: '数据报表', roles: ['manager', 'admin'] },
  { path: '/history', icon: History, label: '历史记录', roles: ['employee', 'manager', 'admin', 'property'] },
  { path: '/settings', icon: Settings, label: '系统设置', roles: ['admin'] },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { hasPermission } = useAuthStore();

  const visibleItems = menuItems.filter((item) => hasPermission(item.roles as any));

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      className="fixed left-0 top-0 h-screen bg-gradient-to-b from-primary-800 to-primary-900 text-white shadow-xl z-40 flex flex-col"
    >
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-primary-500 rounded-xl flex items-center justify-center font-bold text-lg">
              智
            </div>
            <div>
              <h1 className="font-bold text-lg">智能工位</h1>
              <p className="text-xs text-white/60">管理系统</p>
            </div>
          </motion.div>
        )}
        {collapsed && (
          <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-primary-500 rounded-xl flex items-center justify-center font-bold text-lg mx-auto">
            智
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
        >
          {collapsed ? (
            <ChevronRight size={20} />
          ) : (
            <ChevronLeft size={20} />
          )}
        </button>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-3">
          {visibleItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-cyan-400 rounded-r-full"
                    />
                  )}
                  <Icon
                    size={20}
                    className={`transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}
                  />
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm font-medium whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-white/10">
          <div className="bg-white/5 rounded-lg p-4">
            <p className="text-xs text-white/50 mb-2">每日自动统计</p>
            <p className="text-sm text-white/70">
              凌晨 00:00 自动生成统计报告
            </p>
          </div>
        </div>
      )}
    </motion.aside>
  );
}
