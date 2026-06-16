import type {
  Department,
  Employee,
  Area,
  Station,
  StationApplication,
  MoveTask,
  BatchMove,
  OperationLog,
  Alert,
  DailyReport,
  WorkOrder,
} from '@/types';

const generateId = () => Math.random().toString(36).substring(2, 11);

const today = new Date();
const formatDate = (d: Date) => d.toISOString().split('T')[0];
const addDays = (d: Date, days: number) => {
  const result = new Date(d);
  result.setDate(result.getDate() + days);
  return result;
};

export const departments: Department[] = [
  { id: 'dept-001', name: '技术研发部', managerId: 'emp-001', priority: 'high', allocatedAreas: ['area-001', 'area-002'] },
  { id: 'dept-002', name: '产品设计部', managerId: 'emp-005', priority: 'high', allocatedAreas: ['area-003'] },
  { id: 'dept-003', name: '市场营销部', managerId: 'emp-009', priority: 'medium', allocatedAreas: ['area-004'] },
  { id: 'dept-004', name: '人力资源部', managerId: 'emp-013', priority: 'medium', allocatedAreas: ['area-005'] },
  { id: 'dept-005', name: '财务管理部', managerId: 'emp-016', priority: 'low', allocatedAreas: ['area-006'] },
];

export const employees: Employee[] = [
  { id: 'emp-001', name: '张伟', departmentId: 'dept-001', level: 8, role: 'manager', currentStationId: 'sta-001', email: 'zhangwei@company.com', phone: '13800138001' },
  { id: 'emp-002', name: '李娜', departmentId: 'dept-001', level: 6, role: 'employee', currentStationId: 'sta-002', email: 'lina@company.com', phone: '13800138002' },
  { id: 'emp-003', name: '王强', departmentId: 'dept-001', level: 5, role: 'employee', currentStationId: 'sta-003', email: 'wangqiang@company.com', phone: '13800138003' },
  { id: 'emp-004', name: '刘芳', departmentId: 'dept-001', level: 4, role: 'employee', currentStationId: 'sta-004', email: 'liufang@company.com', phone: '13800138004' },
  { id: 'emp-005', name: '陈明', departmentId: 'dept-002', level: 8, role: 'manager', currentStationId: 'sta-021', email: 'chenming@company.com', phone: '13800138005' },
  { id: 'emp-006', name: '赵丽', departmentId: 'dept-002', level: 6, role: 'employee', currentStationId: 'sta-022', email: 'zhaoli@company.com', phone: '13800138006' },
  { id: 'emp-007', name: '孙磊', departmentId: 'dept-002', level: 5, role: 'employee', currentStationId: 'sta-023', email: 'sunlei@company.com', phone: '13800138007' },
  { id: 'emp-008', name: '周琳', departmentId: 'dept-002', level: 4, role: 'employee', currentStationId: 'sta-024', email: 'zhoulin@company.com', phone: '13800138008' },
  { id: 'emp-009', name: '吴涛', departmentId: 'dept-003', level: 8, role: 'manager', currentStationId: 'sta-041', email: 'wutao@company.com', phone: '13800138009' },
  { id: 'emp-010', name: '郑雪', departmentId: 'dept-003', level: 5, role: 'employee', currentStationId: 'sta-042', email: 'zhengxue@company.com', phone: '13800138010' },
  { id: 'emp-011', name: '钱峰', departmentId: 'dept-003', level: 4, role: 'employee', currentStationId: 'sta-043', email: 'qianfeng@company.com', phone: '13800138011' },
  { id: 'emp-012', name: '孙悦', departmentId: 'dept-003', level: 3, role: 'employee', currentStationId: null, email: 'sunyue@company.com', phone: '13800138012' },
  { id: 'emp-013', name: '马超', departmentId: 'dept-004', level: 8, role: 'manager', currentStationId: 'sta-061', email: 'machao@company.com', phone: '13800138013' },
  { id: 'emp-014', name: '何静', departmentId: 'dept-004', level: 5, role: 'employee', currentStationId: 'sta-062', email: 'hejing@company.com', phone: '13800138014' },
  { id: 'emp-015', name: '罗阳', departmentId: 'dept-004', level: 4, role: 'employee', currentStationId: 'sta-063', email: 'luoyang@company.com', phone: '13800138015' },
  { id: 'emp-016', name: '林燕', departmentId: 'dept-005', level: 8, role: 'manager', currentStationId: 'sta-071', email: 'linyan@company.com', phone: '13800138016' },
  { id: 'emp-017', name: '黄磊', departmentId: 'dept-005', level: 6, role: 'employee', currentStationId: 'sta-072', email: 'huanglei@company.com', phone: '13800138017' },
  { id: 'emp-018', name: '周杰', departmentId: 'dept-001', level: 3, role: 'employee', currentStationId: null, email: 'zhoujie@company.com', phone: '13800138018' },
  { id: 'emp-019', name: '吴敏', departmentId: 'dept-002', level: 3, role: 'employee', currentStationId: null, email: 'wumin@company.com', phone: '13800138019' },
  { id: 'emp-020', name: '郑浩', departmentId: 'dept-001', level: 9, role: 'admin', currentStationId: 'sta-005', email: 'zhenghao@company.com', phone: '13800138020' },
  { id: 'emp-021', name: '王芳', departmentId: 'dept-004', level: 4, role: 'property', currentStationId: 'sta-064', email: 'wangfang@company.com', phone: '13800138021' },
];

