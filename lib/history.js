function compareIsoDateDesc(left, right) {
  return String(right.date || "").localeCompare(String(left.date || ""));
}

function compareCompletedAtDesc(left, right) {
  const leftTime = Date.parse(left.completedAt || left.updatedAt || left.createdAt || "") || 0;
  const rightTime = Date.parse(right.completedAt || right.updatedAt || right.createdAt || "") || 0;
  return rightTime - leftTime;
}

function calculateHistory(goals) {
  const completedGoals = goals
    .filter((goal) => goal.status && goal.status !== "planned")
    .map((goal) => ({ ...goal }))
    .sort((left, right) => {
      const dateDifference = compareIsoDateDesc(left, right);
      return dateDifference !== 0 ? dateDifference : compareCompletedAtDesc(left, right);
    });

  const groups = [];

  for (const goal of completedGoals) {
    let group = groups[groups.length - 1];

    if (!group || group.date !== goal.date) {
      group = { date: goal.date, goals: [] };
      groups.push(group);
    }

    group.goals.push(goal);
  }

  return {
    total: completedGoals.length,
    groups
  };
}

module.exports = { calculateHistory };
