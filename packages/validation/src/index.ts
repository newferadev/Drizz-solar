import { z } from "zod";

const phone = z
  .string()
  .min(7, "Enter a valid phone number")
  .max(20, "Phone number is too long")
  .regex(/^[+0-9 ()-]+$/, "Enter a valid Nigerian phone number");

const applianceSchema = z.object({
  id: z.string().min(1),
  presetId: z.string().optional(),
  name: z.string().min(1).max(80),
  category: z.string().max(60).optional(),
  watts: z.coerce.number().positive().max(100_000),
  quantity: z.coerce.number().int().positive().max(500),
  hours: z.coerce.number().min(0).max(24),
  simultaneous: z.boolean().default(false),
  startupFactor: z.coerce.number().min(1).max(10).optional(),
  dutyFactor: z.coerce.number().min(0.1).max(1).optional(),
});

export const calculatorInputSchema = z.object({
  propertyType: z.enum(["RESIDENTIAL", "OFFICE", "COMMERCIAL", "OTHER"]),
  appliances: z.array(applianceSchema).min(1, "Select at least one appliance").max(80),
  backupHours: z.coerce.number().min(1).max(24),
  gridAvailable: z.boolean(),
  solarInterest: z.boolean(),
  budget: z.coerce.number().nonnegative().max(1_000_000_000).nullable().optional(),
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(2, "Enter your first name").max(60),
  lastName: z.string().trim().min(2, "Enter your last name").max(60),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: phone,
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[0-9]/, "Add a number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Enter your password"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[0-9]/, "Add a number"),
});

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  phone,
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  state: z.string().trim().min(2, "Choose your state").max(80),
  city: z.string().trim().min(2, "Enter your city").max(80),
  address: z.string().trim().min(5, "Enter the installation address").max(300),
  propertyType: z.enum(["RESIDENTIAL", "OFFICE", "COMMERCIAL", "OTHER"]),
  energyRequirements: z.string().trim().max(2000).optional(),
  budget: z.coerce.number().nonnegative().max(1_000_000_000).nullable().optional(),
  preferredInspectionDate: z.string().datetime().nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
  calculation: calculatorInputSchema.optional(),
  source: z.string().max(40).default("WEBSITE"),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: phone.optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Add a subject").max(140),
  message: z.string().trim().min(10, "Tell us a little more").max(4000),
});

export const inspectionSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone,
  address: z.string().trim().min(5, "Enter the site address").max(300),
  city: z.string().trim().min(2, "Enter your city or area").max(80),
  state: z.string().trim().min(2, "Choose your state").max(80),
  propertyType: z.enum(["RESIDENTIAL", "OFFICE", "COMMERCIAL", "OTHER"]),
  preferredDate: z.string().datetime(),
  preferredTime: z.string().min(2).max(30),
  notes: z.string().trim().max(1500).optional(),
  enquiryId: z.string().optional(),
});

export const quotationItemSchema = z.object({
  id: z.string().optional(),
  productId: z.string().nullable().optional(),
  description: z.string().trim().min(2, "Add a description").max(240),
  category: z.string().trim().max(60).default("Equipment"),
  quantity: z.coerce.number().positive().max(10_000),
  unitPrice: z.coerce.number().nonnegative().max(1_000_000_000),
});

export const quotationSchema = z.object({
  enquiryId: z.string().nullable().optional(),
  customerId: z.string().nullable().optional(),
  title: z.string().trim().min(3, "Add a title").max(160),
  notes: z.string().trim().max(3000).optional(),
  paymentTerms: z.string().trim().max(800).default("50% deposit, 40% on delivery, 10% after commissioning."),
  validUntil: z.string().datetime(),
  taxRate: z.coerce.number().min(0).max(30).default(0),
  discount: z.coerce.number().min(0).max(1_000_000_000).default(0),
  items: z.array(quotationItemSchema).min(1),
});

export const inspectionUpdateSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "RESCHEDULED", "COMPLETED", "CANCELLED"]).optional(),
  scheduledDate: z.string().datetime().optional(),
  timeSlot: z.string().max(30).optional(),
  adminNotes: z.string().max(2000).optional(),
  assignedToId: z.string().nullable().optional(),
});

export const projectUpdateSchema = z.object({
  status: z
    .enum([
      "APPROVED",
      "PAYMENT_PENDING",
      "PROCUREMENT",
      "INSTALLATION",
      "TESTING",
      "HANDOVER",
      "COMPLETED",
      "ON_HOLD",
      "CANCELLED",
    ])
    .optional(),
  progress: z.coerce.number().min(0).max(100).optional(),
  startDate: z.string().datetime().nullable().optional(),
  completionDate: z.string().datetime().nullable().optional(),
  notes: z.string().max(4000).optional(),
  internalNotes: z.string().max(4000).optional(),
});

export const ticketSchema = z.object({
  category: z.enum([
    "INVERTER",
    "BATTERY",
    "SOLAR_PANEL",
    "INSTALLATION",
    "PERFORMANCE",
    "MAINTENANCE",
    "OTHER",
  ]),
  subject: z.string().trim().min(4, "Add a short title for your issue").max(160),
  description: z.string().trim().min(10, "Tell us a little more about the problem").max(5000),
  projectId: z.string().nullable().optional(),
  attachments: z.array(z.string().url()).max(6).default([]),
});

export const maintenanceSchema = z.object({
  projectId: z.string().nullable().optional(),
  type: z.string().trim().min(2, "Choose the type of service").max(80),
  description: z.string().trim().min(10, "Tell us what you need").max(4000),
  preferredDate: z.string().datetime().nullable().optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(2, "Add a short title").max(120),
  content: z.string().trim().min(10, "Write a short review").max(2000),
  projectId: z.string().nullable().optional(),
  productId: z.string().nullable().optional(),
});

export const marketplaceOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Choose a product"),
        quantity: z.coerce.number().int().min(1, "Add at least one item").max(99, "You can order up to 99 of one item"),
      }),
    )
    .min(1, "Your cart is empty"),
  customerName: z.string().trim().min(2, "Enter the name of the person receiving the order").max(120),
  phone,
  address: z.string().trim().min(5, "Enter the delivery address").max(300),
  city: z.string().trim().min(2, "Enter your city or area").max(80),
  state: z.string().trim().min(2, "Choose your state").max(80),
  note: z.string().trim().max(1000).optional(),
});

export const paymentInitSchema = z.object({
  amount: z.coerce.number().positive().max(1_000_000_000).optional(),
  purpose: z.enum(["DEPOSIT", "MILESTONE", "FINAL", "MAINTENANCE"]),
  quotationId: z.string().nullable().optional(),
  projectId: z.string().nullable().optional(),
  invoiceId: z.string().nullable().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.string().max(50).optional(),
});

export type CalculatorInputDto = z.infer<typeof calculatorInputSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type EnquiryInput = z.infer<typeof enquirySchema>;
export type QuotationInput = z.infer<typeof quotationSchema>;
