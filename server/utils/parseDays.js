const HttpError = require('./HttpError');

function parseDays(value) {
  if (value === undefined) {
    return 30;
  }

  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw new HttpError(400, 'days must be an integer between 1 and 365.');
  }

  const days = Number(value);
  if (days > 365) {
    throw new HttpError(400, 'days must be an integer between 1 and 365.');
  }

  return days;
}

module.exports = parseDays;
