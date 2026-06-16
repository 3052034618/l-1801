import { create } from 'zustand';
import type { StationApplication, StationType, RecommendedStation } from '@/types';
import { applications as mockApplications, getCurrentUser, getDepartmentById, getEmployeeById } from '@/utils/mock';
import { recommendStations } from '@/utils/algorithm';
import { useStationStore } from './useStationStore';
import { useTaskStore } from './useTaskStore';

interface ApplicationState {
  applications: StationApplication[];
  submitApplication: (data: {
    expectedAreaId: string;
    expectedType: StationType;
    expectedMoveDate: string;
    reason: string;
  }) => StationApplication;
  getRecommendations: (
    employeeId: string,
    expectedType: StationType,
    expectedAreaId: string
  ) => RecommendedStation[];
  getApplicationsByEmployee: (employeeId: string) => StationApplication[];
  getPendingApplications: (departmentId?: string) => StationApplication[];
  approveApplication: (applicationId: string, approverId: string, comment: string, assignedStationId: string) => void;
  rejectApplication: (applicationId: string, approverId: string, comment: string) => void;
  getApplicationById: (id: string) => StationApplication | undefined;
  batchApprove: (ids: string[], approverId: string) => void;
}

export const useApplicationStore = create<ApplicationState>((set, get) => ({
  applications: mockApplications,

  submitApplication: (data) => {
    const user = getCurrentUser();
    const recommendations = get().getRecommendations(user.id, data.expectedType, data.expectedAreaId);

    const newApp: StationApplication = {
      id: `app-${Date.now()}`,
      employeeId: user.id,
      ...data,
      status: 'pending',
      recommendedStations: recommendations,
      assignedStationId: null,
      approverId: null,
      approvalComment: null,
      createdAt: new Date().toISOString().split('T')[0],
      approvedAt: null,
    };

    set((state) => ({ applications: [newApp, ...state.applications] }));

    useStationStore.getState().addOperationLog({
      operatorId: user.id,
      action: '提交工位申请',
      targetType: 'application',
      targetId: newApp.id,
      details: {
        expectedArea: data.expectedAreaId,
        expectedType: data.expectedType,
        reason: data.reason,
      },
    });

    return newApp;
  },

  getRecommendations: (employeeId, expectedType, expectedAreaId) => {
    const employee = getEmployeeById(employeeId);
    if (!employee) return [];
    return recommendStations(employee, expectedType, expectedAreaId);
  },

  getApplicationsByEmployee: (employeeId) => {
    return get().applications.filter((a) => a.employeeId === employeeId);
  },

  getPendingApplications: (departmentId) => {
    const pending = get().applications.filter((a) => a.status === 'pending');
    if (!departmentId) return pending;
    return pending.filter((a) => {
      const emp = getEmployeeById(a.employeeId);
      return emp?.departmentId === departmentId;
    });
  },

  approveApplication: (applicationId, approverId, comment, assignedStationId) => {
    const app = get().getApplicationById(applicationId);
    if (!app || app.status !== 'pending') return;

    set((state) => ({
      applications: state.applications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              status: 'approved',
              approverId,
              approvalComment: comment,
              assignedStationId,
              approvedAt: new Date().toISOString().split('T')[0],
            }
          : a
      ),
    }));

    useTaskStore.getState().createTaskFromApplication(applicationId, assignedStationId);

    useStationStore.getState().addOperationLog({
      operatorId: approverId,
      action: '审批通过',
      targetType: 'application',
      targetId: applicationId,
      details: { comment, assignedStationId },
    });
  },

  rejectApplication: (applicationId, approverId, comment) => {
    set((state) => ({
      applications: state.applications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              status: 'rejected',
              approverId,
              approvalComment: comment,
              approvedAt: new Date().toISOString().split('T')[0],
            }
          : a
      ),
    }));

    useStationStore.getState().addOperationLog({
      operatorId: approverId,
      action: '审批驳回',
      targetType: 'application',
      targetId: applicationId,
      details: { comment },
    });
  },

  getApplicationById: (id) => get().applications.find((a) => a.id === id),

  batchApprove: (ids, approverId) => {
    ids.forEach((id) => {
      const app = get().getApplicationById(id);
      if (app && app.recommendedStations.length > 0) {
        const stationId = app.recommendedStations[0].stationId;
        get().approveApplication(id, approverId, '批量审批通过', stationId);
      }
    });
  },
}));
