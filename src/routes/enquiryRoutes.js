const express = require('express');
const {
  createEnquiry,
  getEnquiries,
  updateEnquiryStatus,
  deleteEnquiry,
} = require('../controllers/enquiryController');
const { authenticateAdmin } = require('../middleware/auth');
const { submissionLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', submissionLimiter, createEnquiry);
router.get('/', authenticateAdmin, getEnquiries);
router.put('/:id', authenticateAdmin, updateEnquiryStatus);
router.delete('/:id', authenticateAdmin, deleteEnquiry);

module.exports = router;
