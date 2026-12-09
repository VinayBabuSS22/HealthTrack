const Patient = require('../models/Patient');
const SequenceCounter = require('../models/SequenceCounter');

const COUNTER_ID = 'patient-id';
const PATIENT_ID_PATTERN = /^PAT(\d{5,})$/;

function getPatientSequence(patientId) {
  const match = PATIENT_ID_PATTERN.exec(patientId || '');
  return match ? Number(match[1]) : 0;
}

function formatPatientId(sequence) {
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError('Patient ID sequence must be a positive safe integer.');
  }

  return `PAT${String(sequence).padStart(5, '0')}`;
}

async function initializePatientIdCounter() {
  const counterExists = await SequenceCounter.exists({ _id: COUNTER_ID });
  if (counterExists) return;

  const patients = await Patient.find({ patientId: PATIENT_ID_PATTERN })
    .select('patientId')
    .lean();
  const highestSequence = patients.reduce(
    (highest, patient) => Math.max(highest, getPatientSequence(patient.patientId)),
    0,
  );

  try {
    await SequenceCounter.updateOne(
      { _id: COUNTER_ID },
      { $max: { sequence: highestSequence } },
      { upsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;

    await SequenceCounter.updateOne(
      { _id: COUNTER_ID },
      { $max: { sequence: highestSequence } },
    );
  }
}

async function allocatePatientId(session) {
  const counter = await SequenceCounter.findOneAndUpdate(
    { _id: COUNTER_ID },
    { $inc: { sequence: 1 } },
    { new: true, session },
  );

  if (!counter) {
    throw new Error('Patient ID counter has not been initialized.');
  }

  return formatPatientId(counter.sequence);
}

module.exports = {
  allocatePatientId,
  formatPatientId,
  getPatientSequence,
  initializePatientIdCounter,
};
