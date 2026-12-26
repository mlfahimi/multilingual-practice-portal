CREATE TABLE IF NOT EXISTS accounts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(254) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    birth_date DATE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('patient', 'staff') NOT NULL DEFAULT 'patient',
    verified_at BIGINT UNSIGNED NULL,
    verification_digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
    verification_expires BIGINT UNSIGNED NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
    digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    account_id INT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    INDEX (expires_at),
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS slots (
    day DATE NOT NULL,
    minute SMALLINT UNSIGNED NOT NULL CHECK (minute <= 1410 AND MOD(minute, 30) = 0),
    account_id INT UNSIGNED NULL,
    reference CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
    PRIMARY KEY (day, minute),
    INDEX (account_id, day, minute),
    CHECK ((account_id IS NULL) = (reference IS NULL)),
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_attempts (
    bucket CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    window_start BIGINT UNSIGNED NOT NULL,
    hits INT UNSIGNED NOT NULL,
    INDEX (window_start)
) ENGINE=InnoDB;
