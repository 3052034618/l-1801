import { create } from 'zustand';
import type { Station, Area, DailyReport, OperationLog, Alert } from '@/types';
import { stations as mockStations, areas as mockAreas, dailyReports as mockReports, operationLogs as mockLogs, alerts as mockAlerts, getEmployeeById, getAreaById } from '@/utils/mock';
import { calculateDailyStats } from '@/utils/algorithm';
import { exportLogsToExcel } from '@/utils/excel';

interface StationState {
  stations: Station[];
  areas: Area[];
  dailyReports: DailyReport[];
  operationLogs: OperationLog[];
  alerts: Alert[];
  selectedAreaId: string | null;
  setSelectedAreaId: (id: string | null) => void;
  getStationsByArea: (areaId: string) => Station[];
  getAvailableStations: (areaId: string, type?: string) => Station[];
  updateStationStatus: (stationId: string, status: Station['status'], employeeId?: string) => void;
  getStationById: (id: string) => Station | undefined;
  addOperationLog: (log: Omit<OperationLog, 'id' | 'createdAt'>) => void;
  addAlert: (alert: Omit<Alert, 'id' | 'createdAt' | 'pushedToWechat' | 'resolved'>) => void;
  resolveAlert: (alertId: string) => void;
  getUnresolvedAlerts: () => Alert[];
  generateDailyReport: (date: string) => DailyReport;
  exportLogs: () => void;
}

export const useStationStore = create<StationState>((set, get) => ({
  stations: mockStations,
  areas: mockAreas,
  dailyReports: mockReports,
  operationLogs: mockLogs,
  alerts: mockAlerts,
  selectedAreaId: null,

  setSelectedAreaId: (id) => set({ selectedAreaId: id }),

  getStationsByArea: (areaId) => {
    return get().stations.filter((s) => s.areaId === areaId);
  },

  getAvailableStations: (areaId, type) => {
    return get().stations.filter(
      (s) => s.areaId === areaId && s.status === 'available' && (!type || s.type === type)
    );
  },

  updateStationStatus: (stationId, status, employeeId) => {
    set((state) => ({
      stations: state.stations.map((s) => {
        if (s.id === stationId) {
          const updated = { ...s, status, currentEmployeeId: employeeId || null };
          if (status === 'occupied' && employeeId) {
            const emp = getEmployeeById(employeeId);
            updated.history = [
              ...s.history.filter((h) => h.endDate !== null),
              { employeeId, startDate: new Date().toISOString().split('T')[0], endDate: null },
            ];
          } else if (status === 'available' && s.currentEmployeeId) {
            updated.history = s.history.map((h) =>
              h.employeeId === s.currentEmployeeId && h.endDate === null
                ? { ...h, endDate: new Date().toISOString().split('T')[0] }
                : h
            );
          }
          return updated;
        }
        return s;
      }),
    }));
  },

  getStationById: (id) => get().stations.find((s) => s.id === id),

  addOperationLog: (log) => {
    const newLog: OperationLog = {
      ...log,
      id: `log-${Date.now()}`,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    set((state) => ({ operationLogs: [newLog, ...state.operationLogs] }));
  },

  addAlert: (alert) => {
    const newAlert: Alert = {
      ...alert,
      id: `alert-${Date.now()}`,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      pushedToWechat: true,
      resolved: false,
    };
    set((state) => ({ alerts: [newAlert, ...state.alerts] }));
    console.log(`[企业群推送] ${alert.title}: ${alert.message}`);
  },

  resolveAlert: (alertId) => {
    set((state) => ({
      alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, resolved: true } : a)),
    }));
  },

  getUnresolvedAlerts: () => {
    return get().alerts.filter((a) => !a.resolved);
  },

  generateDailyReport: (date) => {
    const report = calculateDailyStats(date);
    set((state) => ({
      dailyReports: [...state.dailyReports.filter((r) => r.date !== date), report],
    }));
    return report;
  },

  exportLogs: () => {
    exportLogsToExcel(get().operationLogs);
  },
}));