export const areas: Area[] = [
  { id: 'area-001', name: 'A区-研发一区', floor: 3, departmentId: 'dept-001', totalStations: 20, availableStations: 5 },
  { id: 'area-002', name: 'A区-研发二区', floor: 3, departmentId: 'dept-001', totalStations: 20, availableStations: 8 },
  { id: 'area-003', name: 'B区-产品设计区', floor: 4, departmentId: 'dept-002', totalStations: 15, availableStations: 3 },
  { id: 'area-004', name: 'C区-市场营销区', floor: 5, departmentId: 'dept-003', totalStations: 12, availableStations: 4 },
  { id: 'area-005', name: 'D区-人力资源区', floor: 6, departmentId: 'dept-004', totalStations: 10, availableStations: 2 },
  { id: 'area-006', name: 'E区-财务管理区', floor: 7, departmentId: 'dept-005', totalStations: 8, availableStations: 1 },
  { id: 'area-007', name: 'F区-公共会议区', floor: 2, departmentId: null, totalStations: 25, availableStations: 15 },
  { id: 'area-008', name: 'G区-开放办公区', floor: 1, departmentId: null, totalStations: 30, availableStations: 20 },
];

const equipmentOptions = ['显示器', '键盘', '鼠标', '人体工学椅', '升降桌', '主机', '笔记本支架', '绿植'];

const getRandomEquipment = () => {
  const count = Math.floor(Math.random() * 4) + 3;
  const shuffled = [...equipmentOptions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};

const createStation = (id: string, code: string, areaId: string, type: 'independent' | 'shared' | 'open', empId: string | null): Station => ({
  id,
  code,
  areaId,
  type,
  status: empId ? 'occupied' : 'available',
  currentEmployeeId: empId,
  equipment: getRandomEquipment(),
  history: empId ? [{ employeeId: empId, startDate: formatDate(addDays(today, -30)), endDate: null }] : [],
  createdAt: formatDate(addDays(today, -180)),
});

export const stations: Station[] = [
  ...Array.from({ length: 20 }, (_, i) => {
    const idx = i + 1;
    const empMap: { [key: number]: string | null } = { 1: 'emp-001', 2: 'emp-002', 3: 'emp-003', 4: 'emp-004', 5: 'emp-020' };
    const type = idx <= 5 ? 'independent' : idx <= 12 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `A3-${String(idx).padStart(3, '0')}`, 'area-001', type, empMap[idx] || null);
  }),
  ...Array.from({ length: 20 }, (_, i) => {
    const idx = i + 21;
    const empMap: { [key: number]: string | null } = { 21: 'emp-005', 22: 'emp-006', 23: 'emp-007', 24: 'emp-008' };
    const type = idx <= 25 ? 'independent' : idx <= 32 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `A3-${String(idx).padStart(3, '0')}`, 'area-002', type, empMap[idx] || null);
  }),
  ...Array.from({ length: 15 }, (_, i) => {
    const idx = i + 41;
    const empMap: { [key: number]: string | null } = { 41: 'emp-009', 42: 'emp-010', 43: 'emp-011' };
    const type = idx <= 45 ? 'independent' : idx <= 50 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `B4-${String(idx - 40).padStart(3, '0')}`, 'area-003', type, empMap[idx] || null);
  }),
  ...Array.from({ length: 12 }, (_, i) => {
    const idx = i + 56;
    const empMap: { [key: number]: string | null } = { 56: 'emp-013', 57: 'emp-014', 58: 'emp-015', 59: 'emp-021' };
    const type = idx <= 60 ? 'independent' : idx <= 64 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `C5-${String(idx - 55).padStart(3, '0')}`, 'area-004', type, empMap[idx] || null);
  }),
  ...Array.from({ length: 10 }, (_, i) => {
    const idx = i + 68;
    const empMap: { [key: number]: string | null } = { 68: 'emp-016', 69: 'emp-017' };
    const type = idx <= 72 ? 'independent' : idx <= 75 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `D6-${String(idx - 67).padStart(3, '0')}`, 'area-005', type, empMap[idx] || null);
  }),
  ...Array.from({ length: 8 }, (_, i) => {
    const idx = i + 78;
    const type = idx <= 80 ? 'independent' : idx <= 83 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `E7-${String(idx - 77).padStart(3, '0')}`, 'area-006', type, null);
  }),
  ...Array.from({ length: 25 }, (_, i) => {
    const idx = i + 86;
    const type = 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `F2-${String(idx - 85).padStart(3, '0')}`, 'area-007', type, null);
  }),
  ...Array.from({ length: 30 }, (_, i) => {
    const idx = i + 111;
    const type = i < 10 ? 'shared' : 'open';
    return createStation(`sta-${String(idx).padStart(3, '0')}`, `G1-${String(idx - 110).padStart(3, '0')}`, 'area-008', type, null);
  }),
];

