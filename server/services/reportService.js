const PDFDocument = require('pdfkit');
const { formatInTimeZone, fromZonedTime } = require('date-fns-tz');
const { TIME_ZONE } = require('../utils/calendarDateRange');

const DISCLAIMER =
  'This report summarizes information entered by the patient. It is not a medical diagnosis or prescription.';
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const SEVERITY_COLORS = [
  '#A7F3D0',
  '#86EFAC',
  '#4ADE80',
  '#22C55E',
  '#84CC16',
  '#FACC15',
  '#FDBA74',
  '#FB923C',
  '#F97316',
  '#EA580C',
];

function formatDateKey(dateKey, format) {
  const localDate = fromZonedTime(`${dateKey}T12:00:00`, TIME_ZONE);
  return formatInTimeZone(localDate, TIME_ZONE, format);
}

function getDailySeverityAverages(records) {
  const totalsByDate = new Map();

  for (const record of records) {
    const timestamp = new Date(record.timestamp);
    if (Number.isNaN(timestamp.getTime())) continue;

    const date = formatInTimeZone(timestamp, TIME_ZONE, 'yyyy-MM-dd');
    const dailyTotal = totalsByDate.get(date) || { total: 0, count: 0 };

    for (const symptom of record.symptoms || []) {
      const severity = Number(symptom.severity);
      if (!Number.isFinite(severity) || severity < 1 || severity > 10) continue;

      dailyTotal.total += severity;
      dailyTotal.count += 1;
    }

    if (dailyTotal.count > 0) totalsByDate.set(date, dailyTotal);
  }

  return [...totalsByDate.entries()]
    .map(([date, { total, count }]) => ({
      date,
      averageSeverity: Math.round((total / count) * 100) / 100,
    }))
    .sort((first, second) => first.date.localeCompare(second.date));
}

function getReportRows(records) {
  const sortedRecords = [...records].sort((first, second) => {
    const firstTime = new Date(first.timestamp).getTime();
    const secondTime = new Date(second.timestamp).getTime();
    const timeDifference =
      (Number.isFinite(secondTime) ? secondTime : 0) -
      (Number.isFinite(firstTime) ? firstTime : 0);

    return timeDifference || String(second._id).localeCompare(String(first._id));
  });

  return sortedRecords.flatMap((record) => {
    const timestamp = new Date(record.timestamp);
    if (Number.isNaN(timestamp.getTime())) return [];

    return (record.symptoms || []).map((symptom) => ({
      timestamp,
      description: String(symptom.description || '').trim(),
      severity: symptom.severity,
    }));
  });
}

function ensurePageSpace(document, height, onPageBreak) {
  const bottomLimit = document.page.height - document.page.margins.bottom;
  if (document.y + height > bottomLimit) {
    document.addPage();
    onPageBreak();
  }
}

function drawReportHeader(document, patient, range) {
  const left = document.page.margins.left;
  const right = document.page.width - document.page.margins.right;
  const rightColumnX = right - 190;

  document
    .fillColor('#183c48')
    .font('Helvetica-Bold')
    .fontSize(20)
    .text('HealthTrack', left, 38, { lineBreak: false });
  document
    .fontSize(9)
    .fillColor('#4c777a')
    .text('PATIENT HEALTH HISTORY REPORT', left, 66, {
      characterSpacing: 0.8,
      lineBreak: false,
    });

  document
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor('#73858a')
    .text(`PATIENT ID: ${patient.patientId}`, rightColumnX, 40, {
      width: 190,
      align: 'right',
    });
  document
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#29444b')
    .text(patient.name, rightColumnX, 56, { width: 190, align: 'right' });

  const period = `${formatDateKey(range.startDate, 'd MMM yyyy')} - ${formatDateKey(range.endDate, 'd MMM yyyy')} (Asia/Kolkata)`;
  document
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#62787e')
    .text(`Reporting period: ${period}`, left, 104, { width: right - left });

  document
    .moveTo(left, 127)
    .lineTo(right, 127)
    .lineWidth(0.7)
    .strokeColor('#dce7e9')
    .stroke();
  document.y = document.page.margins.top;
}

function drawContinuationHeader(document, patient) {
  const left = document.page.margins.left;
  const right = document.page.width - document.page.margins.right;

  document
    .font('Helvetica-Bold')
    .fontSize(13)
    .fillColor('#183c48')
    .text('HealthTrack', left, 38, { lineBreak: false });
  document
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#62787e')
    .text('PATIENT HEALTH HISTORY REPORT', left, 58, { lineBreak: false });
  document
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor('#62787e')
    .text(`PATIENT: ${patient.name}  |  ID: ${patient.patientId}`, left, 78, {
      width: right - left,
      align: 'right',
    });
  document
    .moveTo(left, 100)
    .lineTo(right, 100)
    .lineWidth(0.7)
    .strokeColor('#dce7e9')
    .stroke();
  document.y = document.page.margins.top;
}

