const DailyHealthLog = require('../models/DailyHealthLog');
const Patient = require('../models/Patient');
const HttpError = require('../utils/HttpError');
const parseDays = require('../utils/parseDays');
const { getCalendarDateRange } = require('../utils/calendarDateRange');
const { createHealthReportDocument } = require('../services/reportService');

function safeFilenamePart(value) {
  return value.replace(/[^A-Za-z0-9_-]/g, '_');
}

async function getPatientReport(req, res, next) {
  const patientId = req.params.patientId.trim();
  if (!patientId) {
    throw new HttpError(400, 'patientId must not be empty.');
  }

  const days = parseDays(req.query.days);
  const patient = await Patient.findOne({ patientId })
    .select('patientId name')
    .lean();

  if (!patient) {
    throw new HttpError(404, 'Patient not found.');
  }

  const range = getCalendarDateRange(days);
  const records = await DailyHealthLog.find({
    patientId,
    timestamp: {
      $gte: range.start,
      $lt: range.end,
      $lte: range.asOf,
    },
  })
    .sort({ timestamp: -1, _id: -1 })
    .lean();

  const document = createHealthReportDocument({ patient, records, range });
  const date = range.endDate;
  const filename = `healthtrack-report-${safeFilenamePart(patient.patientId)}-${date}.pdf`;

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  });

  document.on('error', next);
  document.pipe(res);
  document.end();
}

module.exports = { getPatientReport };
