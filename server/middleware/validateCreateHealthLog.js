const HttpError = require('../utils/HttpError');

const allowedTopLevelFields = new Set(['symptoms']);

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

    if (symptom.description.length > 120) {
      throw new HttpError(
        400,
        `Symptom ${index + 1} description must be 120 characters or fewer.`,
      );
    }

    if (
      typeof symptom.severity !== 'number' ||
      !Number.isInteger(symptom.severity) ||
      symptom.severity < 1 ||
      symptom.severity > 10
    ) {
      throw new HttpError(
        400,
        `Symptom ${index + 1} severity must be an integer from 1 to 10.`,
      );
    }

    return {
      description: symptom.description.trim(),
      severity: symptom.severity,
    };
  });

  return {
    symptoms,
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
