const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { formatInTimeZone, fromZonedTime } = require('date-fns-tz');
const connectDatabase = require('../config/db');
const DailyHealthLog = require('../models/DailyHealthLog');
const Patient = require('../models/Patient');

const PATIENT_ID = 'PAT001';
const PATIENT_NAME = 'Aarav Sharma';
const TIME_ZONE = 'Asia/Kolkata';
const RECORD_COUNT = 30;
const symptomNames = [
  'Headache',
  'Fatigue',
  'Cough',
  'Nausea',
  'Muscle ache',
  'Sore throat',
  'Dizziness',
  'Congestion',
  'Stomach discomfort',
  'Chills',
];

function shiftDateKey(dateKey, dayOffset) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date.toISOString().slice(0, 10);
}

function buildSeedRecords(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('now must be a valid Date.');
  }

  const today = formatInTimeZone(now, TIME_ZONE, 'yyyy-MM-dd');

  return Array.from({ length: RECORD_COUNT }, (_, index) => {
    const dateKey = shiftDateKey(today, index - (RECORD_COUNT - 1));
    const symptoms = [
      {
        description: symptomNames[index % symptomNames.length],
        severity: ((index * 3) % 10) + 1,
      },
    ];

    if (index % 5 === 2) {
      symptoms.push({
        description: symptomNames[(index + 4) % symptomNames.length],
        severity: ((index * 7 + 2) % 10) + 1,
      });
    }

    let medicines = [];
    if (index % 6 === 1) {
      medicines = [{ name: 'Sample medicine A', notes: 'Synthetic example entry.' }];
    } else if (index % 11 === 5) {
      medicines = [
        { name: 'Sample medicine A' },
        { name: 'Sample medicine B', dosage: 'Example dosage' },
      ];
    }

    return {
      patientId: PATIENT_ID,
      timestamp: fromZonedTime(`${dateKey}T12:15:00`, TIME_ZONE),
      symptoms,
      medicines,
      source: 'seed',
    };
  });
}

async function seedDatabase() {
  await connectDatabase();

  let session;
  try {
    session = await mongoose.startSession();
    const records = buildSeedRecords();

    await session.withTransaction(async () => {
      await Patient.findOneAndUpdate(
        { patientId: PATIENT_ID },
        { $set: { name: PATIENT_NAME } },
        {
          upsert: true,
          setDefaultsOnInsert: true,
          session,
        }
      );

      await DailyHealthLog.deleteMany(
        { patientId: PATIENT_ID, source: 'seed' },
        { session }
      );
      await DailyHealthLog.insertMany(records, { session });
    });

    console.log(`Seeded ${PATIENT_ID} with ${records.length} synthetic daily records.`);
  } finally {
    if (session) {
      await session.endSession();
    }
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedDatabase().catch((error) => {
    console.error('Unable to seed HealthTrack database:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { buildSeedRecords, seedDatabase };
