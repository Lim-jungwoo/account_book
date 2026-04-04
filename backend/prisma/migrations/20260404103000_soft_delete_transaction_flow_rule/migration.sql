-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "FlowRule" ADD COLUMN "deletedAt" TIMESTAMP(3);
