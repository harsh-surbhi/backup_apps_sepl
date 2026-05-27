-- MySQL dump 10.13  Distrib 8.0.44, for Linux (x86_64)
--
-- Host: localhost    Database: family_insurance_db
-- ------------------------------------------------------
-- Server version	8.0.44-0ubuntu0.22.04.2

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `family_groups`
--

DROP TABLE IF EXISTS `family_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `family_groups` (
  `id` int NOT NULL AUTO_INCREMENT,
  `family_name` varchar(100) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `family_groups`
--

LOCK TABLES `family_groups` WRITE;
/*!40000 ALTER TABLE `family_groups` DISABLE KEYS */;
INSERT INTO `family_groups` VALUES (1,'Smith Family','2025-12-24 07:10:01','2025-12-24 07:10:01'),(2,'UP Family','2025-12-24 07:10:07','2025-12-24 07:10:07');
/*!40000 ALTER TABLE `family_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `insurance_policies`
--

DROP TABLE IF EXISTS `insurance_policies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `insurance_policies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `insurer_name` varchar(100) NOT NULL,
  `policy_type` varchar(50) NOT NULL,
  `sub_category` varchar(100) DEFAULT NULL,
  `agency_name` varchar(100) DEFAULT NULL,
  `agent_name` varchar(100) DEFAULT NULL,
  `agent_country_code` varchar(10) DEFAULT NULL,
  `agent_number` varchar(30) DEFAULT NULL,
  `agent_email` varchar(100) DEFAULT NULL,
  `policy_holder_name` varchar(100) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `nominee_name` varchar(100) DEFAULT NULL,
  `relationship_with_nominee` varchar(100) DEFAULT NULL,
  `policy_status` varchar(50) DEFAULT NULL,
  `payment_method` varchar(50) DEFAULT NULL,
  `documents` varchar(255) DEFAULT NULL,
  `policy_number` varchar(100) NOT NULL,
  `sum_insured` decimal(15,2) NOT NULL,
  `premium_amount` decimal(10,2) NOT NULL,
  `premium_frequency` enum('monthly','quarterly','yearly') NOT NULL,
  `start_date` date NOT NULL,
  `expiry_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `policy_number` (`policy_number`),
  KEY `idx_user` (`user_id`),
  KEY `idx_policy_type` (`policy_type`),
  KEY `idx_expiry_date` (`expiry_date`),
  CONSTRAINT `insurance_policies_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `insurance_policies`
--

