const PRIORITY_ORDER = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Normalizes a string for duplicate detection.
 */
const normalizeKey = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Generates prioritized, deduplicated clarification questions from
 * unclear requirements and missing project details.
 *
 * Priority levels:
 * - high: Decisions necessary before development
 * - medium: Important implementation details
 * - low: Optional preferences and refinements
 *
 * @param {Array<Object>} unclearItems - Unclear items (may include _meta)
 * @param {Array<Object>} missingItems - Missing items (may include _meta)
 * @returns {Array<{ question: string, priority: string, relatedField: string }>}
 */
const generateQuestions = (unclearItems, missingItems) => {
  const questions = [];
  const seenFields = new Set();
  const seenQuestions = new Set();

  const addQuestion = ({ question, priority, relatedField }) => {
    if (!question || !relatedField) return;

    const fieldKey = normalizeKey(relatedField);
    const questionKey = normalizeKey(question);

    // Prevent duplicates on either relatedField or question wording
    if (seenFields.has(fieldKey) || seenQuestions.has(questionKey)) {
      // Upgrade priority if a duplicate carries higher priority
      const existing = questions.find(
        (q) =>
          normalizeKey(q.relatedField) === fieldKey ||
          normalizeKey(q.question) === questionKey
      );
      if (existing && PRIORITY_ORDER[priority] < PRIORITY_ORDER[existing.priority]) {
        existing.priority = priority;
      }
      return;
    }

    seenFields.add(fieldKey);
    seenQuestions.add(questionKey);

    questions.push({
      question: question.trim(),
      priority: ['high', 'medium', 'low'].includes(priority) ? priority : 'medium',
      relatedField: relatedField.trim(),
    });
  };

  // Missing items first so canonical field-level questions take precedence
  for (const item of missingItems) {
    const meta = item._meta || {};
    addQuestion({
      question:
        meta.question || `Could you confirm the details for ${item.field.toLowerCase()}?`,
      priority: meta.priority || 'medium',
      relatedField: item.field,
    });
  }

  // Then unclear requirements (deduped against missing fields like Exact deadline / Budget)
  for (const item of unclearItems) {
    const meta = item._meta || {};
    addQuestion({
      question:
        meta.question ||
        `Could you clarify what you mean by "${item.evidence}"?`,
      priority: meta.priority || 'medium',
      relatedField: meta.relatedField || item.text,
    });
  }

  // Sort high -> medium -> low while preserving deterministic order within each priority
  questions.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  return questions;
};

module.exports = {
  generateQuestions,
};
