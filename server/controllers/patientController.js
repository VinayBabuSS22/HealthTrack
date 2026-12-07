const DailyHealthLog = require('../models/DailyHealthLog');
const Patient = require('../models/Patient');
const HttpError = require('../utils/HttpError');

function currentPatientId() {
  return (process.env.CURRENT_PATIENT_ID || 'PAT001').trim();
}

async function getCurrentPatient(req, res) {
  const patient = await Patient.findOne({ patientId: currentPatientId() })
    .select('patientId name createdAt')
    .lean();

  if (!patient) {
    throw new HttpError(404, 'The configured patient profile was not found.');
  }

  return res.json({ success: true, data: patient });
}

async function getPatientHistory(req, res) {
  const patientId = req.params.patientId.trim();
  if (!patientId) {
    throw new HttpError(400, 'patientId must not be empty.');
  }

  const patientExists = await Patient.exists({ patientId });
  if (!patientExists) {
    throw new HttpError(404, 'Patient not found.');
  }

  const records = await DailyHealthLog.find({ patientId })
    .sort({ timestamp: 1, _id: 1 })
    .lean();

  return res.json({ success: true, data: records });
}

module.exports = { getCurrentPatient, getPatientHistory };
