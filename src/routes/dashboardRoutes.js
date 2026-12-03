const express = require('express');
const { getStats, getRecentActivity } = require('../controllers/dashboardController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', authenticateAdmin, getStats);
router.get('/recent-activity', authenticateAdmin, getRecentActivity);

module.exports = router;
