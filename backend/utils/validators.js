const { body, param, query, validationResult } = require('express-validator');
const mongoose = require('mongoose');

const MAX_REQUEST_LENGTH = 10000;
const MIN_REQUEST_LENGTH = 5;

/**
 * Helper to check whether a value is a plain JSON object.
 */
const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Middleware that formats express-validator results into a consistent JSON response.
 */
const handleValidationErrors = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const errors = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.path || err.param || 'request',
      message: err.msg,
    }));

    return res.status(400).json({
      success: false,
      error: errors[0].message,
      details: errors,
    });
  }

  return next();
};

/**
 * Validates POST /api/analyze request body.
 */
const validateAnalyzeRequest = [
  body('requestText')
    .exists({ values: 'null' })
    .withMessage('requestText is required.')
    .bail()
    .isString()
    .withMessage('requestText must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('requestText cannot be empty.')
    .bail()
    .isLength({ min: MIN_REQUEST_LENGTH, max: MAX_REQUEST_LENGTH })
    .withMessage(
      `requestText must be between ${MIN_REQUEST_LENGTH} and ${MAX_REQUEST_LENGTH} characters.`
    ),
  handleValidationErrors,
];

/**
 * Reusable array & object field validators for create/update brief endpoints.
 */
const briefContentValidators = [
  body('confirmed')
    .optional()
    .isArray()
    .withMessage('confirmed must be an array.')
    .bail()
    .custom((items) =>
      items.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0 &&
          typeof item.evidence === 'string' &&
          item.evidence.trim().length > 0
      )
    )
    .withMessage('Each confirmed item must contain non-empty text and evidence strings.'),

  body('unclear')
    .optional()
    .isArray()
    .withMessage('unclear must be an array.')
    .bail()
    .custom((items) =>
      items.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0 &&
          typeof item.evidence === 'string' &&
          item.evidence.trim().length > 0 &&
          typeof item.reason === 'string' &&
          item.reason.trim().length > 0
      )
    )
    .withMessage('Each unclear item must contain non-empty text, evidence, and reason strings.'),

  body('missing')
    .optional()
    .isArray()
    .withMessage('missing must be an array.')
    .bail()
    .custom((items) =>
      items.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.field === 'string' &&
          item.field.trim().length > 0
      )
    )
    .withMessage('Each missing item must contain a non-empty field string.'),

  body('vagueTerms')
    .optional()
    .isArray()
    .withMessage('vagueTerms must be an array.')
    .bail()
    .custom((items) =>
      items.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.phrase === 'string' &&
          item.phrase.trim().length > 0 &&
          typeof item.explanation === 'string' &&
          item.explanation.trim().length > 0 &&
          typeof item.suggestion === 'string' &&
          item.suggestion.trim().length > 0
      )
    )
    .withMessage('Each vague term must contain non-empty phrase, explanation, and suggestion strings.'),

  body('projectBrief')
    .optional()
    .custom((val) => isPlainObject(val))
    .withMessage('projectBrief must be an object.'),

  body('deliverables')
    .optional()
    .isArray()
    .withMessage('deliverables must be an array.')
    .bail()
    .custom((items) =>
      items.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.task === 'string' &&
          item.task.trim().length > 0 &&
          (item.completed === undefined || typeof item.completed === 'boolean')
      )
    )
    .withMessage('Each deliverable must contain a non-empty task string and optional boolean completed flag.'),

  body('questions')
    .optional()
    .isArray()
    .withMessage('questions must be an array.')
    .bail()
    .custom((items) =>
      items.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.question === 'string' &&
          item.question.trim().length > 0 &&
          ['high', 'medium', 'low'].includes(item.priority) &&
          typeof item.relatedField === 'string' &&
          item.relatedField.trim().length > 0
      )
    )
    .withMessage('Each question must contain question, priority (high/medium/low), and relatedField.'),
];

/**
 * Validates POST /api/briefs request body.
 */
const validateCreateBrief = [
  body('requestText')
    .exists({ values: 'null' })
    .withMessage('requestText is required.')
    .bail()
    .isString()
    .withMessage('requestText must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('requestText cannot be empty.')
    .bail()
    .isLength({ min: MIN_REQUEST_LENGTH, max: MAX_REQUEST_LENGTH })
    .withMessage(
      `requestText must be between ${MIN_REQUEST_LENGTH} and ${MAX_REQUEST_LENGTH} characters.`
    ),
  ...briefContentValidators,
  handleValidationErrors,
];

/**
 * Validates PUT /api/briefs/:id request body and ID param.
 */
const validateBriefId = [
  param('id')
    .custom((value) => mongoose.Types.ObjectId.isValid(value) && /^[a-f\d]{24}$/i.test(value))
    .withMessage('Invalid brief ID format.'),
  handleValidationErrors,
];

const validateUpdateBrief = [
  param('id')
    .custom((value) => mongoose.Types.ObjectId.isValid(value) && /^[a-f\d]{24}$/i.test(value))
    .withMessage('Invalid brief ID format.'),
  body('requestText')
    .optional()
    .isString()
    .withMessage('requestText must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('requestText cannot be empty.')
    .bail()
    .isLength({ min: MIN_REQUEST_LENGTH, max: MAX_REQUEST_LENGTH })
    .withMessage(
      `requestText must be between ${MIN_REQUEST_LENGTH} and ${MAX_REQUEST_LENGTH} characters.`
    ),
  ...briefContentValidators,
  handleValidationErrors,
];

/**
 * Validates optional pagination query parameters for GET /api/briefs.
 */
const validateListQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer.')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be an integer between 1 and 100.')
    .toInt(),
  handleValidationErrors,
];

module.exports = {
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
  isPlainObject,
  validateAnalyzeRequest,
  validateCreateBrief,
  validateUpdateBrief,
  validateBriefId,
  validateListQuery,
  handleValidationErrors,
};
