import { jsPDF } from 'jspdf';
import type { DailyReport } from '@/types';

export const exportReportToPDF = async (
  reports: DailyReport[],
  chartElement: HTMLElement | null
) => {
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = 20;

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('工位资源统计报告', pageWidth / 2, yPos, { align: 'center' });
  yPos += 10;

  const today = new Date().toISOString().split('T')[0];
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`生成日期: ${today}`, pageWidth / 2, yPos, { align: 'center' });
  yPos += 15;

  const latestReport = reports[reports.length - 1];
  if (latestReport) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('一、核心指标概览', 15, yPos);
    yPos += 8;

    const metrics = [
      { label: '整体工位使用率', value: `${(latestReport.overallUtilization * 100).toFixed(1)}%` },
      { label: '平均空闲时长', value: `${latestReport.averageIdleHours.toFixed(1)} 小时/天` },
      { label: '搬迁完成率', value: `${(latestReport.moveCompletionRate * 100).toFixed(1)}%` },
    ];

    metrics.forEach((metric, index) => {
      const xPos = 20 + index * 90;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(metric.label, xPos, yPos);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(metric.value, xPos, yPos + 6);
    });
    yPos += 20;
  }

  if (chartElement) {
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(chartElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      
      yPos += 5;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('二、使用率趋势图', 15, yPos);
      yPos += 8;
      
      const imgWidth = pageWidth - 30;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      if (yPos + imgHeight > pageHeight - 20) {
        doc.addPage();
        yPos = 20;
      }
      
      doc.addImage(imgData, 'PNG', 15, yPos, imgWidth, Math.min(imgHeight, 100));
      yPos += Math.min(imgHeight, 100) + 10;
    } catch (error) {
      console.error('Chart capture failed:', error);
    }
  }

  if (yPos > pageHeight - 60) {
    doc.addPage();
    yPos = 20;
  }

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('三、各区域使用率明细', 15, yPos);
  yPos += 8;

  if (latestReport) {
    const tableHeaders = ['区域名称', '总工位数', '已占用', '使用率', '空闲时长(小时)'];
    const colWidths = [60, 30, 25, 30, 40];
    let xPos = 20;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    tableHeaders.forEach((header, index) => {
      doc.text(header, xPos, yPos);
      xPos += colWidths[index];
    });
    yPos += 6;

    doc.setFont('helvetica', 'normal');
    latestReport.areaStats.forEach((stat) => {
      if (yPos > pageHeight - 20) {
        doc.addPage();
        yPos = 20;
      }

      xPos = 20;
      doc.text(stat.areaName, xPos, yPos);
      xPos += colWidths[0];
      doc.text(stat.totalStations.toString(), xPos, yPos);
      xPos += colWidths[1];
      doc.text(stat.occupiedStations.toString(), xPos, yPos);
      xPos += colWidths[2];
      doc.text(`${(stat.utilization * 100).toFixed(1)}%`, xPos, yPos);
      xPos += colWidths[3];
      doc.text(stat.avgIdleHours.toFixed(1), xPos, yPos);
      yPos += 6;
    });
  }

  if (yPos > pageHeight - 40) {
    doc.addPage();
    yPos = 20;
  } else {
    yPos += 10;
  }

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('四、近7日趋势摘要', 15, yPos);
  yPos += 8;

  const recentReports = reports.slice(-7);
  const summaryHeaders = ['日期', '使用率', '空闲时长', '完成率'];
  const summaryColWidths = [35, 35, 40, 35];
  let summaryX = 20;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  summaryHeaders.forEach((header, index) => {
    doc.text(header, summaryX, yPos);
    summaryX += summaryColWidths[index];
  });
  yPos += 6;

  doc.setFont('helvetica', 'normal');
  recentReports.forEach((report) => {
    if (yPos > pageHeight - 20) {
      doc.addPage();
      yPos = 20;
    }

    summaryX = 20;
    doc.text(report.date, summaryX, yPos);
    summaryX += summaryColWidths[0];
    doc.text(`${(report.overallUtilization * 100).toFixed(1)}%`, summaryX, yPos);
    summaryX += summaryColWidths[1];
    doc.text(`${report.averageIdleHours.toFixed(1)}h`, summaryX, yPos);
    summaryX += summaryColWidths[2];
    doc.text(`${(report.moveCompletionRate * 100).toFixed(1)}%`, summaryX, yPos);
    yPos += 6;
  });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text(
    '本报告由智能工位管理系统自动生成',
    pageWidth / 2,
    pageHeight - 15,
    { align: 'center' }
  );

  const fileName = `工位统计报表_${today}.pdf`;
  doc.save(fileName);
};
