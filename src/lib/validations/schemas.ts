import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name').max(100),
    email: z.string().trim().email('Please enter a valid email address'),
    mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().max(128),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'Please accept the Terms & Conditions' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const checkoutItemSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  size: z.string().trim().min(1).max(20),
  quantity: z.coerce.number().int().min(1).max(10),
});

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Valid email address is required'),
  houseFlat: z.string().trim().min(1, 'House / Flat number is required').max(120),
  street: z.string().trim().min(3, 'Street address is required').max(200),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  paymentMethod: z.enum(['cod', 'upi', 'razorpay']),
});

export const checkoutPayloadSchema = checkoutSchema.extend({
  couponCode: z.string().trim().max(40).optional(),
  items: z.array(checkoutItemSchema).min(1, 'Your shopping bag is empty').max(50),
  idempotencyKey: z.string().trim().max(100).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

const safeImageUrl = z
  .string()
  .trim()
  .refine(
    (val) =>
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      val.startsWith('/'),
    'Invalid image URL'
  );

export const productAdminSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  category: z.enum(['shoes', 'slippers']),
  gender: z.enum(['men', 'women', 'unisex']).default('unisex'),
  subcategory: z.string().trim().min(2, 'Subcategory is required').max(60),
  description: z.string().trim().min(10, 'Description is required').max(2000),
  price: z.coerce.number().int().min(100, 'Price must be at least ₹100').max(500000),
  originalPrice: z.coerce.number().int().max(500000).optional(),
  color: z.string().trim().min(2, 'Colour name is required').max(60),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Valid hex colour required'),
  images: z.array(safeImageUrl).max(10).optional(),
  status: z.enum(['active', 'draft', 'archived']).default('active'),
  isNewArrival: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
});
