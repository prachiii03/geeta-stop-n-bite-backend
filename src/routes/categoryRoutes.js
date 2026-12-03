const express = require('express');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { authenticateAdmin, optionalAdmin } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadCategoryImage = createUploader('categories').single('image');

router.get('/', optionalAdmin, getCategories);
router.post('/', authenticateAdmin, uploadCategoryImage, createCategory);
router.put('/:id', authenticateAdmin, uploadCategoryImage, updateCategory);
router.delete('/:id', authenticateAdmin, deleteCategory);

module.exports = router;