export const applications: StationApplication[] = [
  {
    id: 'app-001',
    employeeId: 'emp-012',
    expectedAreaId: 'area-004',
    expectedType: 'open',
    expectedMoveDate: formatDate(addDays(today, 3)),
    reason: '新入职员工需要分配工位',
    status: 'pending',
    recommendedStations: [
      { stationId: 'sta-062', score: 85, reasons: ['位于本部门专属区域', '符合期望的工位类型', '配备所需设备'] },
      { stationId: 'sta-063', score: 78, reasons: ['位于本部门专属区域', '长期空闲，优先分配'] },
      { stationId: 'sta-044', score: 70, reasons: ['符合期望的工位类型', '配备所需设备'] },
    ],
    assignedStationId: null,
    approverId: null,
    approvalComment: null,
    createdAt: formatDate(addDays(today, -1)),
    approvedAt: null,
  },
  {
    id: 'app-002',
    employeeId: 'emp-018',
    expectedAreaId: 'area-001',
    expectedType: 'shared',
    expectedMoveDate: formatDate(addDays(today, 5)),
    reason: '团队调整，需要更换工位',
    status: 'approved',
    recommendedStations: [
      { stationId: 'sta-010', score: 90, reasons: ['位于本部门专属区域', '您曾使用过此工位', '符合期望的工位类型'] },
      { stationId: 'sta-011', score: 82, reasons: ['位于本部门专属区域', '符合期望的工位类型', '配备所需设备'] },
    ],
    assignedStationId: 'sta-010',
    approverId: 'emp-001',
    approvalComment: '同意，该员工为团队核心成员，优先安排',
    createdAt: formatDate(addDays(today, -5)),
    approvedAt: formatDate(addDays(today, -3)),
  },
  {
    id: 'app-003',
    employeeId: 'emp-019',
    expectedAreaId: 'area-003',
    expectedType: 'open',
    expectedMoveDate: formatDate(addDays(today, 2)),
    reason: '项目协作需要，希望靠近产品团队',
    status: 'rejected',
    recommendedStations: [
      { stationId: 'sta-048', score: 75, reasons: ['符合期望的工位类型', '配备所需设备'] },
    ],
    assignedStationId: null,
    approverId: 'emp-005',
    approvalComment: '目前产品区域工位紧张，请申请G区开放工位',
    createdAt: formatDate(addDays(today, -3)),
    approvedAt: formatDate(addDays(today, -2)),
  },
];

const createWorkOrder = (taskId: string): WorkOrder => ({
  id: `wo-${generateId()}`,
  taskId,
  vendorName: '顺通搬运服务有限公司',
  items: ['办公桌椅', '电脑设备', '文件资料', '个人物品'],
  status: 'pending',
  cost: 200 + Math.floor(Math.random() * 300),
  createdAt: formatDate(addDays(today, -2)),
});

