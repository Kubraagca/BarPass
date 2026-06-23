-- AlterTable
ALTER TABLE `company_secrets`
    ADD COLUMN `title` VARCHAR(191) NOT NULL DEFAULT 'Untitled Secret',
    ADD COLUMN `deleted_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `secret_access_logs`
    MODIFY `action` ENUM('CREATE', 'VIEW', 'COPY', 'AUTOFILL', 'UPDATE', 'DELETE', 'GRANT_PERMISSION', 'REVOKE_PERMISSION') NOT NULL;

-- CreateIndex
CREATE INDEX `company_secrets_company_id_deleted_at_idx` ON `company_secrets`(`company_id`, `deleted_at`);
