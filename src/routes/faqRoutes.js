const express = require('express');
const { getFaqs, createFaq, updateFaq, deleteFaq } = require('../controllers/faqController');
const { authenticateAdmin, optionalAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAdmin, getFaqs);
router.post('/', authenticateAdmin, createFaq);
router.put('/:id', authenticateAdmin, updateFaq);
router.delete('/:id', authenticateAdmin, deleteFaq);

module.exports = router;