export const moveTasks: MoveTask[] = [
  {
    id: 'task-001',
    applicationId: 'app-002',
    batchMoveId: null,
    employeeId: 'emp-018',
    fromStationId: null,
    toStationId: 'sta-010',
    scheduledDate: formatDate(addDays(today, 5)),
    status: 'pending',
    priority: 'medium',
    workOrders: [createWorkOrder('task-001')],
    propertyNotified: true,
    confirmedAt: null,
    createdAt: formatDate(addDays(today, -3)),
  },
  {
    id: 'task-002',
    applicationId: null,
    batchMoveId: 'batch-001',
    employeeId: 'emp-002',
    fromStationId: 'sta-002',
    toStationId: 'sta-025',
    scheduledDate: formatDate(addDays(today, 7)),
    status: 'pending',
    priority: 'high',
    workOrders: [createWorkOrder('task-002')],
    propertyNotified: true,
    confirmedAt: null,
    createdAt: formatDate(addDays(today, -1)),
  },
  {
    id: 'task-003',
    applicationId: null,
    batchMoveId: 'batch-001',
    employeeId: 'emp-003',
    fromStationId: 'sta-003',
    toStationId: 'sta-026',
    scheduledDate: formatDate(addDays(today, 7)),
    status: 'pending',
    priority: 'high',
    workOrders: [createWorkOrder('task-003')],
    propertyNotified: true,
    confirmedAt: null,
    createdAt: formatDate(addDays(today, -1)),
  },
  {
    id: 'task-004',
    applicationId: null,
    batchMoveId: null,
    employeeId: 'emp-006',
    fromStationId: 'sta-022',
    toStationId: 'sta-025',
    scheduledDate: formatDate(addDays(today, -5)),
    status: 'completed',
    priority: 'medium',
    workOrders: [{ ...createWorkOrder('task-004'), status: 'completed' }],
    propertyNotified: true,
    confirmedAt: formatDate(addDays(today, -5)),
    createdAt: formatDate(addDays(today, -10)),
  },
  {
    id: 'task-005',
    applicationId: null,
    batchMoveId: null,
    employeeId: 'emp-010',
    fromStationId: 'sta-042',
    toStationId: 'sta-045',
    scheduledDate: formatDate(addDays(today, -10)),
    status: 'overdue',
    priority: 'low',
    workOrders: [{ ...createWorkOrder('task-005'), status: 'in_progress' }],
    propertyNotified: false,
    confirmedAt: null,
    createdAt: formatDate(addDays(today, -15)),
  },
];

export const batchMoves: BatchMove[] = [
  {
    id: 'batch-001',
    name: '研发部扩租搬迁计划',
    description: '研发部从A区-研发一区搬迁至A区-研发二区，共计20人',
    targetAreaId: 'area-002',
    scheduledStartDate: formatDate(addDays(today, 7)),
    scheduledEndDate: formatDate(addDays(today, 10)),
    employeeIds: ['emp-002', 'emp-003', 'emp-004', 'emp-006', 'emp-007'],
    conflicts: [
      { type: 'permission', employeeId: 'emp-006', stationId: 'sta-025', description: '赵丽 所在部门无研发二区使用权', resolved: false },
      { type: 'overlap', employeeId: 'emp-002', stationId: 'sta-026', description: '工位 sta-026 已分配给 王强', resolved: true },
    ],
    status: 'confirmed',
    createdBy: 'emp-020',
    createdAt: formatDate(addDays(today, -5)),
  },
  {
    id: 'batch-002',
    name: '市场部新员工入驻',
    description: '市场部新招聘5名员工，统一安排工位',
    targetAreaId: 'area-004',
    scheduledStartDate: formatDate(addDays(today, 14)),
    scheduledEndDate: formatDate(addDays(today, 14)),
    employeeIds: [],
    conflicts: [],
    status: 'draft',
    createdBy: 'emp-020',
    createdAt: formatDate(addDays(today, -1)),
  },
];

