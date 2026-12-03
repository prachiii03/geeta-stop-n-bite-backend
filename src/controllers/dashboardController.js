const { pool } = require('../config/db');

async function getStats(_req, res, next) {
  try {
    const [[menuStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalMenuItems,
        SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END) AS availableMenuItems,
        SUM(CASE WHEN is_available = 0 THEN 1 ELSE 0 END) AS unavailableMenuItems,
        SUM(CASE WHEN price IS NULL THEN 1 ELSE 0 END) AS unpricedMenuItems
      FROM menu_items
    `);

    const [[categoryStats]] = await pool.query('SELECT COUNT(*) AS totalCategories FROM categories');
    const [[enquiryStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalEnquiries,
        SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) AS unreadEnquiries
      FROM enquiries
    `);
    const [[reviewStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalReviews,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingReviews,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approvedReviews
      FROM reviews
    `);
    const [[galleryStats]] = await pool.query('SELECT COUNT(*) AS totalGalleryImages FROM gallery_images');
    const [[faqStats]] = await pool.query('SELECT COUNT(*) AS totalFaqs FROM faqs');

    res.json({
      success: true,
      data: {
        totalMenuItems: Number(menuStats.totalMenuItems || 0),
        availableMenuItems: Number(menuStats.availableMenuItems || 0),
        unavailableMenuItems: Number(menuStats.unavailableMenuItems || 0),
        unpricedMenuItems: Number(menuStats.unpricedMenuItems || 0),
        totalCategories: Number(categoryStats.totalCategories || 0),
        totalEnquiries: Number(enquiryStats.totalEnquiries || 0),
        unreadEnquiries: Number(enquiryStats.unreadEnquiries || 0),
        totalReviews: Number(reviewStats.totalReviews || 0),
        pendingReviews: Number(reviewStats.pendingReviews || 0),
        approvedReviews: Number(reviewStats.approvedReviews || 0),
        totalGalleryImages: Number(galleryStats.totalGalleryImages || 0),
        totalFaqs: Number(faqStats.totalFaqs || 0),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getRecentActivity(_req, res, next) {
  try {
    const [recentEnquiries] = await pool.query(
      'SELECT id, name, mobile, email, message, is_read, created_at FROM enquiries ORDER BY created_at DESC LIMIT 5'
    );
    const [recentReviews] = await pool.query(
      'SELECT id, customer_name, rating, description, status, created_at FROM reviews ORDER BY created_at DESC LIMIT 5'
    );
    const [recentMenuItems] = await pool.query(
      `SELECT m.id, m.name, m.price, m.is_available, m.is_featured, m.updated_at, c.name AS category_name
       FROM menu_items m
       INNER JOIN categories c ON c.id = m.category_id
       ORDER BY m.updated_at DESC
       LIMIT 6`
    );

    res.json({
      success: true,
      data: {
        recentEnquiries,
        recentReviews,
        recentMenuItems,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStats,
  getRecentActivity,
};
