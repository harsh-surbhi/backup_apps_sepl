-- Family Insurance Management Database Schema

-- Disable foreign key checks for safe drops
SET FOREIGN_KEY_CHECKS = 0;

-- Drop existing tables if they exist
DROP TABLE IF EXISTS payment_history;
DROP TABLE IF EXISTS insurance_policies;
DROP TABLE IF EXISTS policy_subcategories;
DROP TABLE IF EXISTS policy_categories;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS agencies;
DROP TABLE IF EXISTS insurers;
DROP TABLE IF EXISTS family_groups;
DROP TABLE IF EXISTS roles;

-- Drop existing views if they exist
DROP VIEW IF EXISTS v_active_policies;
DROP VIEW IF EXISTS v_upcoming_renewals;

-- Create roles table
CREATE TABLE roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create family_groups table
CREATE TABLE family_groups (
    id INT PRIMARY KEY AUTO_INCREMENT,
    family_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create insurers table
CREATE TABLE insurers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    website VARCHAR(255),
    phone VARCHAR(20),
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create agencies table
CREATE TABLE agencies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    agent_name VARCHAR(100),
    agent_country_code VARCHAR(10) DEFAULT 'IN',
    agent_number VARCHAR(30),
    agent_email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create policy_categories table
CREATE TABLE policy_categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create policy_subcategories table
CREATE TABLE policy_subcategories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES policy_categories(id) ON DELETE CASCADE,
    UNIQUE KEY unique_category_subcategory (category_id, name),
    INDEX idx_category (category_id)
);

-- Create users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender VARCHAR(20),
    role_id INT NOT NULL,
    family_group_id INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    must_reset_password BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id),
    FOREIGN KEY (family_group_id) REFERENCES family_groups(id),
    INDEX idx_email (email),
    INDEX idx_family_group (family_group_id),
    INDEX idx_role (role_id)
);

-- Create insurance_policies table
CREATE TABLE insurance_policies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    insurer_name VARCHAR(100) NOT NULL,
    policy_type VARCHAR(50) NOT NULL,
    sub_category VARCHAR(100),
    agency_name VARCHAR(100),
    agent_name VARCHAR(100),
    agent_country_code VARCHAR(10),
    agent_number VARCHAR(30),
    agent_email VARCHAR(100),
    policy_holder_name VARCHAR(100),
    date_of_birth DATE,
    gender VARCHAR(20),
    nominee_name VARCHAR(100),
    relationship_with_nominee VARCHAR(100),
    policy_status VARCHAR(50),
    payment_method VARCHAR(50),
    documents VARCHAR(255),
    policy_number VARCHAR(100) NOT NULL UNIQUE,
    sum_insured DECIMAL(15, 2) NOT NULL,
    premium_amount DECIMAL(10, 2) NOT NULL,
    premium_frequency ENUM('monthly', 'quarterly', 'yearly') NOT NULL,
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_policy_type (policy_type),
    INDEX idx_expiry_date (expiry_date)
);


-- Create payment_history table
CREATE TABLE payment_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    policy_id INT NOT NULL,
    policy_source ENUM('regular') DEFAULT 'regular',
    amount DECIMAL(10, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_mode ENUM('cash', 'credit_card', 'debit_card', 'upi', 'net_banking', 'cheque') NOT NULL,
    payment_type ENUM('pay', 'received', 'bonus') DEFAULT 'pay',
    transaction_id VARCHAR(100),
    account_number VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_policy (policy_id),
    INDEX idx_payment_date (payment_date),
    INDEX idx_policy_source (policy_source),
    INDEX idx_payment_type (payment_type)
);

-- Insert default roles
INSERT INTO roles (role_name, description) VALUES
('admin', 'Head of Family - Full access to all features'),
('user', 'Family Member - Limited access to own policies only');

-- Insert policy categories and subcategories
INSERT INTO policy_categories (name, description) VALUES
('Life Insurance', 'Life insurance and protection plans'),
('Health Insurance', 'Health and medical coverage'),
('Property & Asset Insurance', 'Property, home, and asset protection'),
('Business/Commercial Insurance', 'Business and commercial coverage'),
('Agriculture Insurance', 'Agricultural and crop insurance'),
('Miscellaneous Personal Insurance', 'Personal miscellaneous insurance');

-- Insert Life Insurance subcategories
INSERT INTO policy_subcategories (category_id, name, description) VALUES
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Term Life', 'Pure life protection for a fixed term'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Whole Life', 'Lifelong coverage with cash value'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Endowment', 'Investment-linked life insurance'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Money Back', 'Returns money at specific intervals'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'ULIP', 'Unit Linked Insurance Plan'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Retirement/Pension', 'Retirement and pension plans'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Child Plans', 'Education and child protection plans'),
((SELECT id FROM policy_categories WHERE name = 'Life Insurance'), 'Guaranteed Return Plans', 'Plans with guaranteed returns');

