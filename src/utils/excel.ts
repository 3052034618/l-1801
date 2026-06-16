import * as XLSX from 'xlsx';
import type { MoveTask, StationApplication, DailyReport, OperationLog } from '@/types';
import { getEmployeeName, getStationCode, getDepartmentName, getAreaName } from './mock';

export const exportHistoryToExcel = (records: (MoveTask | StationApplication)[]) => {
  const data = records.map((record) => {
    if ('scheduledDate' in record) {
      return {
        '记录类型': '搬迁任务',
        '任务编号': record.id,
        '员工姓名': getEmployeeName(record.employeeId),
        '原工位': record.fromStationId ? getStationCode(record.fromStationId) : '无',
        '新工位': getStationCode(record.toStationId),
        '计划日期': record.scheduledDate,
        '状态': record.status === 'pending' ? '待执行' :
                record.status === 'in_progress' ? '进行中' :
                record.status === 'completed' ? '已完成' :
                record.status === 'cancelled' ? '已取消' : '已超时',
        '优先级': record.priority === 'high' ? '高' : record.priority === 'medium' ? '中' : '低',
        '创建时间': record.createdAt,
      };
    } else {
      return {
        '记录类型': '工位申请',
        '申请编号': record.id,
        '员工姓名': getEmployeeName(record.employeeId),
        '期望区域': getAreaName(record.expectedAreaId),
        '期望类型': record.expectedType === 'independent' ? '独立工位' :
                     record.expectedType === 'shared' ? '共享工位' : '开放工位',
        '期望日期': record.expectedMoveDate,
        '申请原因': record.reason,
        '状态': record.status === 'pending' ? '待审批' :
                record.status === 'approved' ? '已通过' : '已驳回',
        '分配工位': record.assignedStationId ? getStationCode(record.assignedStationId) : '未分配',
        '申请时间': record.createdAt,
      };
    }
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '历史记录');
  
  ws['!cols'] = [
    { wch: 12 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
    { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 10 },
    { wch: 15 }, { wch: 20 },
  ];

  const fileName = `历史记录_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const exportReportToExcel = (reports: DailyReport[]) => {
  const summaryData = reports.map((report) => ({
    '日期': report.date,
    '整体使用率': `${(report.overallUtilization * 100).toFixed(1)}%`,
    '平均空闲时长(小时)': report.averageIdleHours.toFixed(1),
    '搬迁完成率': `${(report.moveCompletionRate * 100).toFixed(1)}%`,
  }));

  const areaData: any[] = [];
  reports.forEach((report) => {
    report.areaStats.forEach((stat) => {
      areaData.push({
        '日期': report.date,
        '区域': stat.areaName,
        '总工位数': stat.totalStations,
        '已占用': stat.occupiedStations,
        '使用率': `${(stat.utilization * 100).toFixed(1)}%`,
        '平均空闲时长(小时)': stat.avgIdleHours.toFixed(1),
      });
    });
  });

  const wb = XLSX.utils.book_new();
  
  const ws1 = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, ws1, '总体趋势');
  ws1['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 12 }];
  
  const ws2 = XLSX.utils.json_to_sheet(areaData);
  XLSX.utils.book_append_sheet(wb, ws2, '区域明细');
  ws2['!cols'] = [
    { wch: 12 }, { wch: 20 }, { wch: 10 }, { wch: 10 },
    { wch: 10 }, { wch: 18 },
  ];

  const fileName = `工位统计报表_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const exportLogsToExcel = (logs: OperationLog[]) => {
  const data = logs.map((log) => ({
    '日志编号': log.id,
    '操作人': getEmployeeName(log.operatorId),
    '操作类型': log.action,
    '目标类型': log.targetType === 'application' ? '工位申请' :
                 log.targetType === 'task' ? '搬迁任务' :
                 log.targetType === 'station' ? '工位' :
                 log.targetType === 'employee' ? '员工' : '系统设置',
    '目标ID': log.targetId,
    '操作详情': JSON.stringify(log.details),
    '操作时间': log.createdAt,
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '操作日志');
  
  ws['!cols'] = [
    { wch: 15 }, { wch: 12 }, { wch: 15 }, { wch: 12 },
    { wch: 15 }, { wch: 30 }, { wch: 20 },
  ];

  const fileName = `操作日志_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const exportMoveTasksToExcel = (tasks: MoveTask[]) => {
  const data = tasks.map((task) => ({
    '任务编号': task.id,
    '员工姓名': getEmployeeName(task.employeeId),
    '原工位': task.fromStationId ? getStationCode(task.fromStationId) : '无',
    '新工位': getStationCode(task.toStationId),
    '计划日期': task.scheduledDate,
    '状态': task.status === 'pending' ? '待执行' :
            task.status === 'in_progress' ? '进行中' :
            task.status === 'completed' ? '已完成' :
            task.status === 'cancelled' ? '已取消' : '已超时',
    '优先级': task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低',
    '物业通知': task.propertyNotified ? '已通知' : '未通知',
    '确认时间': task.confirmedAt || '未确认',
    '搬运费用': task.workOrders.reduce((sum, wo) => sum + wo.cost, 0) + '元',
    '创建时间': task.createdAt,
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '搬迁任务');
  
  ws['!cols'] = [
    { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
    { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 },
    { wch: 12 }, { wch: 12 }, { wch: 20 },
  ];

  const fileName = `搬迁任务_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
};
