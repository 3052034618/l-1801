export type UserRole = 'employee' | 'manager' | 'admin' | 'property';

export type StationType = 'independent' | 'shared' | 'open';

export type StationStatus = 'occupied' | 'available' | 'maintenance';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'overdue';

export type Priority = 'high' | 'medium' | 'low';

export type BatchMoveStatus = 'draft' | 'confirmed' | 'in_progress' | 'completed';

export type ConflictType = 'permission' | 'overlap' | 'priority';

export type AlertType = 'conflict' | 'overdue' | 'abnormal';

export type AlertLevel = 'info' | 'warning' | 'error';

export type WorkOrderStatus = 'pending' | 'in_progress' | 'completed';

export type TargetType = 'application' | 'task' | 'station' | 'employee' | 'setting';

export interface Department {
  id: string;
  name: string;
  managerId: string;
  priority: Priority;
  allocatedAreas: string[];
}

export interface Employee {
  id: string;
  name: string;
  departmentId: string;
  level: number;
  role: UserRole;
  currentStationId: string | null;
  email: string;
  phone: string;
  avatar?: string;
}

export interface Area {
  id: string;
  name: string;
  floor: number;
  departmentId: string | null;
  totalStations: number;
  availableStations: number;
}

export interface StationHistory {
  employeeId: string;
  startDate: string;
  endDate: string | null;
}

export interface Station {
  id: string;
  code: string;
  areaId: string;
  type: StationType;
  status: StationStatus;
  currentEmployeeId: string | null;
  equipment: string[];
  history: StationHistory[];
  createdAt: string;
}

export interface RecommendedStation {
  stationId: string;
  score: number;
  reasons: string[];
}

export interface StationApplication {
  id: string;
  employeeId: string;
  expectedAreaId: string;
  expectedType: StationType;
  expectedMoveDate: string;
  reason: string;
  status: ApplicationStatus;
  recommendedStations: RecommendedStation[];
  assignedStationId: string | null;
  approverId: string | null;
  approvalComment: string | null;
  createdAt: string;
  approvedAt: string | null;
}

export interface WorkOrder {
  id: string;
  taskId: string;
  vendorName: string;
  items: string[];
  status: WorkOrderStatus;
  cost: number;
  createdAt: string;
}

export interface MoveTask {
  id: string;
  applicationId: string | null;
  batchMoveId: string | null;
  employeeId: string;
  fromStationId: string | null;
  toStationId: string;
  scheduledDate: string;
  status: TaskStatus;
  priority: Priority;
  workOrders: WorkOrder[];
  propertyNotified: boolean;
  confirmedAt: string | null;
  createdAt: string;
}

export interface ConflictItem {
  type: ConflictType;
  employeeId: string;
  stationId: string;
  description: string;
  resolved: boolean;
}

export interface BatchMove {
  id: string;
  name: string;
  description: string;
  targetAreaId: string;
  scheduledStartDate: string;
  scheduledEndDate: string;
  employeeIds: string[];
  conflicts: ConflictItem[];
  status: BatchMoveStatus;
  createdBy: string;
  createdAt: string;
}

export interface OperationLog {
  id: string;
  operatorId: string;
  action: string;
  targetType: TargetType;
  targetId: string;
  details: Record<string, any>;
  createdAt: string;
}

export interface Alert {
  id: string;
  type: AlertType;
  level: AlertLevel;
  title: string;
  message: string;
  relatedId: string;
  pushedToWechat: boolean;
  resolved: boolean;
  createdAt: string;
}

export interface AreaStat {
  areaId: string;
  areaName: string;
  totalStations: number;
  occupiedStations: number;
  utilization: number;
  avgIdleHours: number;
}

export interface DailyReport {
  date: string;
  areaStats: AreaStat[];
  overallUtilization: number;
  averageIdleHours: number;
  moveCompletionRate: number;
}

export interface TrendDataPoint {
  date: string;
  utilization: number;
  areaName?: string;
}

export type StationTypeLabel = {
  [key in StationType]: string;
};

export const STATION_TYPE_LABELS: StationTypeLabel = {
  independent: '独立工位',
  shared: '共享工位',
  open: '开放工位',
};

export const STATION_STATUS_LABELS: { [key in StationStatus]: string } = {
  occupied: '已占用',
  available: '空闲',
  maintenance: '维护中',
};

export const APPLICATION_STATUS_LABELS: { [key in ApplicationStatus]: string } = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
};

export const TASK_STATUS_LABELS: { [key in TaskStatus]: string } = {
  pending: '待执行',
  in_progress: '进行中',
  completed: '已完成',
  cancelled: '已取消',
  overdue: '已超时',
};

export const PRIORITY_LABELS: { [key in Priority]: string } = {
  high: '高',
  medium: '中',
  low: '低',
};

export const ROLE_LABELS: { [key in UserRole]: string } = {
  employee: '普通员工',
  manager: '部门经理',
  admin: '行政管理员',
  property: '物业人员',
};

export const BATCH_MOVE_STATUS_LABELS: { [key in BatchMoveStatus]: string } = {
  draft: '草稿',
  confirmed: '已确认',
  in_progress: '进行中',
  completed: '已完成',
};
