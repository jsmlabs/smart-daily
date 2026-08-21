function isValidDateValue(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

function filterGoalsByDate(goals, date) {
  if (!date) return goals;
  if (!isValidDateValue(date)) {
    throw new Error("Invalid date.");
  }
  return goals.filter((goal) => goal.date === date);
}

module.exports = { filterGoalsByDate, isValidDateValue };
