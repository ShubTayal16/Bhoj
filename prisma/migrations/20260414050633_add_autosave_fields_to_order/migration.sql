-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "autoSavedItems" JSONB,
ADD COLUMN     "lastAutoSavedAt" TIMESTAMP(3);
