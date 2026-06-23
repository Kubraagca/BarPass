CREATE TABLE `company_secret_department_permissions` (
    `id` VARCHAR(191) NOT NULL,
    `company_secret_id` VARCHAR(191) NOT NULL,
    `department_id` VARCHAR(191) NOT NULL,
    `granted_by_user_id` VARCHAR(191) NOT NULL,
    `updated_by_user_id` VARCHAR(191) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `granted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `csdp_secret_department_uq`(`company_secret_id`, `department_id`),
    INDEX `csdp_department_active_idx`(`department_id`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `company_secret_department_permissions`
ADD CONSTRAINT `company_secret_department_permissions_company_secret_id_fkey`
FOREIGN KEY (`company_secret_id`) REFERENCES `company_secrets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `company_secret_department_permissions`
ADD CONSTRAINT `company_secret_department_permissions_department_id_fkey`
FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `company_secret_department_permissions`
ADD CONSTRAINT `company_secret_department_permissions_granted_by_user_id_fkey`
FOREIGN KEY (`granted_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `company_secret_department_permissions`
ADD CONSTRAINT `company_secret_department_permissions_updated_by_user_id_fkey`
FOREIGN KEY (`updated_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
