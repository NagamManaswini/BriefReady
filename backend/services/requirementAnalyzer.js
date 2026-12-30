const {
  detectProjectType,
  extractPageCount,
  extractTimeline,
  extractBudget,
  extractTargetAudience,
  extractContentOwnership,
  extractImageOwnership,
  extractAcceptanceCriteria,
  extractSpecificDetails,
  extractConfirmedFeatures,
  extractVagueAndUnclear,
  identifyMissingRequirements,
} = require('./classificationService');
const { generateProjectBrief } = require('./briefGenerator');
const { generateDeliverables } = require('./checklistGenerator');
const { generateQuestions } = require('./questionGenerator');

/**
 * Main requirement analysis orchestrator.
 * Converts an unstructured project request into a structured, transparent,
 * evidence-backed analysis without inventing client requirements.
 *
 * @param {string} rawText - Original client project request
 * @returns {Object} Structured analysis payload matching the BriefReady API contract
 */
const analyzeRequirement = (rawText) => {
  const requestText = String(rawText || '').trim();

  // 1. Extract explicit factual context
  const projectType = detectProjectType(requestText);
  const pageCount = extractPageCount(requestText);
  const timeline = extractTimeline(requestText);
  const budget = extractBudget(requestText);
  const targetAudience = extractTargetAudience(requestText);
  const contentOwnership = extractContentOwnership(requestText);
  const imageOwnership = extractImageOwnership(requestText);
  const acceptanceCriteria = extractAcceptanceCriteria(requestText);
  const details = extractSpecificDetails(requestText);

  const facts = {
    rawText: requestText,
    projectType,
    pageCount,
    timeline,
    budget,
    targetAudience,
    contentOwnership,
    imageOwnership,
    acceptanceCriteria,
    details,
  };

  // 2. Identify explicitly confirmed features and structural requirements
  const confirmedInternal = extractConfirmedFeatures(requestText);

  // Include explicit page/screen count as a confirmed requirement
  if (pageCount) {
    confirmedInternal.unshift({
      key: 'page_count',
      text: `Page count: ${pageCount.value}`,
      evidence: pageCount.evidence,
      status: 'confirmed',
      kind: 'structural',
      deliverableTask: null, // Handled cleanly by checklistGenerator
      tags: ['pages'],
    });
  }

  // Include explicit deadline as a confirmed requirement
  if (timeline) {
    confirmedInternal.push({
      key: 'timeline',
      text: `Delivery deadline: ${timeline.value}`,
      evidence: timeline.evidence,
      status: 'confirmed',
      kind: 'schedule',
      deliverableTask: null,
      tags: ['timeline'],
    });
  }

  // Include explicit budget as a confirmed requirement
  if (budget) {
    confirmedInternal.push({
      key: 'budget',
      text: `Budget: ${budget.value}`,
      evidence: budget.evidence,
      status: 'confirmed',
      kind: 'constraint',
      deliverableTask: null,
      tags: ['budget'],
    });
  }

  // Include explicit target audience as a confirmed requirement
  if (targetAudience) {
    confirmedInternal.push({
      key: 'target_audience',
      text: `Target audience: ${targetAudience.value}`,
      evidence: targetAudience.evidence,
      status: 'confirmed',
      kind: 'context',
      deliverableTask: null,
      tags: ['audience'],
    });
  }

  // 3. Identify context-aware vague terms and unclear requirements
  const { unclear: unclearInternal, vagueTerms } = extractVagueAndUnclear(
    requestText,
    facts
  );

  // 4. Identify genuinely missing project details
  const missingInternal = identifyMissingRequirements(facts, confirmedInternal);

  // 5. Generate deliverables strictly from confirmed requirements
  const deliverables = generateDeliverables(confirmedInternal, facts);

  // 6. Generate structured project brief strictly from extracted evidence
  const projectBrief = generateProjectBrief({
    requestText,
    facts,
    confirmedItems: confirmedInternal,
    unclearItems: unclearInternal,
    missingItems: missingInternal,
    deliverables,
  });

  // 7. Generate prioritized, deduplicated clarification questions
  const questions = generateQuestions(unclearInternal, missingInternal);

  // 8. Strip internal metadata before returning public API response
  const confirmed = confirmedInternal.map(({ text, evidence, status }) => ({
    text,
    evidence,
    status,
  }));

  const unclear = unclearInternal.map(({ text, evidence, reason, status }) => ({
    text,
    evidence,
    reason,
    status,
  }));

  const missing = missingInternal.map(({ field, status, value }) => ({
    field,
    status,
    value,
  }));

  return {
    confirmed,
    unclear,
    missing,
    vagueTerms,
    projectBrief,
    deliverables,
    questions,
  };
};

module.exports = {
  analyzeRequirement,
};
