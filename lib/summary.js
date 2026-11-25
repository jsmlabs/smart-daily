function calculateDailySummary(goals, date) {
  const dayGoals = goals.filter((goal) => goal.date === date);
  const counts = {
    total: dayGoals.length,
    planned: 0,
    completed: 0,
    partiallyCompleted: 0,
    notCompleted: 0
  };

  for (const goal of dayGoals) {
    if (goal.status === "planned") counts.planned += 1;
    if (goal.status === "completed") counts.completed += 1;
    if (goal.status === "partially_completed") counts.partiallyCompleted += 1;
    if (goal.status === "not_completed") counts.notCompleted += 1;
  }

  const completedTotal = counts.completed + counts.partiallyCompleted + counts.notCompleted;
  const completionScore = counts.completed + (counts.partiallyCompleted * 0.5);
  const completionRate = completedTotal === 0
    ? 0
    : Math.round((completionScore / completedTotal) * 100);

  return {
    date,
    ...counts,
    completedTotal,
    completionRate
  };
}

function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

function parseIsoWeek(weekValue) {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekValue);
  if (!match) return null;

  const year = Number(match[1]);
  const week = Number(match[2]);
  if (year < 1 || week < 1 || week > 53) return null;

  const january4 = new Date(`${match[1]}-01-04T00:00:00Z`);
  const january4Day = january4.getUTCDay() || 7;
  const monday = new Date(january4);
  monday.setUTCDate(january4.getUTCDate() - january4Day + 1 + ((week - 1) * 7));

  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  if (thursday.getUTCFullYear() !== year) return null;

  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  if (monday.getUTCFullYear() < 1 || sunday.getUTCFullYear() > 9999) return null;

  return {
    week: weekValue,
    startDate: formatUtcDate(monday),
    endDate: formatUtcDate(sunday)
  };
}

function calculateWeeklySummary(goals, weekValue) {
  const bounds = parseIsoWeek(weekValue);
  if (!bounds) {
    throw new Error("Invalid ISO week.");
  }

  const start = new Date(`${bounds.startDate}T00:00:00Z`);
  const days = [];

  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + offset);
    days.push(calculateDailySummary(goals, formatUtcDate(date)));
  }

  const totals = days.reduce((accumulator, day) => {
    accumulator.total += day.total;
    accumulator.planned += day.planned;
    accumulator.completed += day.completed;
    accumulator.partiallyCompleted += day.partiallyCompleted;
    accumulator.notCompleted += day.notCompleted;
    return accumulator;
  }, {
    total: 0,
    planned: 0,
    completed: 0,
    partiallyCompleted: 0,
    notCompleted: 0
  });

  const completedTotal = totals.completed + totals.partiallyCompleted + totals.notCompleted;
  const completionScore = totals.completed + (totals.partiallyCompleted * 0.5);
  const completionRate = completedTotal === 0
    ? 0
    : Math.round((completionScore / completedTotal) * 100);

  return {
    ...bounds,
    days,
    ...totals,
    completedTotal,
    completionRate
  };
}

module.exports = {
  calculateDailySummary,
  calculateWeeklySummary,
  parseIsoWeek
};
