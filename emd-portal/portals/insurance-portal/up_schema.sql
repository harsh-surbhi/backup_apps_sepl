-- Dummy seed data for UP scheme
-- Run against existing family_insurance_db to add sample family, users, policies, and payments
USE family_insurance_db;

-- Family group
INSERT INTO family_groups (family_name)
SELECT 'UP Family'
WHERE NOT EXISTS (SELECT 1 FROM family_groups WHERE family_name = 'UP Family');

-- Insurers
INSERT INTO insurers (name, website, phone, email)
SELECT 'UP Life Care', 'https://uplifecare.example.com', '+91-98765-10010', 'support@uplifecare.example.com'
WHERE NOT EXISTS (SELECT 1 FROM insurers WHERE name = 'UP Life Care');

INSERT INTO insurers (name, website, phone, email)
SELECT 'UP Health Shield', 'https://uphealthshield.example.com', '+91-98765-10020', 'contact@uphealthshield.example.com'
WHERE NOT EXISTS (SELECT 1 FROM insurers WHERE name = 'UP Health Shield');

INSERT INTO insurers (name, website, phone, email)
SELECT 'UP Motor Secure', 'https://upmotorsecure.example.com', '+91-98765-10030', 'info@upmotorsecure.example.com'
WHERE NOT EXISTS (SELECT 1 FROM insurers WHERE name = 'UP Motor Secure');

-- Users (password hash = bcrypt hash of "password123")
INSERT INTO users (email, password, first_name, last_name, phone, role_id, family_group_id, is_active, must_reset_password)
SELECT 'upadmin@example.com', '$2b$10$Zk5obqfNDcoFtnk1ERemlOgV6nkfN/Wf4MeEC9IHTVBIjDaawW0WC', 'Uma', 'Pandey', '+91-9876500010',
       (SELECT id FROM roles WHERE role_name = 'admin'),
       (SELECT id FROM family_groups WHERE family_name = 'UP Family'),
       TRUE, FALSE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'upadmin@example.com');

INSERT INTO users (email, password, first_name, last_name, phone, role_id, family_group_id, is_active, must_reset_password)
SELECT 'umesh@example.com', '$2b$10$9lXiOYoliCKCqGAbSqG5TOOkHWqF2CiGifoQzVAP76LvsehIuFAIK', 'Umesh', 'Pandey', '+91-9876500011',
       (SELECT id FROM roles WHERE role_name = 'user'),
       (SELECT id FROM family_groups WHERE family_name = 'UP Family'),
       TRUE, FALSE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'umesh@example.com');

INSERT INTO users (email, password, first_name, last_name, phone, role_id, family_group_id, is_active, must_reset_password)
SELECT 'uma@example.com', '$2b$10$t2yljdwD5/NnyYTGbbx2yeORhwkEzy6wf7tX62e.MWB3DdSaA/vqK', 'Uma', 'Rai', '+91-9876500012',
       (SELECT id FROM roles WHERE role_name = 'user'),
       (SELECT id FROM family_groups WHERE family_name = 'UP Family'),
       TRUE, FALSE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'uma@example.com');

INSERT INTO users (email, password, first_name, last_name, phone, role_id, family_group_id, is_active, must_reset_password)
SELECT 'urvi@example.com', '$2b$10$cI3pYmmvngUYvWcXOgXb8uA/7nFY6GwvDIAPwBiSIfHEvhjZRf7RS', 'Urvi', 'Sharma', '+91-9876500013',
       (SELECT id FROM roles WHERE role_name = 'user'),
       (SELECT id FROM family_groups WHERE family_name = 'UP Family'),
       TRUE, FALSE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'urvi@example.com');

-- Regular insurance policies
INSERT INTO insurance_policies (
    user_id, insurer_name, policy_type, sub_category, agency_name, agent_name,
    agent_country_code, agent_number, agent_email, policy_holder_name,
    date_of_birth, gender, nominee_name, relationship_with_nominee,
    policy_status, payment_method, documents, policy_number,
    sum_insured, premium_amount, premium_frequency, start_date, expiry_date
)
SELECT
    (SELECT id FROM users WHERE email = 'upadmin@example.com'), 'UP Life Care', 'Life', 'Term Life', 'Shakti Agency', 'Rohit Verma',
    '+91', '9876500101', 'rohit.verma@shaktiagency.example.com', 'Uma Pandey',
    '1980-05-12', 'female', 'Umesh Pandey', 'Spouse',
    'active', 'net_banking', NULL, 'UP-LIFE-001',
    1200000.00, 9500.00, 'yearly', '2025-04-01', '2035-04-01'
WHERE NOT EXISTS (SELECT 1 FROM insurance_policies WHERE policy_number = 'UP-LIFE-001');

INSERT INTO insurance_policies (
    user_id, insurer_name, policy_type, sub_category, agency_name, agent_name,
    agent_country_code, agent_number, agent_email, policy_holder_name,
    date_of_birth, gender, nominee_name, relationship_with_nominee,
    policy_status, payment_method, documents, policy_number,
    sum_insured, premium_amount, premium_frequency, start_date, expiry_date
)
SELECT
    (SELECT id FROM users WHERE email = 'umesh@example.com'), 'UP Health Shield', 'Health', 'Family Floater', 'Nirmal Associates', 'Anita Joshi',
    '+91', '9876500102', 'anita.joshi@nirmalassociates.example.com', 'Umesh Pandey',
    '1982-09-22', 'male', 'Uma Pandey', 'Spouse',
    'active', 'upi', NULL, 'UP-HEALTH-001',
    700000.00, 1800.00, 'monthly', '2025-02-01', '2026-02-01'
