-- Melon Flap: Cloud Hop — Portable Relational Database Schema (v3.0)
-- Compatible with SQLite, PostgreSQL / Supabase, and MySQL / MariaDB
-- Preserves every completed game run and powers instant Top 100 rankings.

CREATE TABLE IF NOT EXISTS melon_flap_runs (
    run_uid      VARCHAR(64)  PRIMARY KEY,
    edit_token   VARCHAR(64)  NOT NULL,
    player_name  VARCHAR(14)  NOT NULL DEFAULT 'MELON_PRO',
    score        INTEGER      NOT NULL DEFAULT 0,
    level        INTEGER      NOT NULL DEFAULT 1,
    gates        INTEGER      NOT NULL DEFAULT 0,
    stars        INTEGER      NOT NULL DEFAULT 0,
    best_streak  INTEGER      NOT NULL DEFAULT 0,
    perfects     INTEGER      NOT NULL DEFAULT 0,
    victory      INTEGER      NOT NULL DEFAULT 0,
    device_type  VARCHAR(16)  NOT NULL DEFAULT 'desktop',
    created_at   VARCHAR(32)  NOT NULL,
    updated_at   VARCHAR(32)  NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_melon_flap_rank
    ON melon_flap_runs (score DESC, level DESC, gates DESC, created_at ASC);
