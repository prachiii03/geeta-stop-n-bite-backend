const express = require('express');
const {
  getReviews,
  createReview,
  updateReviewStatus,
  deleteReview,
} = require('../controllers/reviewController');
const { authenticateAdmin, optionalAdmin } = require('../middleware/auth');
const { submissionLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/', optionalAdmin, getReviews);
router.post('/', submissionLimiter, createReview);
router.put('/:id', authenticateAdmin, updateReviewStatus);
router.delete('/:id', authenticateAdmin, deleteReview);

module.exports = router;
