const DailyHealthLog = require('../models/DailyHealthLog');
const Patient = require('../models/Patient');
const { getCalendarDateRange, TIME_ZONE } = require('../utils/calendarDateRange');
const parseDays = require('../utils/parseDays');

async function getPatientAnalytics(req, res) {
  const patientId = req.params.patientId.trim();
  if (!patientId) {
    throw new HttpError(400, 'patientId must not be empty.');
  }

  const days = parseDays(req.query.days);
  const patientExists = await Patient.exists({ patientId });
  if (!patientExists) {
    throw new HttpError(404, 'Patient not found.');
  }

  const range = getCalendarDateRange(days);
  const data = await DailyHealthLog.aggregate([
    {
      $match: {
        patientId,
        timestamp: {
          $gte: range.start,
          $lt: range.end,
          $lte: range.asOf,
        },
      },
    },
    { $unwind: '$symptoms' },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$timestamp',
            timezone: TIME_ZONE,
          },
        },
        totalSeverity: { $sum: '$symptoms.severity' },
        symptomCount: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        date: '$_id',
        averageSeverity: {
          $round: [{ $divide: ['$totalSeverity', '$symptomCount'] }, 2],
        },
        symptomCount: 1,
      },
    },
    { $sort: { date: 1 } },
  ]);

  return res.json({ success: true, data });
}

module.exports = { getPatientAnalytics };
