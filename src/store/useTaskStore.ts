import { create } from 'zustand';
import type { MoveTask, BatchMove, WorkOrder, TaskStatus, Priority } from '@/types';
import { moveTasks as mockTasks, batchMoves as mockBatchMoves, getCurrentUser, getEmployeeById, getDepartmentById } from '@/utils/mock';
import { detectConflicts, calculatePriority } from '@/utils/algorithm';
import { useStationStore } from './useStationStore';
import { useApplicationStore } from './useApplicationStore';
import { exportMoveTasksToExcel, exportHistoryToExcel } from '@/utils/excel';

interface TaskState {
  moveTasks: MoveTask[];
  batchMoves: BatchMove[];
  createTaskFromApplication: (applicationId: string, stationId: string) => MoveTask | null;
  getTasksByEmployee: (employeeId: string) => MoveTask[];
  getTasksByStatus: (status: TaskStatus) => MoveTask[];
  getPendingTasks: () => MoveTask[];
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  confirmTask: (taskId: string) => void;
  notifyProperty: (taskId: string) => void;
  createBatchMove: (data: {
    name: string;
    description: string;
    targetAreaId: string;
    scheduledStartDate: string;
    scheduledEndDate: string;
    employeeIds: string[];
  }) => BatchMove;
  runConflictDetection: (batchMoveId: string) => void;
  confirmBatchMove: (batchMoveId: string) => void;
  createTasksFromBatch: (batchMoveId: string) => void;
  getBatchMoveById: (id: string) => BatchMove | undefined;
  getTaskById: (id: string) => MoveTask | undefined;
  exportTasks: (tasks?: MoveTask[]) => void;
  exportHistory: () => void;
  checkOverdueTasks: () => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  moveTasks: mockTasks,
  batchMoves: mockBatchMoves,

  createTaskFromApplication: (applicationId, stationId) => {
    const app = useApplicationStore.getState().getApplicationById(applicationId);
    if (!app) return null;

    const employee = getEmployeeById(app.employeeId);
    const priority = employee
      ? calculatePriority(employee.id, employee.departmentId)
      : 'medium';

    const workOrder: WorkOrder = {
      id: `wo-${Date.now()}`,
      taskId: '',
      vendorName: '顺通搬运服务有限公司',
      items: ['办公桌椅', '电脑设备', '文件资料', '个人物品'],
      status: 'pending',
      cost: 200 + Math.floor(Math.random() * 300),
      createdAt: new Date().toISOString().split('T')[0],
    };

    const newTask: MoveTask = {
      id: `task-${Date.now()}`,
      applicationId,
      batchMoveId: null,
      employeeId: app.employeeId,
      fromStationId: employee?.currentStationId || null,
      toStationId: stationId,
      scheduledDate: app.expectedMoveDate,
      status: 'pending',
      priority,
      workOrders: [{ ...workOrder, taskId: `task-${Date.now()}` }],
      propertyNotified: false,
      confirmedAt: null,
      createdAt: new Date().toISOString().split('T')[0],
    };

    set((state) => ({ moveTasks: [newTask, ...state.moveTasks] }));

    useStationStore.getState().addOperationLog({
      operatorId: getCurrentUser().id,
      action: '创建搬迁任务',
      targetType: 'task',
      targetId: newTask.id,
      details: { applicationId, stationId, employeeId: app.employeeId },
    });

    return newTask;
  },

  getTasksByEmployee: (employeeId) => {
    return get().moveTasks.filter((t) => t.employeeId === employeeId);
  },

  getTasksByStatus: (status) => {
    return get().moveTasks.filter((t) => t.status === status);
  },

  getPendingTasks: () => {
    return get().moveTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  },

  updateTaskStatus: (taskId, status) => {
    set((state) => ({
      moveTasks: state.moveTasks.map((t) =>
        t.id === taskId ? { ...t, status } : t
      ),
    }));

    if (status === 'overdue') {
      const task = get().getTaskById(taskId);
      if (task) {
        useStationStore.getState().addAlert({
          type: 'overdue',
          level: 'warning',
          title: '搬迁任务超时',
          message: `任务 ${taskId} 已超过计划完成日期，请及时处理`,
          relatedId: taskId,
        });
      }
    }
  },

  confirmTask: (taskId) => {
    const task = get().getTaskById(taskId);
    if (!task) return;

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    set((state) => ({
      moveTasks: state.moveTasks.map((t) =>
        t.id === taskId
          ? { ...t, status: 'completed', confirmedAt: now, workOrders: t.workOrders.map(wo => ({ ...wo, status: 'completed' as const })) }
          : t
      ),
    }));

    if (task.fromStationId) {
      useStationStore.getState().updateStationStatus(task.fromStationId, 'available');
    }
    useStationStore.getState().updateStationStatus(task.toStationId, 'occupied', task.employeeId);

    useStationStore.getState().addOperationLog({
      operatorId: task.employeeId,
      action: '扫码确认工位',
      targetType: 'task',
      targetId: taskId,
      details: { stationId: task.toStationId, confirmTime: now },
    });
  },

