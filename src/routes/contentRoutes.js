const express = require('express');
const { getAllContent, updateSectionContent } = require('../controllers/contentController');
const { authenticateAdmin } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadContentImages = createUploader('content').fields([
  { name: 'hero_image', maxCount: 1 },
  { name: 'about_image_1', maxCount: 1 },
  { name: 'about_image_2', maxCount: 1 },
  { name: 'banner_image', maxCount: 1 },
  { name: 'tea_image', maxCount: 1 },
]);

router.get('/', getAllContent);
router.put('/:section', authenticateAdmin, uploadContentImages, updateSectionContent);

module.exports = router;