WHERE NOT EXISTS (SELECT 1 FROM insurance_policies WHERE policy_number = 'UP-HEALTH-001');

INSERT INTO insurance_policies (
    user_id, insurer_name, policy_type, sub_category, agency_name, agent_name,
    agent_country_code, agent_number, agent_email, policy_holder_name,
    date_of_birth, gender, nominee_name, relationship_with_nominee,
    policy_status, payment_method, documents, policy_number,
    sum_insured, premium_amount, premium_frequency, start_date, expiry_date
)
SELECT
    (SELECT id FROM users WHERE email = 'urvi@example.com'), 'UP Life Care', 'Property', 'Home Insurance', 'SecureHome Partners', 'Karan Singh',
    '+91', '9876500103', 'karan.singh@securehome.example.com', 'Urvi Sharma',
    '1990-11-10', 'female', 'Uma Rai', 'Sister',
    'active', 'credit_card', NULL, 'UP-HOME-001',
    1500000.00, 4200.00, 'yearly', '2025-01-10', '2026-01-10'
WHERE NOT EXISTS (SELECT 1 FROM insurance_policies WHERE policy_number = 'UP-HOME-001');

-- Motor insurance policy
INSERT INTO motor_insurance_policies (
    user_id, policy_number, insurer_name, agency_name, policy_holder_name,
    vehicle_make, vehicle_model, registration_number, chassis_number, engine_number,
    manufacture_year, registration_date, insurable_value, own_damage_cover, third_party_cover,
    premium_amount, premium_frequency, sub_category, start_date, end_date,
    payment_method, contact_number, documents
)
SELECT
    (SELECT id FROM users WHERE email = 'uma@example.com'), 'UP-MOTOR-001', 'UP Motor Secure', 'SpeedServe Agency', 'Uma Rai',
    'Maruti', 'Swift DZire', 'UP01AB1234', 'UPCHASSIS001', 'UPENGINE001',
    2022, '2025-03-01', 550000.00, 'Comprehensive', 'Third-Party + Own Damage',
    7800.00, 'yearly', 'Car Insurance', '2025-03-01', '2026-03-01',
    'net_banking', '+91-9876500012', NULL
WHERE NOT EXISTS (SELECT 1 FROM motor_insurance_policies WHERE policy_number = 'UP-MOTOR-001');

-- Payment history linked to the new policies
INSERT INTO payment_history (policy_id, policy_source, amount, payment_date, payment_mode, transaction_id, notes)
SELECT p.id, 'regular', 9500.00, '2025-04-01', 'net_banking', 'UP-TXN-001', 'Annual premium for UP-LIFE-001'
FROM insurance_policies p
WHERE p.policy_number = 'UP-LIFE-001'
  AND NOT EXISTS (SELECT 1 FROM payment_history WHERE transaction_id = 'UP-TXN-001');

INSERT INTO payment_history (policy_id, policy_source, amount, payment_date, payment_mode, transaction_id, notes)
SELECT p.id, 'regular', 1800.00, '2025-02-01', 'upi', 'UP-TXN-002', 'First monthly premium for UP-HEALTH-001'
FROM insurance_policies p
WHERE p.policy_number = 'UP-HEALTH-001'
  AND NOT EXISTS (SELECT 1 FROM payment_history WHERE transaction_id = 'UP-TXN-002');

INSERT INTO payment_history (policy_id, policy_source, amount, payment_date, payment_mode, transaction_id, notes)
SELECT p.id, 'regular', 1800.00, '2025-03-01', 'upi', 'UP-TXN-003', 'Second monthly premium for UP-HEALTH-001'
FROM insurance_policies p
WHERE p.policy_number = 'UP-HEALTH-001'
  AND NOT EXISTS (SELECT 1 FROM payment_history WHERE transaction_id = 'UP-TXN-003');

INSERT INTO payment_history (policy_id, policy_source, amount, payment_date, payment_mode, transaction_id, notes)
SELECT p.id, 'regular', 4200.00, '2025-01-10', 'credit_card', 'UP-TXN-004', 'Annual premium for UP-HOME-001'
FROM insurance_policies p
WHERE p.policy_number = 'UP-HOME-001'
  AND NOT EXISTS (SELECT 1 FROM payment_history WHERE transaction_id = 'UP-TXN-004');

INSERT INTO payment_history (policy_id, policy_source, amount, payment_date, payment_mode, transaction_id, notes)
SELECT p.id, 'motor', 7800.00, '2025-03-01', 'net_banking', 'UP-TXN-005', 'Motor premium for UP-MOTOR-001'
FROM motor_insurance_policies p
WHERE p.policy_number = 'UP-MOTOR-001'
  AND NOT EXISTS (SELECT 1 FROM payment_history WHERE transaction_id = 'UP-TXN-005');