-- Insert Health Insurance subcategories
INSERT INTO policy_subcategories (category_id, name, description) VALUES
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Individual Health', 'Health coverage for individuals'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Family Floater', 'Family-wide health coverage'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Senior Citizen', 'Coverage for senior citizens'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Critical Illness', 'Critical illness protection'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Top-Up & Super Top-Up', 'Additional coverage on top of base plan'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Personal Accident', 'Personal accident and injury coverage'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Maternity', 'Maternity and childbirth coverage'),
((SELECT id FROM policy_categories WHERE name = 'Health Insurance'), 'Group Health', 'Group health insurance plans');


-- Insert Property & Asset Insurance subcategories
INSERT INTO policy_subcategories (category_id, name, description) VALUES
((SELECT id FROM policy_categories WHERE name = 'Property & Asset Insurance'), 'Home Insurance', 'Home and residential property coverage'),
((SELECT id FROM policy_categories WHERE name = 'Property & Asset Insurance'), 'Fire Insurance', 'Fire and natural calamity coverage'),
((SELECT id FROM policy_categories WHERE name = 'Property & Asset Insurance'), 'Burglary/Theft Insurance', 'Theft and burglary protection'),
((SELECT id FROM policy_categories WHERE name = 'Property & Asset Insurance'), 'Shop Insurance', 'Retail shop and business property'),
((SELECT id FROM policy_categories WHERE name = 'Property & Asset Insurance'), 'Office/Commercial Property', 'Commercial property coverage'),
((SELECT id FROM policy_categories WHERE name = 'Property & Asset Insurance'), 'Electronics/Gadget Insurance', 'Electronic devices and gadgets coverage');

-- Insert Business/Commercial Insurance subcategories
INSERT INTO policy_subcategories (category_id, name, description) VALUES
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Marine Insurance', 'Marine cargo and vessel insurance'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'General Liability', 'General business liability coverage'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Professional Indemnity', 'Professional liability insurance'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'D&O', 'Directors and Officers liability'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Cyber Insurance', 'Cyber risk and data protection'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Workmen Compensation', 'Employee compensation insurance'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Contractor\'s All Risk', 'Contractor all-risk coverage'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Machinery Breakdown', 'Machinery breakdown protection'),
((SELECT id FROM policy_categories WHERE name = 'Business/Commercial Insurance'), 'Business Interruption', 'Business interruption insurance');

-- Insert Agriculture Insurance subcategories
INSERT INTO policy_subcategories (category_id, name, description) VALUES
((SELECT id FROM policy_categories WHERE name = 'Agriculture Insurance'), 'Crop Insurance', 'Crop damage and loss protection'),
((SELECT id FROM policy_categories WHERE name = 'Agriculture Insurance'), 'Cattle/Livestock Insurance', 'Livestock and cattle coverage'),
((SELECT id FROM policy_categories WHERE name = 'Agriculture Insurance'), 'Tractor Insurance', 'Tractor and farm equipment insurance');

-- Insert Miscellaneous Personal Insurance subcategories
INSERT INTO policy_subcategories (category_id, name, description) VALUES
((SELECT id FROM policy_categories WHERE name = 'Miscellaneous Personal Insurance'), 'Household Contents', 'Household items and contents coverage'),
((SELECT id FROM policy_categories WHERE name = 'Miscellaneous Personal Insurance'), 'Jewelry Insurance', 'Jewelry and valuables protection'),
((SELECT id FROM policy_categories WHERE name = 'Miscellaneous Personal Insurance'), 'Wedding Insurance', 'Wedding event protection'),
((SELECT id FROM policy_categories WHERE name = 'Miscellaneous Personal Insurance'), 'Event Insurance', 'Event cancellation and liability'),
((SELECT id FROM policy_categories WHERE name = 'Miscellaneous Personal Insurance'), 'Pet Insurance', 'Pet health and care insurance');

-- Insert sample family group
INSERT INTO family_groups (family_name) VALUES
('Smith Family');

-- Insert sample insurers
INSERT INTO insurers (name, website, phone, email) VALUES
('Life Insurance Corp', 'https://www.lifeinsurance.com', '1-800-123-4567', 'support@lifeinsurance.com'),
('Health Plus Insurance', 'https://www.healthplus.com', '1-800-234-5678', 'contact@healthplus.com'),
('Safe Home Insurance', 'https://www.safehome.com', '1-800-456-7890', 'help@safehome.com'),
('Term Life Pro', 'https://www.termlifepro.com', '1-800-567-8901', 'service@termlifepro.com');

-- Insert sample users (password for all: password123)
-- Password hash generated using: bcrypt.hash('password123', 10)
INSERT INTO users (email, password, full_name, first_name, last_name, phone, role_id, family_group_id, is_active) VALUES
('john.smith@email.com', '$2b$10$Zk5obqfNDcoFtnk1ERemlOgV6nkfN/Wf4MeEC9IHTVBIjDaawW0WC', 'John Smith', 'John', 'Smith', '555-0101', 1, 1, TRUE),
('jane.smith@email.com', '$2b$10$9lXiOYoliCKCqGAbSqG5TOOkHWqF2CiGifoQzVAP76LvsehIuFAIK', 'Jane Smith', 'Jane', 'Smith', '555-0102', 2, 1, TRUE),
('mike.smith@email.com', '$2b$10$t2yljdwD5/NnyYTGbbx2yeORhwkEzy6wf7tX62e.MWB3DdSaA/vqK', 'Mike Smith', 'Mike', 'Smith', '555-0103', 2, 1, TRUE),
('sarah.smith@email.com', '$2b$10$cI3pYmmvngUYvWcXOgXb8uA/7nFY6GwvDIAPwBiSIfHEvhjZRf7RS', 'Sarah Smith', 'Sarah', 'Smith', '555-0104', 2, 1, TRUE);

