const DAILY_GOAL_LIMIT = 3;

function countGoalsForDate(goals, date) {
  if (!Array.isArray(goals)) return 0;
  return goals.filter((goal) => goal && goal.date === date).length;
}

function getDailyGoalLimitState(goals, date) {
  const count = countGoalsForDate(goals, date);
  return {
    count,
    limit: DAILY_GOAL_LIMIT,
    remaining: Math.max(0, DAILY_GOAL_LIMIT - count),
    isLimitReached: count >= DAILY_GOAL_LIMIT
  };
}

module.exports = {
  DAILY_GOAL_LIMIT,
  countGoalsForDate,
  getDailyGoalLimitState
};
