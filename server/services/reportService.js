const PDFDocument = require('pdfkit');
const { formatInTimeZone, fromZonedTime } = require('date-fns-tz');
const { TIME_ZONE } = require('../utils/calendarDateRange');

const DISCLAIMER =
  'This report summarizes information entered by the patient. It is not a medical diagnosis or prescription.';

function formatDateKey(dateKey, format) {
  const localDate = fromZonedTime(`${dateKey}T12:00:00`, TIME_ZONE);
  return formatInTimeZone(localDate, TIME_ZONE, format);
}

function groupRecordsByDate(records) {
  const sortedRecords = [...records].sort((first, second) => {
    const timeDifference =
      new Date(second.timestamp).getTime() - new Date(first.timestamp).getTime();

    return timeDifference || String(second._id).localeCompare(String(first._id));
  });
  const groups = new Map();

  for (const record of sortedRecords) {
    const dateKey = formatInTimeZone(
      new Date(record.timestamp),
      TIME_ZONE,
      'yyyy-MM-dd',
    );
    const group = groups.get(dateKey) || [];
    group.push(record);
    groups.set(dateKey, group);
  }

  return [...groups.entries()].map(([dateKey, dateRecords]) => ({
    dateKey,
    records: dateRecords,
  }));
}

function ensurePageSpace(document, height) {
  const bottomLimit = document.page.height - document.page.margins.bottom;
  if (document.y + height > bottomLimit) {
    document.addPage();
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
  document.y = 145;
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
      align: 'right',
      lineBreak: false,
    });
}

function drawSymptom(document, symptom, contentX, contentWidth) {
  ensurePageSpace(document, 22);
  document
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#334d54')
    .text(`- ${symptom.description} (Severity ${symptom.severity}/10)`, contentX, document.y, {
      width: contentWidth,
      lineGap: 2,
    });
}

function drawMedicine(document, medicine, contentX, contentWidth) {
  ensurePageSpace(document, 24);
  const details = [
    medicine.dosage ? `Dosage: ${medicine.dosage}` : '',
    medicine.notes ? `Notes: ${medicine.notes}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  document
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#334d54')
    .text(`- ${medicine.name}${details ? ` (${details})` : ''}`, contentX, document.y, {
      width: contentWidth,
      lineGap: 2,
    });
}

function createHealthReportDocument({ patient, records, range }) {
  const document = new PDFDocument({
    size: 'A4',
    margins: { top: 145, bottom: 76, left: 52, right: 52 },
    bufferPages: true,
    compress: false,
  });

  drawReportHeader(document, patient, range);
  const contentX = document.page.margins.left + 12;
  const contentWidth =
    document.page.width - document.page.margins.right - contentX;
  const dateGroups = groupRecordsByDate(records);

  if (dateGroups.length === 0) {
    document
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#73858a')
      .text('No symptom records were found for this reporting period.', {
        width: contentWidth,
      });
  }

  for (const group of dateGroups) {
    ensurePageSpace(document, 43);
    document
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor('#1f4d56')
      .text(formatDateKey(group.dateKey, 'EEEE, d MMMM yyyy'), {
        width: contentWidth,
      });
    document.moveDown(0.4);

    for (const record of group.records) {
      ensurePageSpace(document, 60);
      const time = formatInTimeZone(
        new Date(record.timestamp),
        TIME_ZONE,
        'h:mm a',
      );
      document
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#46777a')
        .text(`Submission at ${time} IST`, contentX, document.y, {
          width: contentWidth,
        });
      document.moveDown(0.3);

      document
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#526d73')
        .text('Symptoms', contentX, document.y, { width: contentWidth });
      document.moveDown(0.2);
      for (const symptom of record.symptoms) {
        drawSymptom(document, symptom, contentX + 8, contentWidth - 8);
      }

      document.moveDown(0.4);
      document
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#526d73')
        .text('Medicines Used', contentX, document.y, { width: contentWidth });
      document.moveDown(0.2);

      if (record.medicines.length === 0) {
        document
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#73858a')
          .text('No medicines reported.', contentX + 8, document.y, {
            width: contentWidth - 8,
          });
      } else {
        for (const medicine of record.medicines) {
          drawMedicine(document, medicine, contentX + 8, contentWidth - 8);
        }
      }

      document.moveDown(0.8);
    }

    document.moveDown(0.35);
  }

  const pages = document.bufferedPageRange();
  for (let pageIndex = pages.start; pageIndex < pages.start + pages.count; pageIndex += 1) {
    document.switchToPage(pageIndex);
    if (pageIndex > pages.start) {
      drawContinuationHeader(document, patient);
    }
    drawFooter(document, pageIndex - pages.start + 1, pages.count);
  }

  return document;
}

module.exports = { createHealthReportDocument };
