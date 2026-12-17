-- Add product reviews so marketplace products can show a real rating.
ALTER TABLE "Review" ADD COLUMN "productId" TEXT;

CREATE INDEX "Review_productId_status_idx" ON "Review"("productId", "status");

ALTER TABLE "Review" ADD CONSTRAINT "Review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
