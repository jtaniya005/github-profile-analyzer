CREATE DATABASE IF NOT EXISTS `github_analyzer`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `github_analyzer`;

CREATE TABLE IF NOT EXISTS `github_profiles` (
  `id`               INT          AUTO_INCREMENT PRIMARY KEY,
  `username`         VARCHAR(100) NOT NULL,

  -- Basic profile info
  `name`             VARCHAR(200),
  `bio`              TEXT,
  `location`         VARCHAR(200),
  `company`          VARCHAR(200),
  `blog`             VARCHAR(300),
  `email`            VARCHAR(200),
  `avatar_url`       VARCHAR(500),
  `github_url`       VARCHAR(300),

  -- Core counts
  `public_repos`     INT          DEFAULT 0,
  `public_gists`     INT          DEFAULT 0,
  `followers`        INT          DEFAULT 0,
  `following`        INT          DEFAULT 0,

  -- Derived stats
  `total_stars`      INT          DEFAULT 0,
  `total_forks`      INT          DEFAULT 0,
  `total_watchers`   INT          DEFAULT 0,
  `original_repos`   INT          DEFAULT 0,
  `forked_repos`     INT          DEFAULT 0,

  -- Rich insights (JSON)
  `top_languages`    JSON,       
  `top_repos`        JSON,        

  -- Calculated fields
  `account_age_days` INT          DEFAULT 0,
  `activity_score`   INT          DEFAULT 0  COMMENT '0-100 heuristic score',

  -- Timestamps
  `account_created_at`  DATETIME,
  `profile_updated_at`  DATETIME,
  `analyzed_at`         DATETIME  DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME  DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY `uq_username`    (`username`),
  INDEX      `idx_activity`   (`activity_score` DESC),
  INDEX      `idx_stars`      (`total_stars`    DESC),
  INDEX      `idx_followers`  (`followers`      DESC),
  INDEX      `idx_analyzed`   (`analyzed_at`    DESC)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;