  notifyProperty: (taskId) => {
    set((state) => ({
      moveTasks: state.moveTasks.map((t) =>
        t.id === taskId ? { ...t, propertyNotified: true } : t
      ),
    }));

    useStationStore.getState().addOperationLog({
      operatorId: getCurrentUser().id,
      action: '通知物业',
      targetType: 'task',
      targetId: taskId,
      details: { propertyName: '顺通物业', notifiedAt: new Date().toISOString() },
    });
  },

  createBatchMove: (data) => {
    const user = getCurrentUser();
    const conflicts = detectConflicts(data.employeeIds, data.targetAreaId);

    const newBatch: BatchMove = {
      id: `batch-${Date.now()}`,
      ...data,
      conflicts,
      status: 'draft',
      createdBy: user.id,
      createdAt: new Date().toISOString().split('T')[0],
    };

    set((state) => ({ batchMoves: [newBatch, ...state.batchMoves] }));

    useStationStore.getState().addOperationLog({
      operatorId: user.id,
      action: '创建批量搬迁计划',
      targetType: 'task',
      targetId: newBatch.id,
      details: { name: data.name, employeeCount: data.employeeIds.length, conflictCount: conflicts.length },
    });

    if (conflicts.length > 0) {
      const unresolved = conflicts.filter(c => !c.resolved).length;
      if (unresolved > 0) {
        useStationStore.getState().addAlert({
          type: 'conflict',
          level: 'error',
          title: '批量搬迁冲突检测',
          message: `${data.name} 中存在 ${unresolved} 项未解决的冲突`,
          relatedId: newBatch.id,
        });
      }
    }

    return newBatch;
  },

  runConflictDetection: (batchMoveId) => {
    const batch = get().getBatchMoveById(batchMoveId);
    if (!batch) return;

    const conflicts = detectConflicts(batch.employeeIds, batch.targetAreaId);
    set((state) => ({
      batchMoves: state.batchMoves.map((b) =>
        b.id === batchMoveId ? { ...b, conflicts } : b
      ),
    }));
  },

  confirmBatchMove: (batchMoveId) => {
    set((state) => ({
      batchMoves: state.batchMoves.map((b) =>
        b.id === batchMoveId ? { ...b, status: 'confirmed' } : b
      ),
    }));

    get().createTasksFromBatch(batchMoveId);
  },

  createTasksFromBatch: (batchMoveId) => {
    const batch = get().getBatchMoveById(batchMoveId);
    if (!batch) return;

    const resolvedEmployeeIds = batch.employeeIds.filter((empId) => {
      const empConflicts = batch.conflicts.filter(
        (c) => c.employeeId === empId && !c.resolved
      );
      return empConflicts.length === 0;
    });

    const stations = useStationStore.getState().getAvailableStations(batch.targetAreaId);
    const newTasks: MoveTask[] = [];

    resolvedEmployeeIds.forEach((empId, index) => {
      const employee = getEmployeeById(empId);
      if (!employee) return;

      const station = stations[index % stations.length];
      const priority = calculatePriority(empId, employee.departmentId);
      const taskId = `task-${Date.now()}-${index}`;

      const workOrder: WorkOrder = {
        id: `wo-${taskId}`,
        taskId,
        vendorName: '顺通搬运服务有限公司',
        items: ['办公桌椅', '电脑设备', '文件资料', '个人物品'],
        status: 'pending',
        cost: 200 + Math.floor(Math.random() * 300),
        createdAt: new Date().toISOString().split('T')[0],
      };

      newTasks.push({
        id: taskId,
        applicationId: null,
        batchMoveId,
        employeeId: empId,
        fromStationId: employee.currentStationId,
        toStationId: station?.id || '',
        scheduledDate: batch.scheduledStartDate,
        status: 'pending',
        priority,
        workOrders: [workOrder],
        propertyNotified: false,
        confirmedAt: null,
        createdAt: new Date().toISOString().split('T')[0],
      });
    });

    set((state) => ({
      moveTasks: [...newTasks, ...state.moveTasks],
      batchMoves: state.batchMoves.map((b) =>
        b.id === batchMoveId ? { ...b, status: 'in_progress' } : b
      ),
    }));

    useStationStore.getState().addOperationLog({
      operatorId: getCurrentUser().id,
      action: '批量创建搬迁任务',
      targetType: 'task',
      targetId: batchMoveId,
      details: { taskCount: newTasks.length },
    });
  },

  getBatchMoveById: (id) => get().batchMoves.find((b) => b.id === id),

  getTaskById: (id) => get().moveTasks.find((t) => t.id === id),

  exportTasks: (tasks) => {
    const data = tasks || get().moveTasks;
    exportMoveTasksToExcel(data);
  },

  exportHistory: () => {
    const applications = useApplicationStore.getState().applications;
    const tasks = get().moveTasks;
    const allRecords = [...applications, ...tasks];
    exportHistoryToExcel(allRecords);
  },

  checkOverdueTasks: () => {
    const today = new Date();
    const overdueTasks = get().moveTasks.filter((t) => {
      if (t.status === 'completed' || t.status === 'cancelled') return false;
      const scheduled = new Date(t.scheduledDate);
      return scheduled < today;
    });

    overdueTasks.forEach((task) => {
      get().updateTaskStatus(task.id, 'overdue');
    });
  },
}));
