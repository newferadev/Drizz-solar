-- AlterEnum
ALTER TYPE "PaymentPurpose" ADD VALUE 'MARKETPLACE';

-- AlterTable
ALTER TABLE "MarketplaceOrder" ADD COLUMN "paymentReference" TEXT,
ADD COLUMN "paidAt" TIMESTAMP(3),
ADD COLUMN "invoiceId" TEXT,
ADD COLUMN "statusHistory" JSONB;

-- CreateIndex
CREATE UNIQUE INDEX "MarketplaceOrder_paymentReference_key" ON "MarketplaceOrder"("paymentReference");

-- CreateIndex
CREATE UNIQUE INDEX "MarketplaceOrder_invoiceId_key" ON "MarketplaceOrder"("invoiceId");

-- AddForeignKey
ALTER TABLE "MarketplaceOrder" ADD CONSTRAINT "MarketplaceOrder_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
