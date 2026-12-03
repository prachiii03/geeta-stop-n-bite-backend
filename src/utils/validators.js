const { z } = require('zod');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function toBool(val, defaultValue = false) {
  if (val === undefined || val === null || val === '') return defaultValue;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  const str = String(val).toLowerCase().trim();
  return str === 'true' || str === '1' || str === 'yes';
}

function toNullablePrice(val) {
  if (val === undefined || val === null || val === '' || val === 'null') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) return NaN;
  return Number(num.toFixed(2));
}

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters.').max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.union([z.boolean(), z.string(), z.number()]).optional(),
  image_url: z.string().trim().max(500).optional().nullable(),
});

const menuItemSchema = z.object({
  category_id: z.coerce.number().int().positive('Please select a valid category.'),
  name: z.string().trim().min(2, 'Item name must be at least 2 characters.').max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  price: z.any().optional().nullable(),
  is_vegetarian: z.union([z.boolean(), z.string(), z.number()]).optional(),
  is_available: z.union([z.boolean(), z.string(), z.number()]).optional(),
  is_featured: z.union([z.boolean(), z.string(), z.number()]).optional(),
  display_order: z.coerce.number().int().min(0).default(0),
  image_url: z.string().trim().max(500).optional().nullable(),
});

const GALLERY_CATEGORIES = ['Food', 'Breakfast', 'Snacks', 'Sweets', 'Tea', 'Restaurant', 'Kitchen'];

const galleryUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  category: z.enum(GALLERY_CATEGORIES).default('Food'),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.union([z.boolean(), z.string(), z.number()]).optional(),
});

const enquiryCreateSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, 'Please enter a valid mobile number.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .optional()
    .or(z.literal(''))
    .nullable(),
  message: z.string().trim().min(5, 'Please write a short message (at least 5 characters).').max(2000),
});

const reviewCreateSchema = z.object({
  customer_name: z.string().trim().min(2, 'Please enter your name.').max(120),
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5.').max(5),
  description: z.string().trim().min(5, 'Please share a few words about your visit.').max(1500),
  travel_route: z.string().trim().max(150).optional().nullable(),
});

const reviewStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
});

const faqSchema = z.object({
  question: z.string().trim().min(5, 'Question must be at least 5 characters.').max(300),
  answer: z.string().trim().min(5, 'Answer must be at least 5 characters.').max(3000),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.union([z.boolean(), z.string(), z.number()]).optional(),
});

const settingsSchema = z.object({
  restaurant_name: z.string().trim().min(2).max(160),
  tagline_mr: z.string().trim().max(255).optional().default(''),
  tagline_en: z.string().trim().max(255).optional().default(''),
  address: z.string().trim().min(5).max(1000),
  phone: z.string().trim().max(30).optional().nullable(),
  whatsapp_number: z.string().trim().max(30).optional().nullable(),
  whatsapp_prefill_message: z.string().trim().max(300).optional().default(''),
  email: z
    .string()
    .trim()
    .email('Invalid email format.')
    .optional()
    .or(z.literal(''))
    .nullable(),
  opening_hours: z.string().trim().max(255).optional().default(''),
  google_maps_url: z.string().trim().url('Google Maps link must be a valid URL.').max(600),
  google_maps_embed_url: z
    .string()
    .trim()
    .url('Google Maps embed link must be a valid URL.')
    .optional()
    .or(z.literal(''))
    .nullable(),
  facebook_url: z.string().trim().max(400).optional().nullable(),
  instagram_url: z.string().trim().max(400).optional().nullable(),
  youtube_url: z.string().trim().max(400).optional().nullable(),
  seo_title: z.string().trim().min(2).max(200),
  seo_description: z.string().trim().min(5).max(350),
  seo_keywords: z.string().trim().max(400).optional().default(''),
});

module.exports = {
  GALLERY_CATEGORIES,
  slugify,
  toBool,
  toNullablePrice,
  loginSchema,
  categorySchema,
  menuItemSchema,
  galleryUpdateSchema,
  enquiryCreateSchema,
  reviewCreateSchema,
  reviewStatusSchema,
  faqSchema,
  settingsSchema,
};