function drawFooter(document, pageNumber, pageCount) {
  const left = document.page.margins.left;
  const right = document.page.width - document.page.margins.right;
  const footerY = document.page.height - 54;

  document
    .moveTo(left, footerY - 9)
    .lineTo(right, footerY - 9)
    .lineWidth(0.6)
    .strokeColor('#e3ebec')
    .stroke();
  document
    .font('Helvetica')
    .fontSize(7)
    .fillColor('#7d8c90')
    .text(DISCLAIMER, left, footerY, {
      width: right - left - 74,
      height: 24,
      lineBreak: true,
    });
  document
    .fontSize(8)
    .fillColor('#718287')
    .text(`Page ${pageNumber} of ${pageCount}`, right - 70, footerY, {
      width: 70,
      height: 12,
      align: 'right',
      lineBreak: false,
    });
}

function drawSeverityChart(document, records, range) {
  const averages = getDailySeverityAverages(records);
  if (averages.length === 0) return false;

  const left = document.page.margins.left;
  const right = document.page.width - document.page.margins.right;
  const width = right - left;
  const top = document.y + 6;
  const cardHeight = 145;
  const plotLeft = left + 42;
  const plotRight = right - 13;
  const plotTop = top + 32;
  const plotBottom = top + 112;
  const plotHeight = plotBottom - plotTop;
  const startTime = Date.parse(`${range.startDate}T00:00:00.000Z`);
  const endTime = Date.parse(`${range.endDate}T00:00:00.000Z`);
  const dateSpan = endTime - startTime;

  document
    .roundedRect(left, top, width, cardHeight, 6)
    .fillAndStroke('#fbfcf8', '#e8eee8');
  document
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor('#1f2937')
    .text('Daily average severity', left + 12, top + 9, {
      lineBreak: false,
    });
  document
    .font('Helvetica')
    .fontSize(7)
    .fillColor('#66736b')
    .text('Only dates with symptom records are plotted.', left + 12, top + 21, {
      lineBreak: false,
    });

  for (let severity = 1; severity <= 10; severity += 1) {
    const y =
      plotBottom - ((severity - 1) / 9) * plotHeight;
    document
      .font('Helvetica')
      .fontSize(7)
      .fillColor('#66736b')
      .text(String(severity), left + 10, y - 3, {
        width: 22,
        align: 'right',
        lineBreak: false,
      });
    document
      .moveTo(plotLeft, y)
      .lineTo(plotRight, y)
      .lineWidth(severity === 1 || severity === 10 ? 0.65 : 0.35)
      .strokeColor('#dfe8df')
      .stroke();
  }

  const pointX = (date) => {
    const dateTime = Date.parse(`${date}T00:00:00.000Z`);
    const position =
      dateSpan > 0 ? (dateTime - startTime) / dateSpan : 0.5;
    return plotLeft + Math.max(0, Math.min(1, position)) * (plotRight - plotLeft);
  };
  const pointY = (severity) =>
    plotBottom - ((severity - 1) / 9) * plotHeight;

  averages.forEach((point, index) => {
    if (index === 0) {
      document.moveTo(pointX(point.date), pointY(point.averageSeverity));
    } else {
      document.lineTo(pointX(point.date), pointY(point.averageSeverity));
    }
  });
  document.lineWidth(1.8).strokeColor('#22c55e').stroke();

  for (const point of averages) {
    document
      .circle(pointX(point.date), pointY(point.averageSeverity), 2.5)
      .fillAndStroke('#22c55e', '#ffffff');
  }

  const middleTime = new Date((startTime + endTime) / 2)
    .toISOString()
    .slice(0, 10);
  const dateTicks = [...new Set([range.startDate, middleTime, range.endDate])];
  dateTicks.forEach((date, index) => {
    const labelWidth = 45;
    const align =
      index === 0 ? 'left' : index === dateTicks.length - 1 ? 'right' : 'center';
    const x =
      index === 0
        ? plotLeft
        : index === dateTicks.length - 1
          ? plotRight - labelWidth
          : pointX(date) - labelWidth / 2;
    document
      .font('Helvetica')
      .fontSize(7)
      .fillColor('#66736b')
      .text(formatDateKey(date, 'd MMM'), x, plotBottom + 8, {
        width: labelWidth,
        align,
        lineBreak: false,
      });
  });

  document.y = top + cardHeight + 12;
  return true;
}

function getTableColumns(document) {
  const left = document.page.margins.left;
  const right = document.page.width - document.page.margins.right;
  const width = right - left;
  const dateWidth = 112;
  const severityWidth = 64;

  return {
    left,
    right,
    width,
    dateWidth,
    symptomWidth: width - dateWidth - severityWidth,
    severityWidth,
  };
}

function drawTableSectionHeading(document, columns) {
  document
    .font('Helvetica-Bold')
    .fontSize(10)
    .fillColor('#1f2937')
    .text('Symptom records', columns.left, document.y, { lineBreak: false });
  document.y += 17;
}

