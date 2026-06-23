CREATE TABLE `notification_devices` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `token` VARCHAR(512) NOT NULL,
    `platform` ENUM('ANDROID', 'IOS') NOT NULL,
    `device_name` VARCHAR(191) NULL,
    `app_version` VARCHAR(50) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_seen_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notification_devices_token_key`(`token`),
    INDEX `notification_devices_user_id_is_active_idx`(`user_id`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `notification_deliveries` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `company_id` VARCHAR(191) NULL,
    `device_id` VARCHAR(191) NULL,
    `type` ENUM(
        'USER_APPROVED',
        'COMPANY_SECRET_UPDATED',
        'COMPANY_SECRET_PERMISSION_GRANTED',
        'COMPANY_SECRET_PERMISSION_REVOKED',
        'TEST'
    ) NOT NULL,
    `provider` ENUM('MOCK', 'FCM') NOT NULL DEFAULT 'MOCK',
    `status` ENUM('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `title` VARCHAR(191) NOT NULL,
    `body` VARCHAR(512) NOT NULL,
    `data` JSON NULL,
    `provider_response` JSON NULL,
    `failure_reason` VARCHAR(512) NULL,
    `sent_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `notification_deliveries_user_id_created_at_idx`(`user_id`, `created_at`),
    INDEX `notification_deliveries_company_id_created_at_idx`(`company_id`, `created_at`),
    INDEX `notification_deliveries_device_id_created_at_idx`(`device_id`, `created_at`),
    INDEX `notification_deliveries_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `notification_devices`
    ADD CONSTRAINT `notification_devices_user_id_fkey`
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `notification_deliveries`
    ADD CONSTRAINT `notification_deliveries_user_id_fkey`
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `notification_deliveries`
    ADD CONSTRAINT `notification_deliveries_company_id_fkey`
    FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `notification_deliveries`
    ADD CONSTRAINT `notification_deliveries_device_id_fkey`
    FOREIGN KEY (`device_id`) REFERENCES `notification_devices`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
