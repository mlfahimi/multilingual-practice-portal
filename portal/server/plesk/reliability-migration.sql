ALTER TABLE case_messages
    ADD COLUMN IF NOT EXISTS request_key CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NULL,
    ADD COLUMN IF NOT EXISTS request_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
    ADD UNIQUE INDEX IF NOT EXISTS case_message_request (case_id, author_role, request_key);

CREATE TABLE IF NOT EXISTS portal_events (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    logged_at BIGINT UNSIGNED NOT NULL,
    event_name VARCHAR(48) CHARACTER SET ascii NOT NULL,
    request_id CHAR(16) CHARACTER SET ascii NOT NULL,
    details TEXT NOT NULL
) ENGINE=InnoDB;
