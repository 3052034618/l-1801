import type {
  Employee,
  Station,
  StationType,
  RecommendedStation,
  ConflictItem,
  DailyReport,
  AreaStat,
} from '@/types';
import {
  getAreaById,
  getDepartmentById,
  getEmployeeById,
  stations,
  moveTasks,
} from './mock';

export const getAvailableStations = (areaId: string, type: StationType): Station[] => {
  return stations.filter(
    (s) => s.areaId === areaId && s.type === type && s.status === 'available'
  );
};

export const getEmployeeRequiredEquipment = (_employee: Employee): string[] => {
  return ['显示器', '键盘', '鼠标'];
};

export const getStationIdleDays = (station: Station): number => {
  if (station.status === 'occupied') return 0;
  if (station.history.length === 0) return 90;
  const lastUse = station.history[station.history.length - 1];
  if (!lastUse.endDate) return 0;
  const endDate = new Date(lastUse.endDate);
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - endDate.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const recommendStations = (
  employee: Employee,
  expectedType: StationType,
  expectedAreaId: string
): RecommendedStation[] => {
  const department = getDepartmentById(employee.departmentId);
  const availableAreas = department?.allocatedAreas || [];
  
  let candidateStations: Station[] = [];
  
  const primaryStations = getAvailableStations(expectedAreaId, expectedType);
  candidateStations = [...primaryStations];
  
  if (candidateStations.length < 3) {
    for (const areaId of availableAreas) {
      if (areaId !== expectedAreaId) {
        const areaStations = getAvailableStations(areaId, expectedType);
        candidateStations = [...candidateStations, ...areaStations];
      }
    }
  }
  
  if (candidateStations.length < 3) {
    const otherStations = stations.filter(
      (s) =>
        s.type === expectedType &&
        s.status === 'available' &&
        !candidateStations.find((cs) => cs.id === s.id)
    );
    candidateStations = [...candidateStations, ...otherStations];
  }

  const scoredStations = candidateStations.map((station) => {
    let score = 0;
    const reasons: string[] = [];
    const area = getAreaById(station.areaId);

    if (area?.departmentId === employee.departmentId) {
      score += 40;
      reasons.push('位于本部门专属区域');
    }

    const hasHistory = station.history.some((h) => h.employeeId === employee.id);
    if (hasHistory) {
      score += 25;
      reasons.push('您曾使用过此工位');
    }

    const typeMatch = station.type === expectedType;
    if (typeMatch) {
      score += 20;
      reasons.push('符合期望的工位类型');
    }

    const requiredEquipment = getEmployeeRequiredEquipment(employee);
    const hasAllEquipment = requiredEquipment.every((eq) =>
      station.equipment.includes(eq)
    );
    if (hasAllEquipment) {
      score += 15;
      reasons.push('配备所需设备');
    }

    const idleDays = getStationIdleDays(station);
    if (idleDays > 30) {
      score += 5;
      reasons.push('长期空闲，优先分配');
    }

    if (station.areaId === expectedAreaId) {
      score += 10;
      reasons.push('位于期望的办公区域');
    }

    return { stationId: station.id, score: Math.min(score, 100), reasons };
  });

  return scoredStations
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
};

export const detectConflicts = (
  employeeIds: string[],
  targetAreaId: string
): ConflictItem[] => {
  const conflicts: ConflictItem[] = [];
  const area = getAreaById(targetAreaId);
  if (!area) return conflicts;

  for (const employeeId of employeeIds) {
    const employee = getEmployeeById(employeeId);
    if (!employee) continue;

    if (area.departmentId && area.departmentId !== employee.departmentId) {
      const department = getDepartmentById(employee.departmentId);
      if (department && !department.allocatedAreas.includes(targetAreaId)) {
        conflicts.push({
          type: 'permission',
          employeeId,
          stationId: '',
          description: `${employee.name} 所在部门无该区域使用权`,
          resolved: false,
        });
      }
    }

    if (employee.level < 5) {
      const pendingApplication = employeeIds.includes(employeeId);
      if (pendingApplication) {
        const expectedType = 'independent';
        if (expectedType === 'independent' && employee.level < 5) {
          conflicts.push({
            type: 'permission',
            employeeId,
            stationId: '',
            description: `${employee.name} 级别不足，无法申请独立工位`,
            resolved: false,
          });
        }
      }
    }
  }

  const assignedStations = new Map<string, string>();
  for (const employeeId of employeeIds) {
    const employee = getEmployeeById(employeeId);
    if (!employee) continue;

    const availableInArea = getAvailableStations(
      targetAreaId,
      employee.level >= 5 ? 'independent' : 'open'
    );
    
    if (availableInArea.length > 0) {
      const stationId = availableInArea[0].id;
      if (assignedStations.has(stationId)) {
        conflicts.push({
          type: 'overlap',
          employeeId,
          stationId,
          description: `工位 ${stationId} 已分配给 ${assignedStations.get(stationId)}`,
          resolved: false,
        });
      } else {
        const emp = getEmployeeById(employeeId);
        assignedStations.set(stationId, emp?.name || '未知');
      }
    } else {
      conflicts.push({
        type: 'overlap',
        employeeId,
        stationId: '',
        description: `${employee.name} 在目标区域无可用工位`,
        resolved: false,
      });
    }
  }

  return conflicts;
};

export const calculateStationIdleHours = (station: Station, date: string): number => {
  if (station.status === 'occupied') return 0;
  
  const dayStart = new Date(date + 'T00:00:00');
  const dayEnd = new Date(date + 'T23:59:59');
  
  if (station.history.length === 0) return 24;
  
  const lastUse = station.history[station.history.length - 1];
  if (lastUse.endDate) {
    const endDate = new Date(lastUse.endDate);
    if (endDate < dayStart) return 24;
    if (endDate >= dayStart && endDate <= dayEnd) {
      const diffMs = dayEnd.getTime() - endDate.getTime();
      return Math.round(diffMs / (1000 * 60 * 60));
    }
  }
  
  return 0;
};

export const calculateMoveCompletionRate = (date: string): number => {
  const dayStart = new Date(date + 'T00:00:00');
  const dayEnd = new Date(date + 'T23:59:59');
  
  const dayTasks = moveTasks.filter((t) => {
    const scheduled = new Date(t.scheduledDate);
    return scheduled >= dayStart && scheduled <= dayEnd;
  });
  
  if (dayTasks.length === 0) return 1;
  
  const completed = dayTasks.filter((t) => t.status === 'completed').length;
  return completed / dayTasks.length;
};

export const calculateDailyStats = (date: string): DailyReport => {
  const areas = [
    { id: 'area-001', name: 'A区-研发一区' },
    { id: 'area-002', name: 'A区-研发二区' },
    { id: 'area-003', name: 'B区-产品设计区' },
    { id: 'area-004', name: 'C区-市场营销区' },
    { id: 'area-005', name: 'D区-人力资源区' },
    { id: 'area-006', name: 'E区-财务管理区' },
  ];

  const areaStats: AreaStat[] = areas.map((areaInfo) => {
    const areaStations = stations.filter((s) => s.areaId === areaInfo.id);
    const occupiedStations = areaStations.filter((s) => s.status === 'occupied').length;
    const utilization = areaStations.length > 0 ? occupiedStations / areaStations.length : 0;

    let totalIdleHours = 0;
    for (const station of areaStations) {
      totalIdleHours += calculateStationIdleHours(station, date);
    }
    const avgIdleHours = areaStations.length > 0 ? totalIdleHours / areaStations.length : 0;

    return {
      areaId: areaInfo.id,
      areaName: areaInfo.name,
      totalStations: areaStations.length,
      occupiedStations,
      utilization,
      avgIdleHours,
    };
  });

  const overallUtilization =
    areaStats.reduce((sum, stat) => sum + stat.utilization, 0) / areaStats.length;
  const averageIdleHours =
    areaStats.reduce((sum, stat) => sum + stat.avgIdleHours, 0) / areaStats.length;
  const moveCompletionRate = calculateMoveCompletionRate(date);

  return {
    date,
    areaStats,
    overallUtilization,
    averageIdleHours,
    moveCompletionRate,
  };
};

export const calculatePriority = (
  employeeId: string,
  departmentId: string
): 'high' | 'medium' | 'low' => {
  const employee = getEmployeeById(employeeId);
  const department = getDepartmentById(departmentId);

  if (!employee || !department) return 'medium';

  let priorityScore = 0;

  if (department.priority === 'high') priorityScore += 2;
  else if (department.priority === 'medium') priorityScore += 1;

  if (employee.level >= 8) priorityScore += 3;
  else if (employee.level >= 6) priorityScore += 2;
  else if (employee.level >= 4) priorityScore += 1;

  if (employee.role === 'manager') priorityScore += 2;
  else if (employee.role === 'admin') priorityScore += 1;

  if (priorityScore >= 4) return 'high';
  if (priorityScore >= 2) return 'medium';
  return 'low';
};
