ALTER TABLE `private_secrets`
    DROP COLUMN `encrypted_payload`,
    DROP COLUMN `iv`,
    DROP COLUMN `auth_tag`,
    DROP COLUMN `kdf_algorithm`,
    DROP COLUMN `kdf_salt`,
    DROP COLUMN `kdf_params`,
    DROP COLUMN `vault_version`;
