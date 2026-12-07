const DailyHealthLog = require('../models/DailyHealthLog');
const Patient = require('../models/Patient');
const HttpError = require('../utils/HttpError');

async function createHealthLog(req, res) {
  const { patientId, symptoms, medicines } = req.validatedHealthLog;
  const patientExists = await Patient.exists({ patientId });

  if (!patientExists) {
    throw new HttpError(404, 'Patient not found.');
  }

  const record = await DailyHealthLog.create({
    patientId,
    symptoms,
    medicines,
  });

  return res.status(201).json({ success: true, data: record });
}

module.exports = { createHealthLog };
