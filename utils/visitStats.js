// utils/visitStats.js
const calculateVisitStats = (visits) => {
  let stats = {
    totalVisits: visits.length,
    totalVisited: 0,
    totalNotVisited: 0,
    totalExtra: 0
  };

  visits.forEach(visit => {
    if (visit.status === 'visited') stats.totalVisited++;
    if (visit.status === 'not_visited') stats.totalNotVisited++;
    if (visit.isExtra) stats.totalExtra++;
  });

  return stats;
};

module.exports = calculateVisitStats;