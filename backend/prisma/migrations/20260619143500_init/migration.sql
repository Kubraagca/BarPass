-- CreateTable
CREATE TABLE `companies` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `companies_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `company_encryption_keys` (
    `id` VARCHAR(191) NOT NULL,
    `company_id` VARCHAR(191) NOT NULL,
    `encrypted_key` LONGTEXT NOT NULL,
    `iv` VARCHAR(255) NOT NULL,
    `auth_tag` VARCHAR(255) NOT NULL,
    `algorithm` VARCHAR(50) NOT NULL DEFAULT 'AES-256-GCM',
    `key_version` INTEGER NOT NULL DEFAULT 1,
    `wrapped_by_master_key_version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `company_encryption_keys_company_id_key`(`company_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `company_id` VARCHAR(191) NULL,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `department` VARCHAR(100) NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'COMPANY_ADMIN', 'EMPLOYEE') NOT NULL DEFAULT 'EMPLOYEE',
    `status` ENUM('PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
    `must_change_password` BOOLEAN NOT NULL DEFAULT false,
    `approved_by_user_id` VARCHAR(191) NULL,
    `approved_at` DATETIME(3) NULL,
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `users_company_id_role_idx`(`company_id`, `role`),
    INDEX `users_company_id_status_idx`(`company_id`, `status`),
    UNIQUE INDEX `users_company_id_email_key`(`company_id`, `email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `company_secrets` (
    `id` VARCHAR(191) NOT NULL,
    `company_id` VARCHAR(191) NOT NULL,
    `created_by_user_id` VARCHAR(191) NOT NULL,
    `updated_by_user_id` VARCHAR(191) NULL,
    `encrypted_payload` LONGTEXT NOT NULL,
    `iv` VARCHAR(255) NOT NULL,
    `auth_tag` VARCHAR(255) NOT NULL,
    `key_version` INTEGER NOT NULL DEFAULT 1,
    `url` VARCHAR(2048) NULL,
    `domain` VARCHAR(255) NULL,
    `use_in_extension` BOOLEAN NOT NULL DEFAULT false,
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `company_secrets_company_id_domain_idx`(`company_id`, `domain`),
    INDEX `company_secrets_company_id_use_in_extension_idx`(`company_id`, `use_in_extension`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `company_secret_permissions` (
    `id` VARCHAR(191) NOT NULL,
    `company_secret_id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `granted_by_user_id` VARCHAR(191) NOT NULL,
    `updated_by_user_id` VARCHAR(191) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `granted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `company_secret_permissions_user_id_is_active_idx`(`user_id`, `is_active`),
    UNIQUE INDEX `company_secret_permissions_company_secret_id_user_id_key`(`company_secret_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `private_secrets` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `encrypted_payload` LONGTEXT NOT NULL,
    `iv` VARCHAR(255) NOT NULL,
    `auth_tag` VARCHAR(255) NOT NULL,
    `kdf_algorithm` ENUM('ARGON2ID', 'PBKDF2', 'SCRYPT') NOT NULL DEFAULT 'ARGON2ID',
    `kdf_salt` VARCHAR(255) NOT NULL,
    `kdf_params` JSON NULL,
    `vault_version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `private_secrets_user_id_updated_at_idx`(`user_id`, `updated_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `secret_access_logs` (
    `id` VARCHAR(191) NOT NULL,
    `company_id` VARCHAR(191) NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `company_secret_id` VARCHAR(191) NULL,
    `private_secret_id` VARCHAR(191) NULL,
    `secret_type` ENUM('COMPANY', 'PRIVATE') NOT NULL,
    `action` ENUM('VIEW', 'COPY', 'AUTOFILL', 'UPDATE', 'GRANT_PERMISSION', 'REVOKE_PERMISSION') NOT NULL,
    `platform` ENUM('MOBILE', 'ADMIN_PANEL', 'CHROME_EXTENSION', 'BACKEND_API', 'SYSTEM') NOT NULL,
    `ip_address` VARCHAR(64) NULL,
    `user_agent` VARCHAR(512) NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `secret_access_logs_company_id_created_at_idx`(`company_id`, `created_at`),
    INDEX `secret_access_logs_user_id_created_at_idx`(`user_id`, `created_at`),
    INDEX `secret_access_logs_company_secret_id_created_at_idx`(`company_secret_id`, `created_at`),
    INDEX `secret_access_logs_private_secret_id_created_at_idx`(`private_secret_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `company_encryption_keys` ADD CONSTRAINT `company_encryption_keys_company_id_fkey` FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_company_id_fkey` FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_approved_by_user_id_fkey` FOREIGN KEY (`approved_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secrets` ADD CONSTRAINT `company_secrets_company_id_fkey` FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secrets` ADD CONSTRAINT `company_secrets_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secrets` ADD CONSTRAINT `company_secrets_updated_by_user_id_fkey` FOREIGN KEY (`updated_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secret_permissions` ADD CONSTRAINT `company_secret_permissions_company_secret_id_fkey` FOREIGN KEY (`company_secret_id`) REFERENCES `company_secrets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secret_permissions` ADD CONSTRAINT `company_secret_permissions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secret_permissions` ADD CONSTRAINT `company_secret_permissions_granted_by_user_id_fkey` FOREIGN KEY (`granted_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_secret_permissions` ADD CONSTRAINT `company_secret_permissions_updated_by_user_id_fkey` FOREIGN KEY (`updated_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `private_secrets` ADD CONSTRAINT `private_secrets_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `secret_access_logs` ADD CONSTRAINT `secret_access_logs_company_id_fkey` FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `secret_access_logs` ADD CONSTRAINT `secret_access_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `secret_access_logs` ADD CONSTRAINT `secret_access_logs_company_secret_id_fkey` FOREIGN KEY (`company_secret_id`) REFERENCES `company_secrets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `secret_access_logs` ADD CONSTRAINT `secret_access_logs_private_secret_id_fkey` FOREIGN KEY (`private_secret_id`) REFERENCES `private_secrets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
