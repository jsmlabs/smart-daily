function calculateDayClosureState(goals, closures, date) {
  const dayGoals = goals.filter((goal) => goal.date === date);
  const counts = {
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

  const closure = closures.find((item) => item.date === date) || null;

  return {
    date,
    total: dayGoals.length,
    ...counts,
    isClosed: Boolean(closure),
    closedAt: closure?.closedAt || null,
    canClose: dayGoals.length > 0 && counts.planned === 0 && !closure
  };
}

function createDayClosure(date, closedAt = new Date().toISOString()) {
  return { date, closedAt };
}

module.exports = { calculateDayClosureState, createDayClosure };
