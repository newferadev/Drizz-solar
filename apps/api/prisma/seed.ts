/**
 * Seed.
 * Development runs create labelled demo records (`.test` emails, DEMO references).
 * In production only the administrator account and business settings are created,
 * so the demo data can never leak into the live database.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { calculateSolar, type CalculatorInput } from "@solar/shared";

const rootEnv = resolve(process.cwd(), "../../.env");
if (existsSync(rootEnv)) dotenv.config({ path: rootEnv });
if (existsSync(resolve(process.cwd(), ".env"))) dotenv.config({ path: resolve(process.cwd(), ".env"), override: true });

const prisma = new PrismaClient();

if (process.env.NODE_ENV === "production" && (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)) {
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before running the production seed.");
}

const adminEmail = process.env.ADMIN_EMAIL || "owner@drizzsolar.test";
const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
const demoEmail = "demo@drizzsolar.test";
const demoPassword = "Customer123!";

async function main() {
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const demoHash = await bcrypt.hash(demoPassword, 12);

  const adminName = process.env.ADMIN_NAME || "Business Owner";
  const [adminFirstName, ...adminLastName] = adminName.split(" ");

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", status: "ACTIVE", emailVerifiedAt: new Date() },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      firstName: adminFirstName || "Business",
      lastName: adminLastName.join(" ") || "Owner",
      phone: process.env.BUSINESS_PHONE || "+2348000000000",
      role: "ADMIN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      passwordHash: demoHash,
      firstName: "Demo",
      lastName: "Customer",
      phone: "+2348000000001",
      role: "CUSTOMER",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      customerProfile: {
        create: {
          address: "12 Demo Close",
          city: "Lekki",
          state: "Lagos",
          notes: "Development sample record. Safe to delete.",
        },
      },
    },
  });

  await prisma.appSetting.upsert({
    where: { key: "business" },
    update: {},
    create: {
      key: "business",
      value: {
        name: process.env.BUSINESS_NAME || "Drizz Solar",
        email: process.env.BUSINESS_EMAIL || "hello@example.com",
        phone: process.env.BUSINESS_PHONE || "+2348000000000",
        whatsapp: process.env.BUSINESS_WHATSAPP || "2348000000000",
        address: "Lagos, Nigeria",
        hours: "Monday–Saturday, 8:00–18:00",
        serviceArea: "Lagos and nationwide project assessment, subject to confirmation.",
      },
    },
  });

  if (process.env.NODE_ENV === "production") {
    console.log("Production seed complete: administrator and business settings only.");
    console.log(`Admin: ${adminEmail}`);
    return;
  }

  const supplier = await prisma.supplier.upsert({
    where: { id: "supplier-demo" },
    update: {},
    create: {
      id: "supplier-demo",
      name: "Equipment supplier (sample)",
      contact: "Sales desk",
      phone: "+2348000000002",
      email: "supplier@example.test",
      notes: "Demo supplier. Replace with a real supplier record.",
    },
  });

  const products = [
    { sku: "INV-HYB-5K", name: "5 kW hybrid inverter", brand: "Product brand TBC", category: "INVERTER" as const, price: 2250000, costPrice: 1950000, stockQuantity: 3, lowStockThreshold: 1, warrantyMonths: 24 },
    { sku: "INV-HYB-8K", name: "8 kW hybrid inverter", brand: "Product brand TBC", category: "INVERTER" as const, price: 3400000, costPrice: 3000000, stockQuantity: 1, lowStockThreshold: 1, warrantyMonths: 24 },
    { sku: "BAT-LI-5KWH", name: "5 kWh lithium battery", brand: "Product brand TBC", category: "BATTERY" as const, price: 2600000, costPrice: 2250000, stockQuantity: 4, lowStockThreshold: 2, warrantyMonths: 60 },
    { sku: "PANEL-550", name: "550W monocrystalline panel", brand: "Product brand TBC", category: "PANEL" as const, price: 165000, costPrice: 140000, stockQuantity: 12, lowStockThreshold: 6, warrantyMonths: 120 },
    { sku: "MOUNT-RAIL", name: "Panel mounting rail set", brand: "Generic", category: "MOUNTING" as const, price: 85000, costPrice: 65000, stockQuantity: 10, lowStockThreshold: 3, warrantyMonths: 12 },
    { sku: "CABLE-DC", name: "DC solar cable (per metre)", brand: "Generic", category: "CABLE" as const, price: 3500, costPrice: 2400, stockQuantity: 100, lowStockThreshold: 20, warrantyMonths: 12 },
    { sku: "SERVICE-INSTALL", name: "Installation and commissioning", brand: "Drizz Solar", category: "SERVICE" as const, price: 350000, stockQuantity: 0, lowStockThreshold: 0, warrantyMonths: null },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: { price: product.price, costPrice: product.costPrice },
      create: { ...product, supplierId: supplier.id },
    });
  }

  const calculationInput: CalculatorInput = {
    propertyType: "RESIDENTIAL",
    appliances: [
      { id: "a1", presetId: "led-bulb", name: "LED bulb", category: "Lighting", watts: 10, quantity: 12, hours: 6, simultaneous: true, startupFactor: 1, dutyFactor: 1 },
      { id: "a2", presetId: "fridge", name: "Refrigerator", category: "Refrigerators", watts: 150, quantity: 1, hours: 24, simultaneous: true, startupFactor: 3, dutyFactor: 0.4 },
      { id: "a3", presetId: "tv-55", name: 'Television 55"', category: "Televisions", watts: 120, quantity: 1, hours: 5, simultaneous: true, startupFactor: 1, dutyFactor: 1 },
      { id: "a4", presetId: "ac-15hp", name: "Air conditioner 1.5HP", category: "Air conditioners", watts: 1200, quantity: 2, hours: 6, simultaneous: true, startupFactor: 3, dutyFactor: 0.75 },
      { id: "a5", presetId: "router", name: "Router / modem", category: "Routers", watts: 15, quantity: 1, hours: 24, simultaneous: true, startupFactor: 1, dutyFactor: 1 },
    ],
    backupHours: 8,
    gridAvailable: true,
    solarInterest: true,
    budget: 8500000,
  };
  const calculationResult = calculateSolar(calculationInput);

  const enquiry = await prisma.enquiry.upsert({
    where: { reference: "ENQ-DEMO-001" },
    update: { userId: demo.id },
    create: {
      reference: "ENQ-DEMO-001",
      userId: demo.id,
      name: "Demo Customer",
      email: demoEmail,
      phone: "+2348000000001",
      state: "Lagos",
      city: "Lekki",
      address: "12 Demo Close, Lekki, Lagos",
      propertyType: "RESIDENTIAL",
      energyRequirements: "Backup for lights, refrigerator, two air conditioners and internet.",
      budget: 8500000,
      status: "QUOTATION_SENT",
      priority: "HIGH",
      source: "SEED",
      notes: "Development sample. Replace or delete before production.",
      calculation: {
        create: {
          propertyType: calculationInput.propertyType,
          appliances: calculationInput.appliances as unknown as Prisma.InputJsonValue,
          backupHours: calculationInput.backupHours,
          gridAvailable: calculationInput.gridAvailable,
          solarInterest: calculationInput.solarInterest,
          budget: calculationInput.budget,
          result: calculationResult as unknown as Prisma.InputJsonValue,
        },
      },
    },
  });

  const quotation = await prisma.quotation.upsert({
    where: { reference: "QUO-DEMO-001" },
    update: { customerId: demo.id },
    create: {
      reference: "QUO-DEMO-001",
      publicToken: "demo-quotation-token-do-not-use-in-production",
      enquiryId: enquiry.id,
      customerId: demo.id,
      title: "[DEMO] 8 kW hybrid solar proposal",
      status: "SENT",
      subtotal: 7950000,
      discount: 200000,
      taxRate: 0,
      taxAmount: 0,
      total: 7750000,
      validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      sentAt: new Date(),
      createdById: admin.id,
      paymentTerms: "50% deposit, 40% on delivery, 10% after commissioning. Final design follows site assessment.",
      notes: "Development sample quotation. Equipment brands and prices are placeholders.",
      items: {
        create: [
          { description: "8 kW hybrid inverter", category: "Inverter", quantity: 1, unitPrice: 3400000, total: 3400000, sortOrder: 0 },
          { description: "5 kWh lithium battery", category: "Battery", quantity: 2, unitPrice: 2600000, total: 5200000, sortOrder: 1 },
          { description: "550W solar panel", category: "Panel", quantity: 8, unitPrice: 165000, total: 1320000, sortOrder: 2 },
          { description: "Mounting, cabling and protection", category: "Accessories", quantity: 1, unitPrice: 650000, total: 650000, sortOrder: 3 },
          { description: "Installation, testing and commissioning", category: "Labour", quantity: 1, unitPrice: 350000, total: 350000, sortOrder: 4 },
        ],
      },
    },
  });

  const project = await prisma.project.upsert({
    where: { reference: "PRJ-DEMO-001" },
    update: {},
    create: {
      reference: "PRJ-DEMO-001",
      customerId: demo.id,
      title: "[DEMO] 8 kW hybrid residential installation",
      description: "Development sample project. Do not publish as a real installation.",
      capacityKw: 8,
      status: "INSTALLATION",
      progress: 55,
      address: "12 Demo Close, Lekki, Lagos",
      startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      managerId: admin.id,
      milestones: {
        create: [
          { name: "Site assessment", status: "COMPLETED", completedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), sortOrder: 0 },
          { name: "Procurement", status: "COMPLETED", completedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), sortOrder: 1 },
          { name: "Installation", status: "IN_PROGRESS", sortOrder: 2 },
          { name: "Testing and commissioning", status: "PENDING", sortOrder: 3 },
          { name: "Handover and documentation", status: "PENDING", sortOrder: 4 },
        ],
      },
    },
  });

  const invoice = await prisma.invoice.upsert({
    where: { number: "INV-DEMO-001" },
    update: {},
    create: {
      number: "INV-DEMO-001",
      customerId: demo.id,
      projectId: project.id,
      quotationId: quotation.id,
      status: "PARTIALLY_PAID",
      subtotal: 3875000,
      total: 3875000,
      amountPaid: 1000000,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      notes: "Development sample deposit invoice.",
      items: {
        create: [{ description: "Initial deposit (50%) — demo", quantity: 1, unitPrice: 3875000, total: 3875000 }],
      },
    },
  });

  await prisma.payment.upsert({
    where: { reference: "PAY-DEMO-001" },
    update: {},
    create: {
      reference: "PAY-DEMO-001",
      paystackReference: "demo_paystack_reference_do_not_use",
      customerId: demo.id,
      projectId: project.id,
      invoiceId: invoice.id,
      amount: 1000000,
      status: "SUCCESS",
      purpose: "DEPOSIT",
      channel: "demo",
      paidAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      metadata: { demo: true, note: "Seeded development payment. Not real revenue." },
    },
  });

  await prisma.supportTicket.upsert({
    where: { reference: "TKT-DEMO-001" },
    update: {},
    create: {
      reference: "TKT-DEMO-001",
      customerId: demo.id,
      projectId: project.id,
      category: "PERFORMANCE",
      subject: "[DEMO] Monitoring app shows a short battery runtime",
      description: "Development sample ticket for testing the support workflow.",
      status: "OPEN",
      priority: "MEDIUM",
    },
  });

  console.log("Seed complete");
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);
  console.log(`Customer demo: ${demoEmail} / ${demoPassword}`);
  console.log("Demo records are labelled DEMO and are safe to delete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
