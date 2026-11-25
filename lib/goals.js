const { isValidDateValue } = require("./date-validation");

function filterGoalsByDate(goals, date) {
  if (!date) return goals;
  if (!isValidDateValue(date)) {
    throw new Error("Invalid date.");
  }
  return goals.filter((goal) => goal.date === date);
}

module.exports = { filterGoalsByDate, isValidDateValue };
