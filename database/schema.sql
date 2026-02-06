-- =====================================================
-- LoanBond MySQL Database Schema
-- =====================================================

-- Create database (run this separately if needed)
-- CREATE DATABASE loan_bond_db;
-- USE loan_bond_db;

-- =====================================================
-- USERS TABLE
-- Stores user credentials and wallet/mobile info
-- =====================================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mobile_number VARCHAR(10) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    wallet_address VARCHAR(42) NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    INDEX idx_mobile (mobile_number),
    INDEX idx_wallet (wallet_address)
);

-- =====================================================
-- BONDS TABLE
-- Stores loan bond records (synced with blockchain)
-- =====================================================
CREATE TABLE bonds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    blockchain_bond_id INT NOT NULL UNIQUE,
    
    -- Parties
    lender_id INT NOT NULL,
    borrower_id INT NOT NULL,
    
    -- Financial terms
    principal_amount DECIMAL(18, 2) NOT NULL,  -- In INR
    interest_rate DECIMAL(5, 2) NOT NULL,       -- Percentage (e.g., 5.25)
    interest_type ENUM('SIMPLE', 'COMPOUND') NOT NULL DEFAULT 'SIMPLE',
    compound_frequency INT NULL,                 -- Compounds per year
    
    -- Dates
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    
    -- Status
    status ENUM(
        'PENDING', 
        'ACTIVE', 
        'REPAY_PENDING', 
        'EXTEND_PENDING', 
        'EXTENDED', 
        'CLOSED', 
        'CANCELLED', 
        'EXPIRED'
    ) NOT NULL DEFAULT 'PENDING',
    
    extension_count INT DEFAULT 0,
    terms_description TEXT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (lender_id) REFERENCES users(id),
    FOREIGN KEY (borrower_id) REFERENCES users(id),
    
    INDEX idx_lender (lender_id),
    INDEX idx_borrower (borrower_id),
    INDEX idx_status (status),
    INDEX idx_blockchain_id (blockchain_bond_id)
);

-- =====================================================
-- USER_SESSIONS TABLE
-- For JWT token management and session tracking
-- =====================================================
CREATE TABLE user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_token (token_hash)
);

-- =====================================================
-- BOND_TRANSACTIONS TABLE
-- Audit log for all bond actions
-- =====================================================
CREATE TABLE bond_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bond_id INT NOT NULL,
    user_id INT NOT NULL,
    action ENUM(
        'CREATED', 
        'ACCEPTED', 
        'REJECTED', 
        'REPAYMENT_PROPOSED', 
        'REPAYMENT_CONFIRMED', 
        'REPAYMENT_DISPUTED',
        'EXTENSION_PROPOSED',
        'EXTENSION_CONFIRMED',
        'EXTENSION_REJECTED',
        'CANCELLED'
    ) NOT NULL,
    blockchain_tx_hash VARCHAR(66) NULL,
    metadata JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (bond_id) REFERENCES bonds(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_bond (bond_id),
    INDEX idx_user (user_id)
);

-- =====================================================
-- SAMPLE INSERT STATEMENTS
-- =====================================================

-- Insert sample user
-- INSERT INTO users (mobile_number, password_hash, full_name, wallet_address)
-- VALUES ('9876543210', '$2b$10$...', 'John Doe', '0x1234567890abcdef...');
