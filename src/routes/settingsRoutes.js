const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { authenticateAdmin } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadLogo = createUploader('settings').single('logo');

router.get('/', getSettings);
router.put('/', authenticateAdmin, uploadLogo, updateSettings);

module.exports = router;
