-- ============================================================
-- Portfolio database schema (MySQL 8)
-- Hibernate creates this table automatically when DDL_AUTO=update.
-- Run this script yourself when the prod profile is active (ddl-auto=validate).
-- ============================================================

-- Site settings read by GET /api/settings/{key}, e.g. hero_image_url for the home page
CREATE TABLE IF NOT EXISTS system_setting (
    setting_key   VARCHAR(255) NOT NULL PRIMARY KEY,
    setting_value VARCHAR(255)
);
