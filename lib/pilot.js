const { isValidDateValue } = require("./goals");

function calculatePilotSummary(goals, startDate, endDate) {
  if (!isValidDateValue(startDate) || !isValidDateValue(endDate)) {
    throw new Error("Invalid pilot date range.");
  }

  if (startDate > endDate) {
    throw new Error("Pilot start date must not be after end date.");
  }

  const periodGoals = goals.filter((goal) => {
    return typeof goal.date === "string" && goal.date >= startDate && goal.date <= endDate;
  });

  const counts = {
    total: periodGoals.length,
    planned: 0,
    completed: 0,
    partiallyCompleted: 0,
    notCompleted: 0
  };

  const usedDates = new Set();

  for (const goal of periodGoals) {
    usedDates.add(goal.date);

    if (goal.status === "planned") counts.planned += 1;
    if (goal.status === "completed") counts.completed += 1;
    if (goal.status === "partially_completed") counts.partiallyCompleted += 1;
    if (goal.status === "not_completed") counts.notCompleted += 1;
  }

  const completedTotal = counts.completed + counts.partiallyCompleted + counts.notCompleted;
  const achievementRate = completedTotal === 0
    ? 0
    : Math.round((counts.completed / completedTotal) * 100);

  return {
    startDate,
    endDate,
    ...counts,
    completedTotal,
    achievementRate,
    usedDays: usedDates.size
  };
}

module.exports = { calculatePilotSummary };
