const { capitalize } = require('./classificationService');

/**
 * Generates actionable deliverables strictly from confirmed requirements.
 * Never converts vague/unclear assumptions into confirmed deliverable tasks.
 *
 * @param {Array<Object>} confirmedFeatures - Internal confirmed feature objects
 * @param {Object} facts - Extracted factual context
 * @returns {Array<{ task: string, completed: boolean }>}
 */
const generateDeliverables = (confirmedFeatures, facts) => {
  const deliverables = [];
  const seenTasks = new Set();

  const addTask = (task) => {
    if (!task) return;
    const normalized = task.trim().toLowerCase();
    if (seenTasks.has(normalized)) return;
    seenTasks.add(normalized);
    deliverables.push({
      task: task.trim(),
      completed: false,
    });
  };

  // Add tasks derived strictly from explicitly confirmed functional requirements
  for (const item of confirmedFeatures) {
    if (item.deliverableTask) {
      addTask(item.deliverableTask);
    }
  }

  // Add explicit structural deliverable when page/screen count was confirmed
  if (facts.pageCount && facts.pageCount.count > 0) {
    const singular =
      facts.pageCount.unit === 'pages'
        ? 'page'
        : facts.pageCount.unit === 'screens'
          ? 'screen'
          : facts.pageCount.unit === 'views'
            ? 'view'
            : facts.pageCount.unit;
    const label =
      singular === 'page'
        ? `Set up ${facts.pageCount.count}-page website structure`
        : `Set up ${facts.pageCount.count}-${singular} structure`;
    addTask(label);
  }

  // If no individual feature matched yet, avoid inventing deliverables
  // (keep array empty so frontend accurately reflects unconfirmed scope)
  return deliverables.map((item) => ({
    task: capitalize(item.task),
    completed: false,
  }));
};

module.exports = {
  generateDeliverables,
};
