const { isValidDateValue } = require("./goals");

function isWeekday(dateValue) {
  const date = new Date(`${dateValue}T00:00:00Z`);
  const day = date.getUTCDay();
  return day >= 1 && day <= 5;
}

function countWeekdays(startDate, endDate) {
  if (!isValidDateValue(startDate) || !isValidDateValue(endDate)) {
    throw new Error("Invalid pilot date range.");
  }

  if (startDate > endDate) {
    throw new Error("Pilot start date must not be after end date.");
  }

  let count = 0;
  const cursor = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);

  while (cursor <= end) {
    const day = cursor.getUTCDay();
    if (day >= 1 && day <= 5) count += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return count;
}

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
  const usedWorkDates = new Set();
  const planningQuality = {
    ratedTotal: 0,
    good: 0,
    partly: 0,
    poor: 0,
    notRated: 0
  };

  for (const goal of periodGoals) {
    usedDates.add(goal.date);
    if (isWeekday(goal.date)) usedWorkDates.add(goal.date);

    if (goal.status === "planned") counts.planned += 1;
    if (goal.status === "completed") counts.completed += 1;
    if (goal.status === "partially_completed") counts.partiallyCompleted += 1;
    if (goal.status === "not_completed") counts.notCompleted += 1;

    const isCompletedGoal = ["completed", "partially_completed", "not_completed"].includes(goal.status);
    if (isCompletedGoal) {
      if (goal.planningQuality === "good") {
        planningQuality.good += 1;
        planningQuality.ratedTotal += 1;
      } else if (goal.planningQuality === "partly") {
        planningQuality.partly += 1;
        planningQuality.ratedTotal += 1;
      } else if (goal.planningQuality === "poor") {
        planningQuality.poor += 1;
        planningQuality.ratedTotal += 1;
      } else {
        planningQuality.notRated += 1;
      }
    }
  }

  const completedTotal = counts.completed + counts.partiallyCompleted + counts.notCompleted;
  const achievementRate = completedTotal === 0
    ? 0
    : Math.round((counts.completed / completedTotal) * 100);
  const plannedWorkdays = countWeekdays(startDate, endDate);
  const usedWorkdays = usedWorkDates.size;
  const usageRate = plannedWorkdays === 0
    ? 0
    : Math.round((usedWorkdays / plannedWorkdays) * 100);

  return {
    startDate,
    endDate,
    ...counts,
    completedTotal,
    achievementRate,
    usedDays: usedDates.size,
    plannedWorkdays,
    usedWorkdays,
    usageRate,
    planningQuality
  };
}

module.exports = { calculatePilotSummary, countWeekdays, isWeekday };
