const test = require('node:test');
const assert = require('node:assert/strict');
const { createHealthReportDocument } = require('../services/reportService');
const { getCalendarDateRange } = require('../utils/calendarDateRange');

function renderPdf(document) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    document.on('data', (chunk) => chunks.push(chunk));
    document.once('error', reject);
    document.once('end', () => resolve(Buffer.concat(chunks)));
    document.end();
  });
}

function extractPdfText(buffer) {
  const source = buffer.toString('latin1');
  const streams = source.match(/stream\r?\n[\s\S]*?\r?\nendstream/g) || [];
  const hexStrings = streams.flatMap((stream) =>
    [...stream.matchAll(/<([0-9a-f]+)>/gi)].map((match) =>
      Buffer.from(match[1], 'hex').toString('latin1'),
    ),
  );

  return hexStrings.join('').replace(/[^a-z0-9]/gi, '').toLowerCase();
}

function makePatient() {
  return { patientId: 'PAT001', name: 'Aarav Sharma' };
}

test('includes patient details, medicines, disclaimer, and newest-first dates', async () => {
  const range = getCalendarDateRange(30, new Date('2026-12-07T18:00:00.000Z'));
  const records = [
    {
      _id: 'older',
      timestamp: new Date('2026-12-01T06:00:00.000Z'),
      symptoms: [{ description: 'Cough', severity: 4 }],
      medicines: [],
    },
    {
      _id: 'newer',
      timestamp: new Date('2026-12-02T06:00:00.000Z'),
      symptoms: [{ description: 'Headache', severity: 8 }],
      medicines: [
        {
          name: 'Sample medicine',
          dosage: '500 mg',
          notes: 'After lunch',
        },
      ],
    },
  ];
  const buffer = await renderPdf(
    createHealthReportDocument({ patient: makePatient(), records, range }),
  );
  const pdfText = extractPdfText(buffer);
  const newestDate = pdfText.indexOf('wednesday2december2026');
  const olderDate = pdfText.indexOf('tuesday1december2026');

  assert(pdfText.includes('patienthealthhistoryreport'));
  assert(pdfText.includes('pat001'));
  assert(pdfText.includes('aaravsharma'));
  assert(pdfText.includes('samplemedicine'));
  assert(pdfText.includes('500mg'));
  assert(pdfText.includes('afterlunch'));
  assert(pdfText.includes('nomedicinesreported'));
  assert(pdfText.includes('notamedicaldiagnosisorprescription'));
  assert(newestDate >= 0);
  assert(olderDate > newestDate);
});

test('keeps same-day submissions separate and groups each medicine with its submission', async () => {
  const range = getCalendarDateRange(30, new Date('2026-12-07T18:00:00.000Z'));
  const records = [
    {
      _id: 'morning',
      timestamp: new Date('2026-12-02T03:00:00.000Z'),
      symptoms: [{ description: 'Earlier symptom', severity: 3 }],
      medicines: [{ name: 'Earlier medicine' }],
    },
    {
      _id: 'evening',
      timestamp: new Date('2026-12-02T12:00:00.000Z'),
      symptoms: [{ description: 'Later symptom', severity: 7 }],
      medicines: [{ name: 'Later medicine' }],
    },
  ];
  const buffer = await renderPdf(
    createHealthReportDocument({ patient: makePatient(), records, range }),
  );
  const pdfText = extractPdfText(buffer);
  const laterRecord = pdfText.indexOf('latersymptom');
  const laterMedicine = pdfText.indexOf('latermedicine');
  const earlierRecord = pdfText.indexOf('earliersymptom');
  const earlierMedicine = pdfText.indexOf('earliermedicine');

  assert.equal((pdfText.match(/wednesday2december2026/g) || []).length, 1);
  assert(laterRecord >= 0);
  assert(laterMedicine > laterRecord);
  assert(earlierRecord > laterMedicine);
  assert(earlierMedicine > earlierRecord);
});

test('renders a useful empty state when the reporting period has no records', async () => {
  const range = getCalendarDateRange(30, new Date('2026-12-07T18:00:00.000Z'));
  const buffer = await renderPdf(
    createHealthReportDocument({ patient: makePatient(), records: [], range }),
  );
  const pdfText = extractPdfText(buffer);

  assert(pdfText.includes('nosymptomrecordswerefoundforthisreportingperiod'));
  assert(pdfText.includes('pat001'));
  assert(pdfText.includes('aaravsharma'));
});

test('paginates long reports and adds page numbers', async () => {
  const range = getCalendarDateRange(30, new Date('2026-12-07T18:00:00.000Z'));
  const records = Array.from({ length: 40 }, (_, index) => ({
    _id: `entry-${index}`,
    timestamp: new Date(Date.UTC(2026, 11, 7, 18, 30) - index * 60000),
    symptoms: [
      {
        description: `Symptom ${index} ${'description '.repeat(15)}`,
        severity: (index % 10) + 1,
      },
    ],
    medicines: [],
  }));
  const buffer = await renderPdf(
    createHealthReportDocument({ patient: makePatient(), records, range }),
  );
  const pdfText = extractPdfText(buffer);
  const pageFooters = [...pdfText.matchAll(/page(\d+)of(\d+)/g)];
  const pageCount = pageFooters.length;

  assert(pageCount > 1);
  assert(pageFooters.every((match, index) => Number(match[1]) === index + 1));
  assert(pageFooters.every((match) => Number(match[2]) === pageCount));
  assert(pdfText.includes(`page1of${pageCount}`.toLowerCase()));
  assert(pdfText.includes(`page${pageCount}of${pageCount}`.toLowerCase()));
});
