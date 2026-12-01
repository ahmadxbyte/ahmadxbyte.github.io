-- E-Management Money — MySQL Schema (Compatible with InfinityFree / MariaDB / MySQL 5.7+)
-- Sumber struktur: SCHEMAS di gas/Code.gs (19 tabel)
-- Aman dijalankan ulang (idempotent: CREATE TABLE IF NOT EXISTS)

SET NAMES utf8mb4;
SET time_zone = '+07:00';

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL DEFAULT '',
  `business_name` VARCHAR(191) NOT NULL DEFAULT '',
  `currency` VARCHAR(16) NOT NULL DEFAULT 'IDR',
  `password_hash` VARCHAR(255) NOT NULL DEFAULT '',
  `salt` VARCHAR(128) NOT NULL DEFAULT '',
  `drive_folder_id` VARCHAR(191) NOT NULL DEFAULT '',
  `avatar_url` TEXT NULL,
  `avatar_file_id` VARCHAR(191) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `tier` VARCHAR(32) NOT NULL DEFAULT 'small',
  `expires_at` VARCHAR(64) NOT NULL DEFAULT '',
  `license_code` VARCHAR(64) NOT NULL DEFAULT '',
  `referral_code` VARCHAR(64) NOT NULL DEFAULT '',
  `referred_by` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_email` (`email`),
  KEY `idx_users_referral_code` (`referral_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wallets` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(191) NOT NULL DEFAULT '',
  `type` VARCHAR(32) NOT NULL DEFAULT 'bank',
  `bank_name` VARCHAR(128) NOT NULL DEFAULT '',
  `initial_balance` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `account_number` VARCHAR(128) NOT NULL DEFAULT '',
  `notes` TEXT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_wallets_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `transactions` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `type` VARCHAR(32) NOT NULL DEFAULT 'expense',
  `date` VARCHAR(32) NOT NULL DEFAULT '',
  `category` VARCHAR(128) NOT NULL DEFAULT '',
  `wallet_id` VARCHAR(64) NOT NULL DEFAULT '',
  `target_wallet_id` VARCHAR(64) NOT NULL DEFAULT '',
  `payment_method` VARCHAR(64) NOT NULL DEFAULT '',
  `title` VARCHAR(255) NOT NULL DEFAULT '',
  `amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `status` VARCHAR(32) NOT NULL DEFAULT 'Lunas',
  `notes` TEXT NULL,
  `receipt_url` TEXT NULL,
  `receipt_name` VARCHAR(255) NOT NULL DEFAULT '',
  `receipt_uploaded_at` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_tx_user_date` (`user_id`, `date`),
  KEY `idx_tx_wallet` (`wallet_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `budgets` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `category` VARCHAR(128) NOT NULL DEFAULT '',
  `month` VARCHAR(16) NOT NULL DEFAULT '',
  `start_date` VARCHAR(32) NOT NULL DEFAULT '',
  `end_date` VARCHAR(32) NOT NULL DEFAULT '',
  `limit_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `notes` TEXT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_budgets_user_month` (`user_id`, `month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `goals` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL DEFAULT '',
  `target_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `current_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `target_date` VARCHAR(32) NOT NULL DEFAULT '',
  `wallet_id` VARCHAR(64) NOT NULL DEFAULT '',
  `notes` TEXT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_goals_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documents` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `doc_type` VARCHAR(64) NOT NULL DEFAULT '',
  `title` VARCHAR(255) NOT NULL DEFAULT '',
  `transaction_id` VARCHAR(64) NOT NULL DEFAULT '',
  `file_name` VARCHAR(255) NOT NULL DEFAULT '',
  `mime_type` VARCHAR(128) NOT NULL DEFAULT '',
  `drive_url` TEXT NULL,
  `drive_file_id` VARCHAR(191) NOT NULL DEFAULT '',
  `notes` TEXT NULL,
  `uploaded_by` VARCHAR(191) NOT NULL DEFAULT '',
  `uploaded_at` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_docs_user` (`user_id`),
  KEY `idx_docs_tx` (`transaction_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `assets` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `kind` VARCHAR(32) NOT NULL DEFAULT 'portfolio',
  `market` VARCHAR(32) NOT NULL DEFAULT 'idx',
  `symbol` VARCHAR(64) NOT NULL DEFAULT '',
  `name` VARCHAR(191) NOT NULL DEFAULT '',
  `qty` DECIMAL(24,8) NOT NULL DEFAULT 0.00000000,
  `buy_price` DECIMAL(18,4) NOT NULL DEFAULT 0.0000,
  `notes` TEXT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_assets_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` VARCHAR(64) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `owner_email` VARCHAR(191) NOT NULL DEFAULT '',
  `title` VARCHAR(255) NOT NULL DEFAULT '',
  `target_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `due_date` VARCHAR(32) NOT NULL DEFAULT '',
  `member_ids` TEXT NULL,
  `member_emails` TEXT NULL,
  `pending_removals` TEXT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'cicilan',
  `notes` TEXT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_subs_owner` (`owner_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subscription_invites` (
  `code` VARCHAR(64) NOT NULL,
  `subscription_id` VARCHAR(64) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'unused',
  `used_by_user_id` VARCHAR(64) NOT NULL DEFAULT '',
  `used_by_email` VARCHAR(191) NOT NULL DEFAULT '',
  `used_at` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`code`),
  KEY `idx_subinv_sub` (`subscription_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subscription_payments` (
  `id` VARCHAR(64) NOT NULL,
  `subscription_id` VARCHAR(64) NOT NULL,
  `payer_user_id` VARCHAR(64) NOT NULL,
  `payer_name` VARCHAR(191) NOT NULL DEFAULT '',
  `payer_email` VARCHAR(191) NOT NULL DEFAULT '',
  `amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `receipt_url` TEXT NULL,
  `receipt_name` VARCHAR(255) NOT NULL DEFAULT '',
  `receipt_file_id` VARCHAR(191) NOT NULL DEFAULT '',
  `notes` TEXT NULL,
  `paid_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_subpay_sub` (`subscription_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `subscription_id` VARCHAR(64) NOT NULL DEFAULT '',
  `title` VARCHAR(255) NOT NULL DEFAULT '',
  `body` TEXT NULL,
  `payer_name` VARCHAR(191) NOT NULL DEFAULT '',
  `payer_email` VARCHAR(191) NOT NULL DEFAULT '',
  `receipt_url` TEXT NULL,
  `receipt_file_id` VARCHAR(191) NOT NULL DEFAULT '',
  `read` VARCHAR(16) NOT NULL DEFAULT 'false',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_notif_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shared_goals` (
  `id` VARCHAR(64) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `owner_email` VARCHAR(191) NOT NULL DEFAULT '',
  `title` VARCHAR(255) NOT NULL DEFAULT '',
  `target_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `due_date` VARCHAR(32) NOT NULL DEFAULT '',
  `member_ids` TEXT NULL,
  `member_emails` TEXT NULL,
  `pending_removals` TEXT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'berjalan',
  `notes` TEXT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_sg_owner` (`owner_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shared_goal_invites` (
  `code` VARCHAR(64) NOT NULL,
  `subscription_id` VARCHAR(64) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'unused',
  `used_by_user_id` VARCHAR(64) NOT NULL DEFAULT '',
  `used_by_email` VARCHAR(191) NOT NULL DEFAULT '',
  `used_at` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`code`),
  KEY `idx_sginv_sub` (`subscription_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shared_goal_deposits` (
  `id` VARCHAR(64) NOT NULL,
  `subscription_id` VARCHAR(64) NOT NULL,
  `payer_user_id` VARCHAR(64) NOT NULL,
  `payer_name` VARCHAR(191) NOT NULL DEFAULT '',
  `payer_email` VARCHAR(191) NOT NULL DEFAULT '',
  `amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `receipt_url` TEXT NULL,
  `receipt_name` VARCHAR(255) NOT NULL DEFAULT '',
  `receipt_file_id` VARCHAR(191) NOT NULL DEFAULT '',
  `notes` TEXT NULL,
  `paid_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_sgdep_sub` (`subscription_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `licenses` (
  `code` VARCHAR(64) NOT NULL,
  `tier` VARCHAR(32) NOT NULL DEFAULT 'small',
  `duration_days` INT NOT NULL DEFAULT 360,
  `status` VARCHAR(32) NOT NULL DEFAULT 'unused',
  `used_by_email` VARCHAR(191) NOT NULL DEFAULT '',
  `used_at` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` VARCHAR(64) NOT NULL,
  `buyer_email` VARCHAR(191) NOT NULL DEFAULT '',
  `tier` VARCHAR(32) NOT NULL DEFAULT 'small',
  `amount` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `method` VARCHAR(64) NOT NULL DEFAULT '',
  `license_code` VARCHAR(64) NOT NULL DEFAULT '',
  `referral_discount_pct` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `referral_used_count` INT NOT NULL DEFAULT 0,
  `notes` TEXT NULL,
  `confirmed_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_pay_email` (`buyer_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referrals` (
  `id` VARCHAR(64) NOT NULL,
  `referrer_user_id` VARCHAR(64) NOT NULL,
  `referrer_email` VARCHAR(191) NOT NULL DEFAULT '',
  `referee_user_id` VARCHAR(64) NOT NULL DEFAULT '',
  `referee_email` VARCHAR(191) NOT NULL DEFAULT '',
  `referral_code` VARCHAR(64) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'pending',
  `discount_pct` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `qualified_at` VARCHAR(64) NOT NULL DEFAULT '',
  `used_payment_id` VARCHAR(64) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_ref_referrer` (`referrer_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `action` VARCHAR(64) NOT NULL DEFAULT '',
  `module` VARCHAR(64) NOT NULL DEFAULT '',
  `item_label` VARCHAR(255) NOT NULL DEFAULT '',
  `actor_email` VARCHAR(191) NOT NULL DEFAULT '',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_logs_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `support_messages` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL DEFAULT '',
  `user_name` VARCHAR(191) NOT NULL DEFAULT '',
  `user_tier` VARCHAR(32) NOT NULL DEFAULT 'small',
  `sender` VARCHAR(32) NOT NULL DEFAULT 'user',
  `topic` VARCHAR(191) NOT NULL DEFAULT '',
  `message` TEXT NULL,
  `attachment_url` TEXT NULL,
  `attachment_name` VARCHAR(255) NOT NULL DEFAULT '',
  `attachment_mime` VARCHAR(128) NOT NULL DEFAULT '',
  `attachment_file_id` VARCHAR(191) NOT NULL DEFAULT '',
  `read_by_admin` VARCHAR(16) NOT NULL DEFAULT 'false',
  `read_by_user` VARCHAR(16) NOT NULL DEFAULT 'true',
  `created_at` VARCHAR(64) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_sup_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
