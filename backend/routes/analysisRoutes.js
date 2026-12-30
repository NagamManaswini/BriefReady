const express = require('express');
const {
  analyzeProjectRequest,
  saveBrief,
  getAllBriefs,
  getBriefById,
  updateBrief,
  deleteBrief,
} = require('../controllers/analysisController');
const {
  validateAnalyzeRequest,
  validateCreateBrief,
  validateUpdateBrief,
  validateBriefId,
  validateListQuery,
} = require('../utils/validators');

const router = express.Router();

// Requirement analysis endpoint
router.post('/analyze', validateAnalyzeRequest, analyzeProjectRequest);

// Brief CRUD endpoints
router.post('/briefs', validateCreateBrief, saveBrief);
router.get('/briefs', validateListQuery, getAllBriefs);
router.get('/briefs/:id', validateBriefId, getBriefById);
router.put('/briefs/:id', validateUpdateBrief, updateBrief);
router.delete('/briefs/:id', validateBriefId, deleteBrief);

module.exports = router;
