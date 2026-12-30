const { capitalize } = require('./classificationService');

/**
 * Formats a list of phrases naturally (e.g., "a, b, and c").
 */
const formatList = (items) => {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
};

/**
 * Returns "an" or "a" for simple English indefinite article grammar.
 */
const articleFor = (phrase) => (/^[aeiou]/i.test(String(phrase || '').trim()) ? 'an' : 'a');

/**
 * Generates a structured project brief populated only with evidence-backed
 * information from the client request. Unspecified fields remain "To be confirmed".
 *
 * @param {Object} params
 * @param {string} params.requestText
 * @param {Object} params.facts
 * @param {Array<Object>} params.confirmedItems
 * @param {Array<Object>} params.unclearItems
 * @param {Array<Object>} params.missingItems
 * @param {Array<{ task: string, completed: boolean }>} params.deliverables
 * @returns {Object}
 */
const generateProjectBrief = ({
  facts,
  confirmedItems,
  unclearItems,
  missingItems,
  deliverables,
}) => {
  const projectType = facts.projectType.type;
  const projectTitle =
    projectType === 'Website'
      ? 'Website Development Project'
      : projectType === 'Software Project'
        ? 'Software Development Project'
        : projectType;

  // Functional requirements come strictly from confirmed functional items
  const functionalRequirements = confirmedItems
    .filter((item) => item.kind === 'functional')
    .map((item) => item.text);

  // Build concise factual overview strictly from confirmed facts
  const projectLabel = projectType.toLowerCase();
  const scopedLabel = facts.pageCount
    ? `${facts.pageCount.count}-${facts.pageCount.unit.replace(/s$/, '')} ${projectLabel}`
    : projectLabel;
  const overviewParts = [];
  if (functionalRequirements.length > 0) {
    overviewParts.push(
      `Build ${articleFor(scopedLabel)} ${scopedLabel} including ${formatList(
        functionalRequirements.map((req) => req.toLowerCase())
      )}.`
    );
  } else {
    overviewParts.push(
      `Build ${articleFor(scopedLabel)} ${scopedLabel}. Detailed functional scope is to be confirmed.`
    );
  }

  if (facts.timeline) {
    overviewParts.push(`Requested delivery target: ${facts.timeline.value}.`);
  }

  if (facts.budget) {
    overviewParts.push(`Stated budget: ${facts.budget.value}.`);
  }

  const overview = overviewParts.join(' ');

  // Objectives strictly reflect stated capabilities (no invented business KPIs)
  const objectives = functionalRequirements.map(
    (req) => `Deliver ${req.toLowerCase()}`
  );
  if (objectives.length === 0) {
    objectives.push('Confirm core project scope and objectives with the client');
  }

  // Non-functional requirements reflect only what was mentioned, explicitly flagging unclear items
  const nonFunctionalRequirements = unclearItems.map(
    (item) => `${capitalize(item.text)} (clarification required: ${item.reason})`
  );

  // Dependencies strictly reflect external inputs needed based on confirmed scope or missing ownership
  const dependencies = [];
  const missingFields = new Set(missingItems.map((item) => item.field.toLowerCase()));
  const confirmedKeys = new Set(confirmedItems.map((item) => item.key));

  if (missingFields.has('content ownership')) {
    dependencies.push('Client content and copy provisioning (to be confirmed)');
  }
  if (missingFields.has('image ownership')) {
    dependencies.push('Image and visual asset provisioning (to be confirmed)');
  }
  if (confirmedKeys.has('payment_integration')) {
    dependencies.push(
      facts.details.hasPaymentGateway
        ? 'Payment gateway account credentials and test access'
        : 'Payment gateway selection and credentials (to be confirmed)'
    );
  }
  if (facts.details.technologies && facts.details.technologies.length > 0) {
    dependencies.push(`Specified technology stack: ${facts.details.technologies.join(', ')}`);
  }

  return {
    projectTitle,
    overview,
    objectives,
    targetUsers: facts.targetAudience ? facts.targetAudience.value : 'To be confirmed',
    functionalRequirements,
    nonFunctionalRequirements,
    deliverables: deliverables.map((item) => item.task),
    timeline: facts.timeline ? facts.timeline.value : 'To be confirmed',
    dependencies,
    acceptanceCriteria:
      facts.acceptanceCriteria.length > 0 ? facts.acceptanceCriteria : [],
  };
};

module.exports = {
  generateProjectBrief,
};
