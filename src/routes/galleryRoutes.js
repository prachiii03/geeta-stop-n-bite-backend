const express = require('express');
const {
  getGalleryImages,
  uploadGalleryImages,
  updateGalleryImage,
  deleteGalleryImage,
} = require('../controllers/galleryController');
const { authenticateAdmin, optionalAdmin } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadGallery = createUploader('gallery').array('images', 10);

router.get('/', optionalAdmin, getGalleryImages);
router.post('/', authenticateAdmin, uploadGallery, uploadGalleryImages);
router.put('/:id', authenticateAdmin, updateGalleryImage);
router.delete('/:id', authenticateAdmin, deleteGalleryImage);

module.exports = router;
