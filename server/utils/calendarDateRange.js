const { formatInTimeZone, fromZonedTime } = require('date-fns-tz');

const TIME_ZONE = 'Asia/Kolkata';

function shiftDateKey(dateKey, dayOffset) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date.toISOString().slice(0, 10);
}

function getCalendarDateRange(days = 30, now = new Date()) {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError('days must be a positive integer.');
  }
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('now must be a valid Date.');
  }

  const endDate = formatInTimeZone(now, TIME_ZONE, 'yyyy-MM-dd');
  const startDate = shiftDateKey(endDate, -(days - 1));
  const exclusiveEndDate = shiftDateKey(endDate, 1);

  return {
    startDate,
    endDate,
    start: fromZonedTime(`${startDate}T00:00:00`, TIME_ZONE),
    end: fromZonedTime(`${exclusiveEndDate}T00:00:00`, TIME_ZONE),
    asOf: new Date(now.getTime()),
  };
}

module.exports = { TIME_ZONE, getCalendarDateRange };