export const operationLogs: OperationLog[] = [
  { id: 'log-001', operatorId: 'emp-012', action: '提交工位申请', targetType: 'application', targetId: 'app-001', details: { expectedArea: 'C区-市场营销区', expectedType: '开放工位' }, createdAt: formatDate(addDays(today, -1)) + ' 09:30:00' },
  { id: 'log-002', operatorId: 'emp-001', action: '审批通过', targetType: 'application', targetId: 'app-002', details: { comment: '同意，该员工为团队核心成员，优先安排' }, createdAt: formatDate(addDays(today, -3)) + ' 14:20:00' },
  { id: 'log-003', operatorId: 'emp-020', action: '创建批量搬迁计划', targetType: 'task', targetId: 'batch-001', details: { name: '研发部扩租搬迁计划', employeeCount: 5 }, createdAt: formatDate(addDays(today, -5)) + ' 10:00:00' },
  { id: 'log-004', operatorId: 'emp-005', action: '审批驳回', targetType: 'application', targetId: 'app-003', details: { comment: '目前产品区域工位紧张，请申请G区开放工位' }, createdAt: formatDate(addDays(today, -2)) + ' 16:45:00' },
  { id: 'log-005', operatorId: 'emp-021', action: '确认场地就绪', targetType: 'task', targetId: 'task-002', details: { propertyName: '顺通物业' }, createdAt: formatDate(addDays(today, -1)) + ' 08:00:00' },
  { id: 'log-006', operatorId: 'emp-006', action: '扫码确认工位', targetType: 'task', targetId: 'task-004', details: { stationCode: 'B4-005', confirmTime: formatDate(addDays(today, -5)) + ' 15:30:00' }, createdAt: formatDate(addDays(today, -5)) + ' 15:30:00' },
];

export const alerts: Alert[] = [
  { id: 'alert-001', type: 'conflict', level: 'error', title: '工位分配冲突', message: '研发部扩租搬迁计划中存在1项未解决的权限冲突', relatedId: 'batch-001', pushedToWechat: true, resolved: false, createdAt: formatDate(addDays(today, -1)) + ' 10:00:00' },
  { id: 'alert-002', type: 'overdue', level: 'warning', title: '搬迁任务超时', message: '任务 task-005 已超过计划完成日期5天，请及时处理', relatedId: 'task-005', pushedToWechat: true, resolved: false, createdAt: formatDate(addDays(today, -5)) + ' 09:00:00' },
  { id: 'alert-003', type: 'abnormal', level: 'info', title: '工位使用率异常', message: 'G区-开放办公区工位使用率低于50%，建议优化分配', relatedId: 'area-008', pushedToWechat: false, resolved: false, createdAt: formatDate(today) + ' 00:05:00' },
];

const generateDailyReport = (dateOffset: number): DailyReport => {
  const date = formatDate(addDays(today, -dateOffset));
  const baseUtilization = 0.65 + Math.random() * 0.2 - dateOffset * 0.01;
  const areaStats = areas.slice(0, 6).map(area => {
    const occupied = Math.floor(area.totalStations * (baseUtilization + (Math.random() - 0.5) * 0.2));
    return {
      areaId: area.id,
      areaName: area.name,
      totalStations: area.totalStations,
      occupiedStations: occupied,
      utilization: occupied / area.totalStations,
      avgIdleHours: 2 + Math.random() * 4,
    };
  });
  return {
    date,
    areaStats,
    overallUtilization: areaStats.reduce((sum, s) => sum + s.utilization, 0) / areaStats.length,
    averageIdleHours: areaStats.reduce((sum, s) => sum + s.avgIdleHours, 0) / areaStats.length,
    moveCompletionRate: 0.75 + Math.random() * 0.2,
  };
};

export const dailyReports: DailyReport[] = Array.from({ length: 30 }, (_, i) => generateDailyReport(29 - i));

export const getEmployeeById = (id: string) => employees.find(e => e.id === id);
export const getDepartmentById = (id: string) => departments.find(d => d.id === id);
export const getAreaById = (id: string) => areas.find(a => a.id === id);
export const getStationById = (id: string) => stations.find(s => s.id === id);
export const getApplicationById = (id: string) => applications.find(a => a.id === id);
export const getTaskById = (id: string) => moveTasks.find(t => t.id === id);

export const getEmployeeName = (id: string) => getEmployeeById(id)?.name || '未知';
export const getDepartmentName = (id: string) => getDepartmentById(id)?.name || '未知';
export const getAreaName = (id: string) => getAreaById(id)?.name || '未知';
export const getStationCode = (id: string) => getStationById(id)?.code || '未知';

export const getCurrentUser = (): Employee => {
  const stored = localStorage.getItem('currentUserId');
  const userId = stored || 'emp-020';
  return getEmployeeById(userId) || employees[0];
};

export const setCurrentUser = (userId: string) => {
  localStorage.setItem('currentUserId', userId);
};
