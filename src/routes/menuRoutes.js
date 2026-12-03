const express = require('express');
const {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} = require('../controllers/menuController');
const { authenticateAdmin, optionalAdmin } = require('../middleware/auth');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadMenuImage = createUploader('menu').single('image');

router.get('/', optionalAdmin, getMenuItems);
router.get('/:id', optionalAdmin, getMenuItemById);
router.post('/', authenticateAdmin, uploadMenuImage, createMenuItem);
router.put('/:id', authenticateAdmin, uploadMenuImage, updateMenuItem);
router.delete('/:id', authenticateAdmin, deleteMenuItem);

module.exports = router;
