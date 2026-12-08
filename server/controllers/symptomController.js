const DailyHealthLog = require('../models/DailyHealthLog');

async function createHealthLog(req, res) {
  const { symptoms } = req.validatedHealthLog;
  const patientId = req.patient.patientId;

  const record = await DailyHealthLog.create({
    patientId,
    symptoms,
  });

  return res.status(201).json({ success: true, data: record });
}

module.exports = { createHealthLog };