LOCK TABLES `insurance_policies` WRITE;
/*!40000 ALTER TABLE `insurance_policies` DISABLE KEYS */;
INSERT INTO `insurance_policies` VALUES (14,9,'Mukesh Agarwal','Life Insurance','Money Back','-','Mukesh Gautam ','IN','8619544799',NULL,'Mukesh Agarwal ','1969-12-10','Male','Babita Agarwal','Wife','Active','BANK',NULL,'194952786',100000.00,5505.00,'yearly','2004-05-08','2025-05-08','2025-12-25 10:26:45','2025-12-25 10:26:45'),(15,9,'Mukesh Agarwal','Life Insurance','Money Back',NULL,'Mukesh Gautam ','IN','8629544799','agarwal@surbhi.net','Mukesh Agarwal ','1969-12-10','Male','Babita Agarwal','wife ','Active','bank',NULL,'194952787',105000.00,6086.00,'yearly','2004-05-28','2025-05-28','2025-12-25 10:30:17','2025-12-25 10:30:17');
/*!40000 ALTER TABLE `insurance_policies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `insurers`
--

DROP TABLE IF EXISTS `insurers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `insurers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `website` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `insurers`
--

LOCK TABLES `insurers` WRITE;
/*!40000 ALTER TABLE `insurers` DISABLE KEYS */;
INSERT INTO `insurers` VALUES (1,'Life Insurance Corp','https://www.lifeinsurance.com','1-800-123-4567','support@lifeinsurance.com','2025-12-24 07:10:01','2025-12-24 07:10:01'),(2,'Health Plus Insurance','https://www.healthplus.com','1-800-234-5678','contact@healthplus.com','2025-12-24 07:10:01','2025-12-24 07:10:01'),(3,'Motor Guard Insurance','https://www.motorguard.com','1-800-345-6789','info@motorguard.com','2025-12-24 07:10:01','2025-12-24 07:10:01'),(4,'Safe Home Insurance','https://www.safehome.com','1-800-456-7890','help@safehome.com','2025-12-24 07:10:01','2025-12-24 07:10:01'),(5,'Term Life Pro','https://www.termlifepro.com','1-800-567-8901','service@termlifepro.com','2025-12-24 07:10:01','2025-12-24 07:10:01'),(6,'UP Life Care','https://uplifecare.example.com','+91-98765-10010','support@uplifecare.example.com','2025-12-24 07:10:07','2025-12-24 07:10:07'),(7,'UP Health Shield','https://uphealthshield.example.com','+91-98765-10020','contact@uphealthshield.example.com','2025-12-24 07:10:07','2025-12-24 07:10:07'),(8,'UP Motor Secure','https://upmotorsecure.example.com','+91-98765-10030','info@upmotorsecure.example.com','2025-12-24 07:10:07','2025-12-24 07:10:07');
/*!40000 ALTER TABLE `insurers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `motor_insurance_policies`
--

DROP TABLE IF EXISTS `motor_insurance_policies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `motor_insurance_policies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `policy_number` varchar(100) NOT NULL,
  `insurer_name` varchar(100) NOT NULL,
  `agency_name` varchar(100) DEFAULT NULL,
  `policy_holder_name` varchar(100) NOT NULL,
  `vehicle_make` varchar(100) NOT NULL,
  `vehicle_model` varchar(100) NOT NULL,
  `registration_number` varchar(50) NOT NULL,
  `chassis_number` varchar(50) NOT NULL,
  `engine_number` varchar(50) NOT NULL,
  `manufacture_year` int NOT NULL,
  `registration_date` date NOT NULL,
  `insurable_value` decimal(12,2) NOT NULL,
  `own_damage_cover` varchar(50) DEFAULT NULL,
  `third_party_cover` varchar(50) DEFAULT NULL,
  `premium_amount` decimal(10,2) NOT NULL,
  `premium_frequency` varchar(20) DEFAULT 'yearly',
  `sub_category` varchar(100) DEFAULT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `payment_method` varchar(50) DEFAULT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `documents` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `policy_number` (`policy_number`),
  UNIQUE KEY `registration_number` (`registration_number`),
  UNIQUE KEY `chassis_number` (`chassis_number`),
  UNIQUE KEY `engine_number` (`engine_number`),
  KEY `idx_user` (`user_id`),
  KEY `idx_policy_number` (`policy_number`),
  KEY `idx_registration_number` (`registration_number`),
  KEY `idx_end_date` (`end_date`),
  CONSTRAINT `motor_insurance_policies_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `motor_insurance_policies`
--

LOCK TABLES `motor_insurance_policies` WRITE;
/*!40000 ALTER TABLE `motor_insurance_policies` DISABLE KEYS */;
/*!40000 ALTER TABLE `motor_insurance_policies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_history`
--

DROP TABLE IF EXISTS `payment_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `policy_id` int NOT NULL,
  `policy_source` enum('regular','motor') DEFAULT 'regular',
  `amount` decimal(10,2) NOT NULL,
  `payment_date` date NOT NULL,
  `payment_mode` enum('cash','credit_card','debit_card','upi','net_banking','cheque') NOT NULL,
  `transaction_id` varchar(100) DEFAULT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_policy` (`policy_id`),
  KEY `idx_payment_date` (`payment_date`),
  KEY `idx_policy_source` (`policy_source`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_history`
--

LOCK TABLES `payment_history` WRITE;
/*!40000 ALTER TABLE `payment_history` DISABLE KEYS */;
INSERT INTO `payment_history` VALUES (18,15,'regular',500000.00,'2025-12-10','cash','','','2025-12-25 10:38:32');
/*!40000 ALTER TABLE `payment_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `policy_categories`
--

DROP TABLE IF EXISTS `policy_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `policy_categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `policy_categories`
--

LOCK TABLES `policy_categories` WRITE;
/*!40000 ALTER TABLE `policy_categories` DISABLE KEYS */;
INSERT INTO `policy_categories` VALUES (1,'Life Insurance','Life insurance and protection plans','2025-12-24 07:10:01','2025-12-24 07:10:01');
/*!40000 ALTER TABLE `policy_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `policy_subcategories`
--

DROP TABLE IF EXISTS `policy_subcategories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `policy_subcategories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `category_id` int NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_category_subcategory` (`category_id`,`name`),
  KEY `idx_category` (`category_id`),
  CONSTRAINT `policy_subcategories_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `policy_categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=50 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `policy_subcategories`
--

LOCK TABLES `policy_subcategories` WRITE;
/*!40000 ALTER TABLE `policy_subcategories` DISABLE KEYS */;
INSERT INTO `policy_subcategories` VALUES (1,1,'Term Life','Pure life protection for a fixed term','2025-12-24 07:10:01','2025-12-24 07:10:01'),(2,1,'Whole Life','Lifelong coverage with cash value','2025-12-24 07:10:01','2025-12-24 07:10:01'),(3,1,'Endowment','Investment-linked life insurance','2025-12-24 07:10:01','2025-12-24 07:10:01'),(4,1,'Money Back','Returns money at specific intervals','2025-12-24 07:10:01','2025-12-24 07:10:01'),(5,1,'ULIP','Unit Linked Insurance Plan','2025-12-24 07:10:01','2025-12-24 07:10:01'),(6,1,'Retirement/Pension','Retirement and pension plans','2025-12-24 07:10:01','2025-12-24 07:10:01'),(7,1,'Child Plans','Education and child protection plans','2025-12-24 07:10:01','2025-12-24 07:10:01'),(8,1,'Guaranteed Return Plans','Plans with guaranteed returns','2025-12-24 07:10:01','2025-12-24 07:10:01');
/*!40000 ALTER TABLE `policy_subcategories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `role_name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `role_name` (`role_name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'admin','Head of Family - Full access to all features','2025-12-24 07:10:01'),(2,'user','Family Member - Limited access to own policies only','2025-12-24 07:10:01');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `role_id` int NOT NULL,
  `family_group_id` int NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `must_reset_password` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_email` (`email`),
  KEY `idx_family_group` (`family_group_id`),
  KEY `idx_role` (`role_id`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_ibfk_2` FOREIGN KEY (`family_group_id`) REFERENCES `family_groups` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (9,'agarwal@surbhi.net','$2b$10$Wa5vdqtZIkGBPrYrx0vC9uO9ryWThMc0zQAcRI7BV0ZQfiNeopbhG','Mukesh Agarwal','Mukesh','Agarwal','+919982901480','1964-03-19','Male',1,1,1,0,'2025-12-24 07:19:57','2025-12-26 09:46:33');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `v_active_policies`
--

DROP TABLE IF EXISTS `v_active_policies`;
/*!50001 DROP VIEW IF EXISTS `v_active_policies`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_active_policies` AS SELECT 
 1 AS `id`,
 1 AS `policy_number`,
 1 AS `policy_type`,
 1 AS `sum_insured`,
 1 AS `premium_amount`,
 1 AS `premium_frequency`,
 1 AS `start_date`,
 1 AS `expiry_date`,
 1 AS `first_name`,
 1 AS `last_name`,
 1 AS `email`,
 1 AS `insurer_name`,
 1 AS `family_name`,
 1 AS `days_to_expiry`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_upcoming_renewals`
--

DROP TABLE IF EXISTS `v_upcoming_renewals`;
/*!50001 DROP VIEW IF EXISTS `v_upcoming_renewals`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_upcoming_renewals` AS SELECT 
 1 AS `id`,
 1 AS `policy_number`,
 1 AS `policy_type`,
 1 AS `expiry_date`,
 1 AS `first_name`,
 1 AS `last_name`,
 1 AS `email`,
 1 AS `insurer_name`,
 1 AS `days_remaining`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `v_active_policies`
--

/*!50001 DROP VIEW IF EXISTS `v_active_policies`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`insurance_user`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_active_policies` AS select `p`.`id` AS `id`,`p`.`policy_number` AS `policy_number`,`p`.`policy_type` AS `policy_type`,`p`.`sum_insured` AS `sum_insured`,`p`.`premium_amount` AS `premium_amount`,`p`.`premium_frequency` AS `premium_frequency`,`p`.`start_date` AS `start_date`,`p`.`expiry_date` AS `expiry_date`,`u`.`first_name` AS `first_name`,`u`.`last_name` AS `last_name`,`u`.`email` AS `email`,`p`.`insurer_name` AS `insurer_name`,`fg`.`family_name` AS `family_name`,(to_days(`p`.`expiry_date`) - to_days(curdate())) AS `days_to_expiry` from ((`insurance_policies` `p` join `users` `u` on((`p`.`user_id` = `u`.`id`))) join `family_groups` `fg` on((`u`.`family_group_id` = `fg`.`id`))) where (`u`.`is_active` = true) order by `p`.`expiry_date` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_upcoming_renewals`
--

/*!50001 DROP VIEW IF EXISTS `v_upcoming_renewals`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`insurance_user`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_upcoming_renewals` AS select `p`.`id` AS `id`,`p`.`policy_number` AS `policy_number`,`p`.`policy_type` AS `policy_type`,`p`.`expiry_date` AS `expiry_date`,`u`.`first_name` AS `first_name`,`u`.`last_name` AS `last_name`,`u`.`email` AS `email`,`p`.`insurer_name` AS `insurer_name`,(to_days(`p`.`expiry_date`) - to_days(curdate())) AS `days_remaining` from (`insurance_policies` `p` join `users` `u` on((`p`.`user_id` = `u`.`id`))) where ((`u`.`is_active` = true) and (`p`.`expiry_date` between curdate() and (curdate() + interval 60 day))) order by `p`.`expiry_date` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-26 10:11:38