function drawTableHeader(document, columns) {
  const top = document.y;
  const height = 23;
  const symptomX = columns.left + columns.dateWidth;
  const severityX = symptomX + columns.symptomWidth;

  document
    .rect(columns.left, top, columns.width, height)
    .fillAndStroke('#e8f8ee', '#e8eee8');
  document
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor('#15803d')
    .text('DATE & TIME', columns.left + 8, top + 7, {
      width: columns.dateWidth - 16,
      lineBreak: false,
    })
    .text('SYMPTOM', symptomX + 8, top + 7, {
      width: columns.symptomWidth - 16,
      lineBreak: false,
    })
    .text('SEVERITY', severityX + 3, top + 7, {
      width: columns.severityWidth - 6,
      align: 'center',
      lineBreak: false,
    });
  document.y = top + height;
}

function getReportRowHeight(document, row, columns) {
  document.font('Helvetica').fontSize(9);
  const textHeight = document.heightOfString(row.description, {
    width: columns.symptomWidth - 16,
    lineGap: 1,
  });
  return Math.max(24, Math.ceil(textHeight) + 8);
}

function drawReportRow(document, row, columns, rowIndex) {
  const top = document.y;
  const height = getReportRowHeight(document, row, columns);
  const symptomX = columns.left + columns.dateWidth;
  const severityX = symptomX + columns.symptomWidth;
  const dateText = formatInTimeZone(row.timestamp, TIME_ZONE, 'd MMM, h:mm a');
  const dateWidth = columns.dateWidth - 16;
  const dateHeight = document.heightOfString(dateText, {
    width: dateWidth,
    font: 'Helvetica',
    fontSize: 8,
  });
  const badgeWidth = 46;
  const badgeHeight = 16;
  const badgeX = severityX + (columns.severityWidth - badgeWidth) / 2;
  const badgeY = top + (height - badgeHeight) / 2;
  const severityColor =
    SEVERITY_COLORS[Number(row.severity) - 1] || '#22C55E';

  document
    .rect(columns.left, top, columns.width, height)
    .fill(rowIndex % 2 === 0 ? '#ffffff' : '#fbfcf8');
  document
    .moveTo(columns.left, top + height)
    .lineTo(columns.right, top + height)
    .lineWidth(0.45)
    .strokeColor('#e8eee8')
    .stroke();
  document
    .moveTo(symptomX, top)
    .lineTo(symptomX, top + height)
    .moveTo(severityX, top)
    .lineTo(severityX, top + height)
    .lineWidth(0.45)
    .strokeColor('#e8eee8')
    .stroke();
  document
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#66736b')
    .text(dateText, columns.left + 8, top + (height - dateHeight) / 2, {
      width: dateWidth,
      lineBreak: false,
    });
  document
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#1f2937')
    .text(row.description, symptomX + 8, top + 4, {
      width: columns.symptomWidth - 16,
      lineGap: 1,
    });
  document
    .roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 5)
    .fillAndStroke('#e8f8ee', '#e8eee8');
  document
    .circle(badgeX + 8, badgeY + badgeHeight / 2, 2.4)
    .fillAndStroke(severityColor, severityColor);
  document
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor('#1f2937')
    .text(`${row.severity}/10`, badgeX + 14, badgeY + 4, {
      width: badgeWidth - 16,
      lineBreak: false,
    });

  document.y = top + height;
  return height;
}

function createHealthReportDocument({ patient, records, range }) {
  const document = new PDFDocument({
    size: 'A4',
    margins: { top: 145, bottom: 76, left: 52, right: 52 },
    bufferPages: true,
    compress: false,
  });

  drawReportHeader(document, patient, range);
  const columns = getTableColumns(document);
  const rows = getReportRows(records);
  const hasChart = drawSeverityChart(document, records, range);

  if (rows.length === 0) {
    document
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#73858a')
      .text('No symptom records were found for this reporting period.', {
        width: columns.width,
      });
  } else {
    if (hasChart) drawTableSectionHeading(document, columns);
    drawTableHeader(document, columns);

    const drawContinuationPage = () => {
      drawContinuationHeader(document, patient);
      drawTableHeader(document, columns);
    };

    rows.forEach((row, index) => {
      const rowHeight = getReportRowHeight(document, row, columns);
      ensurePageSpace(document, rowHeight, drawContinuationPage);
      drawReportRow(document, row, columns, index);
    });
  }

  const pages = document.bufferedPageRange();
  for (
    let pageIndex = pages.start;
    pageIndex < pages.start + pages.count;
    pageIndex += 1
  ) {
    document.switchToPage(pageIndex);
    drawFooter(document, pageIndex - pages.start + 1, pages.count);
  }

  return document;
}

module.exports = {
  createHealthReportDocument,
  getDailySeverityAverages,
};
