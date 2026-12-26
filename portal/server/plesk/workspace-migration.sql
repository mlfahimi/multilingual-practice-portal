CREATE TABLE IF NOT EXISTS login_circuit (
    bucket CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    failures TINYINT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    INDEX (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_resets (
    account_id INT UNSIGNED PRIMARY KEY,
    digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointment_cases (
    reference CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    account_id INT UNSIGNED NOT NULL,
    day DATE NOT NULL,
    minute SMALLINT UNSIGNED NOT NULL,
    topic VARCHAR(20) CHARACTER SET ascii NULL,
    note VARBINARY(6400) NULL,
    cancelled_at BIGINT UNSIGNED NULL,
    INDEX (account_id, day, minute),
    INDEX (day, minute),
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS case_messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    case_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    author_role ENUM('patient', 'staff') NOT NULL,
    body VARBINARY(16384) NULL,
    created_at BIGINT UNSIGNED NOT NULL,
    file_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
    file_name VARCHAR(120) NULL,
    file_type VARCHAR(30) CHARACTER SET ascii NULL,
    file_data MEDIUMBLOB NULL,
    INDEX (case_id, id),
    FOREIGN KEY (case_id) REFERENCES appointment_cases(reference) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO appointment_cases (reference,account_id,day,minute)
SELECT s.reference,s.account_id,s.day,s.minute FROM slots s
WHERE s.reference IS NOT NULL AND s.account_id IS NOT NULL
ON DUPLICATE KEY UPDATE cancelled_at=appointment_cases.cancelled_at;
