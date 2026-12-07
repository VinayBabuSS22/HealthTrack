const HttpError = require('../utils/HttpError');

const allowedTopLevelFields = new Set(['patientId', 'symptoms', 'medicines']);

function assertOnlyFields(value, allowedFields, location) {
  for (const field of Object.keys(value)) {
    if (!allowedFields.has(field)) {
      throw new HttpError(400, `Unexpected field "${field}" in ${location}.`);
    }
  }
}

function validateCreateHealthLog(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }

  assertOnlyFields(body, allowedTopLevelFields, 'request body');

  if (typeof body.patientId !== 'string' || !body.patientId.trim()) {
    throw new HttpError(400, 'patientId is required and must be a nonempty string.');
  }

  if (!Array.isArray(body.symptoms) || body.symptoms.length === 0) {
    throw new HttpError(400, 'At least one symptom is required.');
  }

  const symptoms = body.symptoms.map((symptom, index) => {
    if (!symptom || typeof symptom !== 'object' || Array.isArray(symptom)) {
      throw new HttpError(400, `Symptom ${index + 1} must be an object.`);
    }

    assertOnlyFields(symptom, new Set(['description', 'severity']), `symptom ${index + 1}`);

    if (typeof symptom.description !== 'string' || !symptom.description.trim()) {
      throw new HttpError(400, `Symptom ${index + 1} requires a nonempty description.`);
    }

    if (
      typeof symptom.severity !== 'number' ||
      !Number.isFinite(symptom.severity) ||
      symptom.severity < 1 ||
      symptom.severity > 10
    ) {
      throw new HttpError(400, `Symptom ${index + 1} severity must be a number from 1 to 10.`);
    }

    return {
      description: symptom.description.trim(),
      severity: symptom.severity,
    };
  });

  const medicinesInput = body.medicines === undefined ? [] : body.medicines;
  if (!Array.isArray(medicinesInput)) {
    throw new HttpError(400, 'medicines must be an array when provided.');
  }

  const medicines = medicinesInput.map((medicine, index) => {
    if (!medicine || typeof medicine !== 'object' || Array.isArray(medicine)) {
      throw new HttpError(400, `Medicine ${index + 1} must be an object.`);
    }

    assertOnlyFields(
      medicine,
      new Set(['name', 'dosage', 'notes']),
      `medicine ${index + 1}`
    );

    if (typeof medicine.name !== 'string' || !medicine.name.trim()) {
      throw new HttpError(400, `Medicine ${index + 1} requires a nonempty name.`);
    }

    const entry = { name: medicine.name.trim() };
    for (const optionalField of ['dosage', 'notes']) {
      if (medicine[optionalField] !== undefined) {
        if (typeof medicine[optionalField] !== 'string') {
          throw new HttpError(
            400,
            `Medicine ${index + 1} ${optionalField} must be a string when provided.`
          );
        }

        const value = medicine[optionalField].trim();
        if (value) {
          entry[optionalField] = value;
        }
      }
    }

    return entry;
  });

  return {
    patientId: body.patientId.trim(),
    symptoms,
    medicines,
  };
}

function validateCreateHealthLogRequest(req, res, next) {
  try {
    req.validatedHealthLog = validateCreateHealthLog(req.body);
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { validateCreateHealthLog, validateCreateHealthLogRequest };
