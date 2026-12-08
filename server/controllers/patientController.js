const DailyHealthLog = require('../models/DailyHealthLog');
async function getCurrentPatient(req, res) {
  return res.json({ success: true, data: req.patient });
}

async function getPatientHistory(req, res) {
  const patientId = req.patient.patientId;

  const records = await DailyHealthLog.find({ patientId })
    .select('-medicines')
    .sort({ timestamp: 1, _id: 1 })
    .lean();

  return res.json({ success: true, data: records });
}

module.exports = { getCurrentPatient, getPatientHistory };