-- Note: Replace the password hashes above with actual bcrypt hashes
-- You can generate them by running: node -e "const bcrypt = require('bcrypt'); bcrypt.hash('password123', 10, (err, hash) => console.log(hash));"

-- Insert sample insurance policies
INSERT INTO insurance_policies (user_id, insurer_name, policy_type, policy_number, sum_insured, premium_amount, premium_frequency, start_date, expiry_date) VALUES
-- John's policies (Admin)
(1, 'Life Insurance Corp', 'Life', 'LIFE-2024-001', 1000000.00, 5000.00, 'yearly', '2024-01-01', '2034-01-01'),
(1, 'Health Plus Insurance', 'Health', 'HEALTH-2024-001', 500000.00, 1500.00, 'yearly', '2024-01-15', '2025-01-15'),

-- Jane's policies
(2, 'Health Plus Insurance', 'Health', 'HEALTH-2024-002', 500000.00, 1600.00, 'yearly', '2024-01-15', '2025-01-15'),
(2, 'Term Life Pro', 'Term', 'TERM-2024-001', 750000.00, 800.00, 'monthly', '2024-03-01', '2029-03-01'),

-- Mike's policies
(3, 'Health Plus Insurance', 'Health', 'HEALTH-2024-003', 300000.00, 1200.00, 'yearly', '2024-02-01', '2025-02-01'),

-- Sarah's policies
(4, 'Health Plus Insurance', 'Health', 'HEALTH-2024-004', 400000.00, 1400.00, 'yearly', '2024-01-20', '2025-01-20'),
(4, 'Life Insurance Corp', 'Life', 'LIFE-2024-002', 500000.00, 2500.00, 'yearly', '2024-05-01', '2034-05-01'),
(4, 'Safe Home Insurance', 'Home', 'HOME-2024-001', 800000.00, 2000.00, 'yearly', '2024-03-15', '2025-03-15');

-- Insert sample payment history
INSERT INTO payment_history (policy_id, amount, payment_date, payment_mode, transaction_id, notes) VALUES
-- John's payments
(1, 5000.00, '2024-01-01', 'net_banking', 'TXN-2024-001', 'Annual premium payment'),
(2, 1500.00, '2024-01-15', 'credit_card', 'TXN-2024-002', 'Annual health insurance'),
-- (removed motor payment)

-- Jane's payments
(4, 1600.00, '2024-01-15', 'debit_card', 'TXN-2024-004', 'Health insurance payment'),
(5, 800.00, '2024-03-01', 'upi', 'TXN-2024-005', 'Monthly term insurance'),
(5, 800.00, '2024-04-01', 'upi', 'TXN-2024-006', 'Monthly term insurance'),
(5, 800.00, '2024-05-01', 'upi', 'TXN-2024-007', 'Monthly term insurance'),

-- Mike's payments
-- (removed motor payment)
(7, 1200.00, '2024-02-01', 'credit_card', 'TXN-2024-009', 'Health coverage'),

-- Sarah's payments
(8, 1400.00, '2024-01-20', 'upi', 'TXN-2024-010', 'Health premium'),
(9, 2500.00, '2024-05-01', 'cheque', 'CHQ-2024-001', 'Life insurance annual'),
(10, 2000.00, '2024-03-15', 'net_banking', 'TXN-2024-011', 'Home insurance');

-- Create views for common queries

-- View for active policies with member details
CREATE VIEW v_active_policies AS
SELECT 
    p.id,
    p.policy_number,
    p.policy_type,
    p.sum_insured,
    p.premium_amount,
    p.premium_frequency,
    p.start_date,
    p.expiry_date,
    u.first_name,
    u.last_name,
    u.email,
    p.insurer_name,
    fg.family_name,
    DATEDIFF(p.expiry_date, CURDATE()) AS days_to_expiry
FROM insurance_policies p
JOIN users u ON p.user_id = u.id
JOIN family_groups fg ON u.family_group_id = fg.id
WHERE u.is_active = TRUE
ORDER BY p.expiry_date;

-- View for upcoming renewals (next 60 days)
CREATE VIEW v_upcoming_renewals AS
SELECT 
    p.id,
    p.policy_number,
    p.policy_type,
    p.expiry_date,
    u.first_name,
    u.last_name,
    u.email,
    p.insurer_name,
    DATEDIFF(p.expiry_date, CURDATE()) AS days_remaining
FROM insurance_policies p
JOIN users u ON p.user_id = u.id
WHERE u.is_active = TRUE
AND p.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)
ORDER BY p.expiry_date;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;
