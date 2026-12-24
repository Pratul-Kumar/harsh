import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name'),
    email: z.string().trim().email('Please enter a valid email address'),
    mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'Please accept the Terms & Conditions' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Valid email address is required'),
  houseFlat: z.string().trim().min(1, 'House / Flat number is required'),
  street: z.string().trim().min(3, 'Street address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  paymentMethod: z.enum(['cod', 'upi', 'razorpay']),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const productAdminSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  category: z.enum(['shoes', 'slippers']),
  gender: z.enum(['men', 'women', 'unisex']).default('unisex'),
  subcategory: z.string().trim().min(2, 'Subcategory is required'),
  description: z.string().trim().min(10, 'Description is required'),
  price: z.coerce.number().int().min(100, 'Price must be at least ₹100'),
  originalPrice: z.coerce.number().int().optional(),
  color: z.string().trim().min(2, 'Colour name is required'),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Valid hex colour required'),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (val) =>
            val.startsWith('https://') ||
            val.startsWith('http://') ||
            val.startsWith('/') ||
            val.startsWith('data:image/'),
          'Invalid image URL'
        )
    )
    .optional(),
  status: z.enum(['active', 'draft', 'archived']).default('active'),
  isNewArrival: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
});
