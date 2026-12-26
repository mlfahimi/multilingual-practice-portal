CREATE TABLE IF NOT EXISTS portal_notifications (
    message_id BIGINT UNSIGNED PRIMARY KEY,
    next_attempt_at BIGINT UNSIGNED NOT NULL,
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    finished_at BIGINT UNSIGNED NULL,
    result ENUM('sent', 'skipped', 'failed') NULL,
    INDEX (finished_at, next_attempt_at, message_id),
    FOREIGN KEY (message_id) REFERENCES case_messages(id) ON DELETE CASCADE
) ENGINE=InnoDB;
