ALTER TABLE `secret_access_logs`
    MODIFY `action` ENUM(
        'CREATE',
        'VIEW',
        'COPY',
        'AUTOFILL',
        'UPDATE',
        'DELETE',
        'GRANT_PERMISSION',
        'REVOKE_PERMISSION',
        'RESET_VAULT'
    ) NOT NULL;

ALTER TABLE `private_secrets`
    ADD COLUMN `title` VARCHAR(191) NOT NULL DEFAULT '',
    ADD COLUMN `domain` VARCHAR(255) NULL,
    ADD COLUMN `url` VARCHAR(2048) NULL,
    ADD COLUMN `encrypted_username` LONGTEXT NOT NULL,
    ADD COLUMN `encrypted_password` LONGTEXT NOT NULL,
    ADD COLUMN `encrypted_notes` LONGTEXT NULL,
    ADD COLUMN `use_in_extension` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `version` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `deleted_at` DATETIME(3) NULL;

CREATE TABLE `personal_vaults` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `salt` VARCHAR(255) NOT NULL,
    `kdf_algorithm` ENUM('ARGON2ID', 'PBKDF2', 'SCRYPT') NOT NULL DEFAULT 'ARGON2ID',
    `kdf_params` JSON NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `personal_vaults_user_id_key`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `private_secrets_user_id_deleted_at_idx` ON `private_secrets`(`user_id`, `deleted_at`);

ALTER TABLE `personal_vaults`
    ADD CONSTRAINT `personal_vaults_user_id_fkey`
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
