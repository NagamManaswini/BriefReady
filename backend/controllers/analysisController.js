const Brief = require('../models/Brief');
const { analyzeRequirement } = require('../services/requirementAnalyzer');
const { isPlainObject } = require('../utils/validators');

/**
 * Helper to create a clean operational error.
 */
const createAppError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.isOperational = true;
  return err;
};

/**
 * Guarantees the exact response shape for /api/analyze even if arrays are empty.
 */
const formatAnalysisResponse = (analysis = {}) => ({
  confirmed: Array.isArray(analysis.confirmed) ? analysis.confirmed : [],
  unclear: Array.isArray(analysis.unclear) ? analysis.unclear : [],
  missing: Array.isArray(analysis.missing) ? analysis.missing : [],
  vagueTerms: Array.isArray(analysis.vagueTerms) ? analysis.vagueTerms : [],
  projectBrief: isPlainObject(analysis.projectBrief) ? analysis.projectBrief : {},
  deliverables: Array.isArray(analysis.deliverables) ? analysis.deliverables : [],
  questions: Array.isArray(analysis.questions) ? analysis.questions : [],
});

/**
 * @desc    Analyze an unstructured project request
 * @route   POST /api/analyze
 * @access  Public
 */
const analyzeProjectRequest = async (req, res, next) => {
  try {
    const { requestText } = req.body;
    const analysis = analyzeRequirement(requestText);

    return res.status(200).json({
      success: true,
      data: formatAnalysisResponse(analysis),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Save a generated project brief in MongoDB
 * @route   POST /api/briefs
 * @access  Public
 */
const saveBrief = async (req, res, next) => {
  try {
    const {
      requestText,
      confirmed,
      unclear,
      missing,
      vagueTerms,
      projectBrief,
      deliverables,
      questions,
    } = req.body;

    // If caller sends only requestText, run analysis automatically before saving
    const hasAnalysisPayload =
      confirmed !== undefined ||
      unclear !== undefined ||
      missing !== undefined ||
      vagueTerms !== undefined ||
      projectBrief !== undefined ||
      deliverables !== undefined ||
      questions !== undefined;

    const generated = hasAnalysisPayload ? null : analyzeRequirement(requestText);

    const payload = {
      requestText,
      confirmed: hasAnalysisPayload ? confirmed || [] : generated.confirmed,
      unclear: hasAnalysisPayload ? unclear || [] : generated.unclear,
      missing: hasAnalysisPayload ? missing || [] : generated.missing,
      vagueTerms: hasAnalysisPayload ? vagueTerms || [] : generated.vagueTerms,
      projectBrief: hasAnalysisPayload
        ? projectBrief || {}
        : generated.projectBrief,
      deliverables: hasAnalysisPayload
        ? deliverables || []
        : generated.deliverables,
      questions: hasAnalysisPayload ? questions || [] : generated.questions,
    };

    const brief = await Brief.create(payload);

    return res.status(201).json({
      success: true,
      data: brief,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all saved project briefs
 * @route   GET /api/briefs
 * @access  Public
 */
const getAllBriefs = async (req, res, next) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const skip = (page - 1) * limit;

    const [briefs, total] = await Promise.all([
      Brief.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Brief.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      count: briefs.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      data: briefs,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single brief by ID
 * @route   GET /api/briefs/:id
 * @access  Public
 */
const getBriefById = async (req, res, next) => {
  try {
    const brief = await Brief.findById(req.params.id).lean();

    if (!brief) {
      return next(createAppError(404, 'Brief not found.'));
    }

    return res.status(200).json({
      success: true,
      data: brief,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update an existing saved brief
 * @route   PUT /api/briefs/:id
 * @access  Public
 */
const updateBrief = async (req, res, next) => {
  try {
    const allowedFields = [
      'requestText',
      'confirmed',
      'unclear',
      'missing',
      'vagueTerms',
      'projectBrief',
      'deliverables',
      'questions',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return next(
        createAppError(400, 'At least one updatable field must be provided.')
      );
    }

    const updatedBrief = await Brief.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!updatedBrief) {
      return next(createAppError(404, 'Brief not found.'));
    }

    return res.status(200).json({
      success: true,
      data: updatedBrief,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a saved brief by ID
 * @route   DELETE /api/briefs/:id
 * @access  Public
 */
const deleteBrief = async (req, res, next) => {
  try {
    const deleted = await Brief.findByIdAndDelete(req.params.id).lean();

    if (!deleted) {
      return next(createAppError(404, 'Brief not found.'));
    }

    return res.status(200).json({
      success: true,
      message: 'Brief deleted successfully.',
      data: { id: deleted._id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  analyzeProjectRequest,
  saveBrief,
  getAllBriefs,
  getBriefById,
  updateBrief,
  deleteBrief,
};
