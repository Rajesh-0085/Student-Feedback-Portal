const express = require('express');
const {
  getAllFeedback,
  getFeedbackStats,
  getFeedbackById,
  createFeedback
} = require('../controllers/feedbackController');

const router = express.Router();

// Register /stats before /:id so "stats" is not matched as an ObjectId param
router.get('/stats', getFeedbackStats);
router.get('/', getAllFeedback);
router.get('/:id', getFeedbackById);
router.post('/', createFeedback);

module.exports = router;
