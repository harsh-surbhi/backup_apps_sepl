mysqldump: [Warning] Using a password on the command line interface can be insecure.
-- MySQL dump 10.13  Distrib 8.0.44, for Linux (x86_64)
--
-- Host: localhost    Database: easyreminder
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
-- Table structure for table `admin_org_structure`
--

DROP TABLE IF EXISTS `admin_org_structure`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_org_structure` (
  `id` int NOT NULL,
  `data` json NOT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_org_structure`
--

LOCK TABLES `admin_org_structure` WRITE;
/*!40000 ALTER TABLE `admin_org_structure` DISABLE KEYS */;
INSERT INTO `admin_org_structure` VALUES (1,'{\"id\": \"director\", \"name\": \"Admin\", \"role\": \"director\", \"email\": \"agarwal@surbhi.net\", \"children\": [{\"id\": \"addf291b-0e0e-4128-b553-6834132b7de1\", \"name\": \"SEPL : Siddharth Agarwal\", \"role\": \"user\", \"email\": \"siddharth@surbhi.net\", \"children\": [{\"id\": \"37ebd676-9bc5-43b9-b0e9-e2a3c5f3cd32\", \"name\": \"SEPL - Vikas\", \"role\": \"member\", \"email\": \"vikas@surbhi.net\", \"children\": [{\"id\": \"968803d7-0471-4a53-b81e-1447878609f3\", \"name\": \"SEPL - Lakshya Methi\", \"role\": \"member\", \"email\": \"lakshya@surbhi.net\", \"children\": [{\"id\": \"61a9fa13-dd0e-4816-8352-c38cff93428f\", \"name\": \"Devanshi Shukla\", \"role\": \"user\", \"email\": \"cert.devanshi@greenwelljaipur.onmicrosoft.com\", \"children\": []}]}]}, {\"id\": \"0693b4f0-c103-4bb9-9469-6f2a8391eec2\", \"name\": \"SEPL - Hemant Wani\", \"role\": \"user\", \"email\": \"hemant@surbhi.net\", \"children\": []}]}, {\"id\": \"c38b387c-56d0-42f7-bd49-13e869e37ea4\", \"name\": \"SEPL - Solution Specialist\", \"role\": \"user\", \"email\": \"specialist@surbhi.net\", \"children\": [{\"id\": \"cef9a7a9-a0f4-40d4-b3fe-90cdc25a5403\", \"name\": \"SEPL - Anchal Sharma\", \"role\": \"member\", \"email\": \"operations@surbhi.net\", \"children\": [{\"id\": \"5486db99-56e7-4a0f-bbd2-cf12b4753609\", \"name\": \"SEPL - Harit Sharma\", \"role\": \"member\", \"email\": \"harit@surbhi.net\", \"children\": []}, {\"id\": \"b391f600-55fd-44df-a5de-4c28753e49da\", \"name\": \"SEPL : Service &  Support\", \"role\": \"member\", \"email\": \"support@surbhi.net\", \"children\": []}]}]}, {\"id\": \"62b94592-b357-4598-b27b-10676728f6d8\", \"name\": \"SEPL : Accounts Department\", \"role\": \"member\", \"email\": \"accounts@surbhi.net\", \"children\": [{\"id\": \"cceeecc0-037f-400f-b0e2-be31b9ac63ca\", \"name\": \"SEPL : Raghu Sharma\", \"role\": \"member\", \"email\": \"raghu@surbhi.net\", \"children\": []}]}]}','2026-02-11 06:25:23');
/*!40000 ALTER TABLE `admin_org_structure` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `email_config`
--

DROP TABLE IF EXISTS `email_config`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `email_config` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `notification_enabled` tinyint(1) DEFAULT '1',
  `reminder_days` int DEFAULT '30',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `email_config_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_config`
--

LOCK TABLES `email_config` WRITE;
/*!40000 ALTER TABLE `email_config` DISABLE KEYS */;
/*!40000 ALTER TABLE `email_config` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `emd`
--

DROP TABLE IF EXISTS `emd`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emd` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `project_reference_number` varchar(100) NOT NULL,
  `project_domain` enum('Cloud','Licenses','Hardware','Software','Others') NOT NULL,
  `value` decimal(15,2) NOT NULL,
  `created_date` date NOT NULL,
  `expiry_date` date NOT NULL,
  `payment_format` enum('DD','FD','Online Payment','ePBG') NOT NULL,
  `reference_number` varchar(100) DEFAULT NULL,
  `issuing_bank` varchar(255) DEFAULT NULL,
  `sepl_entry_number` varchar(100) DEFAULT NULL,
  `remarks` text,
  `status` enum('To Be Created','Live EMD / ePBG','To Be Released (Expiry)','Received (SEPL)') DEFAULT 'To Be Created',
  `delivery_date` date DEFAULT NULL,
  `receiving_reference` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `project_reference_number` (`project_reference_number`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_project_ref` (`project_reference_number`),
  KEY `idx_status` (`status`),
  KEY `idx_expiry_date` (`expiry_date`),
  CONSTRAINT `emd_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `emd`
--

LOCK TABLES `emd` WRITE;
/*!40000 ALTER TABLE `emd` DISABLE KEYS */;
INSERT INTO `emd` VALUES (6,36,'JAP IT JHARKHAND','JAPIT/PAC-CS/01/2025','Cloud',505000.00,'2025-04-02','2025-06-30','Online Payment','BIL/ONL/000992068670/STATE_BANK','SBI','EMD-436','EMD - 436','To Be Released (Expiry)',NULL,NULL,'2026-01-06 11:16:47','2026-01-12 09:59:39'),(8,28,'Railtel Corporation of India Ltd','Railtel/EOI/EB/2019-20/IT-ICT Partner/478','Others',100000.00,'2019-10-17','2023-10-17','DD','204218','ICICI Bank',NULL,'EMD - 319\n(The amount is being adjusted in the New Empanelment EMD)','Received (SEPL)','2025-11-11','EOI - 481  ','2026-01-07 10:13:36','2026-01-07 10:20:18'),(9,28,'Commissioner College Education Rajasthan Jaipur','GEM/2022/B2495833','Hardware',180600.00,'2022-10-08','2023-01-08','DD','198226','Standard Chartered','EMD-406','EMD - 406\n','To Be Released (Expiry)',NULL,NULL,'2026-01-07 10:28:00','2026-01-12 09:45:11'),(10,28,'Principal & Controller SMS Medical College','GEM/2022/B/2565192','Hardware',91300.00,'2022-10-01','2023-01-01','DD','198214','Standard Chartered ','EMD-404','EMD - 404','To Be Released (Expiry)',NULL,NULL,'2026-01-07 10:30:35','2026-01-12 09:45:03'),(11,28,'Info Tech Corporation of Goa Ltd','ITG-IT/0765/EMP-CSP/2021/Vol-II/1096','Others',25000.00,'2023-09-02','2023-12-02','Online Payment','144910908','SBI','EMD-420','EMD - 420','To Be Released (Expiry)',NULL,NULL,'2026-01-07 10:35:13','2026-01-12 09:47:44'),(12,28,'UP Development Syst. Cor. Ltd (UP)','4295430','Cloud',6000.00,'2024-03-11','2024-09-30','Online Payment','SBIN324071591277','SBI','EMD-425','EMD - 425','To Be Released (Expiry)',NULL,NULL,'2026-01-07 10:45:20','2026-01-12 09:59:32'),(13,28,'Noida Authority Primenet','04/COMPUTER CELL/CLOUD HOSTING/2024-2025','Cloud',201000.00,'2025-04-23','2025-07-23','Online Payment','111125113182197','ICICI Bank','EMD-437','EMD - 437','Received (SEPL)','2026-01-29','RECEIPT 147','2026-01-07 10:52:37','2026-01-30 09:25:26'),(14,28,'Commissioner College Education Rajasthan Jaipur','GEM/2025/B/6790582','Hardware',1423340.00,'2026-01-06','2026-01-09','DD','530522','ICICI Bank','EMD-440','EMD - 440','Received (SEPL)','2026-01-09','emd refund ','2026-01-07 10:56:48','2026-01-12 09:04:52'),(19,36,'Commissioner College Education Raj.Jaipur','Gem/2025/B/6790582( Revise)','Hardware',1423340.00,'2026-01-17','2026-02-17','DD','Gem/2025/B/6790582(Revised)','icici bank','EMD-441','EMD-441 Commissioner College Education Rajasthan Jaipur','Received (SEPL)','2026-02-24','160','2026-01-17 08:54:53','2026-02-24 12:00:43');
/*!40000 ALTER TABLE `emd` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `emd_audit`
--

DROP TABLE IF EXISTS `emd_audit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emd_audit` (
  `id` int NOT NULL AUTO_INCREMENT,
  `emd_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `user_email` varchar(255) DEFAULT NULL,
  `user_name` varchar(255) DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `field_name` varchar(100) DEFAULT NULL,
  `old_value` text,
  `new_value` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_emd` (`emd_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `emd_audit_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=190 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `emd_audit`
--

LOCK TABLES `emd_audit` WRITE;
/*!40000 ALTER TABLE `emd_audit` DISABLE KEYS */;
INSERT INTO `emd_audit` VALUES (1,6,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Wed Apr 02 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-04-02','2026-01-07 09:50:33'),(2,6,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Mon Jun 30 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-06-30','2026-01-07 09:50:33'),(3,6,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-07 09:50:33'),(4,6,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-07 09:50:33'),(5,6,28,'harit@surbhi.net','SEPL - Harit Sharma','update','created_date','Wed Apr 02 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-04-02','2026-01-07 09:55:45'),(6,6,28,'harit@surbhi.net','SEPL - Harit Sharma','update','expiry_date','Mon Jun 30 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-06-30','2026-01-07 09:55:45'),(7,6,28,'harit@surbhi.net','SEPL - Harit Sharma','update','remarks','TEST','EMD - 436','2026-01-07 09:55:45'),(8,6,28,'harit@surbhi.net','SEPL - Harit Sharma','update','delivery_date','','','2026-01-07 09:55:45'),(9,6,28,'harit@surbhi.net','SEPL - Harit Sharma','update','receiving_reference','','','2026-01-07 09:55:45'),(10,7,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:09:28'),(11,8,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:13:36'),(12,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','created_date','Sat Dec 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-06','2026-01-07 10:16:08'),(13,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','expiry_date','Sun Dec 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-06','2026-01-07 10:16:08'),(14,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','reference_number','','','2026-01-07 10:16:08'),(15,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','issuing_bank','','','2026-01-07 10:16:08'),(16,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','remarks','EMD - 319','EMD - 319\n(No Returnable EMD)','2026-01-07 10:16:08'),(17,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','delivery_date','','','2026-01-07 10:16:08'),(18,7,28,'harit@surbhi.net','SEPL - Harit Sharma','update','receiving_reference','','','2026-01-07 10:16:08'),(19,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','created_date','Thu Oct 17 2019 00:00:00 GMT+0000 (Coordinated Universal Time)','2019-10-17','2026-01-07 10:17:06'),(20,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','expiry_date','Tue Oct 17 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-10-17','2026-01-07 10:17:06'),(21,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','remarks','EMD - 319','EMD - 319\n(The amount is being adjusted in the New Empanelment EMD)','2026-01-07 10:17:06'),(22,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','delivery_date','','','2026-01-07 10:17:06'),(23,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','receiving_reference','','','2026-01-07 10:17:06'),(24,7,28,'harit@surbhi.net','SEPL - Harit Sharma','delete','record','exists','deleted','2026-01-07 10:18:02'),(25,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','status','To Be Released','Received (SEPL)','2026-01-07 10:20:18'),(26,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','created_date','Thu Oct 17 2019 00:00:00 GMT+0000 (Coordinated Universal Time)','2019-10-17','2026-01-07 10:20:18'),(27,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','expiry_date','Tue Oct 17 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-10-17','2026-01-07 10:20:18'),(28,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','delivery_date','','2025-11-11','2026-01-07 10:20:18'),(29,8,28,'harit@surbhi.net','SEPL - Harit Sharma','update','receiving_reference','','EOI - 481  ','2026-01-07 10:20:18'),(30,9,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:28:00'),(31,10,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:30:35'),(32,11,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:35:13'),(33,12,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:45:20'),(34,13,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:52:37'),(35,14,28,'harit@surbhi.net','SEPL - Harit Sharma','create','record','none','created','2026-01-07 10:56:48'),(36,14,28,'harit@surbhi.net','SEPL - Harit Sharma','update','status','To Be Created','In Process','2026-01-07 10:57:04'),(37,14,28,'harit@surbhi.net','SEPL - Harit Sharma','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-07 10:57:04'),(38,14,28,'harit@surbhi.net','SEPL - Harit Sharma','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-07 10:57:04'),(39,14,28,'harit@surbhi.net','SEPL - Harit Sharma','update','reference_number','','530522','2026-01-07 10:57:04'),(40,14,28,'harit@surbhi.net','SEPL - Harit Sharma','update','issuing_bank','','ICICI Bank','2026-01-07 10:57:04'),(41,14,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','status','In Process','To Be Created','2026-01-12 06:40:37'),(42,14,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 06:40:37'),(43,14,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-12 06:40:37'),(44,14,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','status','To Be Created','In Process','2026-01-12 06:40:44'),(45,14,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 06:40:44'),(46,14,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-12 06:40:44'),(47,15,7,'vikas@surbhi.net','SEPL - Vikas','create','record','none','created','2026-01-12 07:13:54'),(48,14,7,'vikas@surbhi.net','SEPL - Vikas','update','status','In Process','To Be Created','2026-01-12 08:19:45'),(49,14,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 08:19:45'),(50,14,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-12 08:19:45'),(51,14,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 08:26:40'),(52,14,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-12 08:26:40'),(53,14,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-12 08:26:40'),(54,14,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-12 08:26:40'),(55,14,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 08:29:16'),(56,14,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-12 08:29:16'),(57,14,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-12 08:29:16'),(58,14,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-12 08:29:16'),(59,14,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 08:34:31'),(60,14,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-03-06','2026-01-12 08:34:31'),(61,14,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-12 08:34:31'),(62,14,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-12 08:34:31'),(63,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','status','To Be Created','Live EMD / ePBG','2026-01-12 08:57:08'),(64,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','created_date','Mon Jan 12 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-12','2026-01-12 08:57:08'),(65,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','expiry_date','Fri Feb 12 2027 00:00:00 GMT+0000 (Coordinated Universal Time)','2027-02-12','2026-01-12 08:57:08'),(66,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','reference_number','','aeiyuhfai','2026-01-12 08:57:08'),(67,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','issuing_bank','','sbi','2026-01-12 08:57:08'),(68,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','sepl_entry_number','','sepl-1','2026-01-12 08:57:08'),(69,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','update','remarks','','','2026-01-12 08:57:08'),(70,15,8,'lakshya@surbhi.net','SEPL - Lakshya Methi','delete','record','exists','deleted','2026-01-12 08:57:15'),(71,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','Live EMD / ePBG','To Be Released (Expiry)','2026-01-12 09:04:06'),(72,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 09:04:06'),(73,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Fri Mar 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-09','2026-01-12 09:04:06'),(74,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:04:06'),(75,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:04:06'),(76,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','Received (SEPL)','2026-01-12 09:04:52'),(77,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Jan 06 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-06','2026-01-12 09:04:52'),(78,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Fri Jan 09 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-09','2026-01-12 09:04:52'),(79,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','2026-01-09','2026-01-12 09:04:52'),(80,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','emd refund ','2026-01-12 09:04:52'),(81,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:12:23'),(82,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 09:12:42'),(83,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Dec 01 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-12-01','2026-01-12 09:12:42'),(84,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu Dec 02 2027 00:00:00 GMT+0000 (Coordinated Universal Time)','2027-12-02','2026-01-12 09:12:42'),(85,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','TEST','2026-01-12 09:12:42'),(86,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','SBI','2026-01-12 09:12:42'),(87,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','EMD-TEST-234','2026-01-12 09:12:42'),(88,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','remarks','','','2026-01-12 09:12:42'),(89,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','delete','record','exists','deleted','2026-01-12 09:12:49'),(90,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:19:30'),(91,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 09:23:51'),(92,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-06','2026-01-12 09:23:51'),(93,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Dec 06 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-06','2026-01-12 09:23:51'),(94,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','online payment 001','2026-01-12 09:23:51'),(95,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','SC Bank','2026-01-12 09:23:51'),(96,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','Sepl -EMD-319','EMD-319','2026-01-12 09:23:51'),(97,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:24:28'),(98,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','value','500000.00','505000.00','2026-01-12 09:24:28'),(99,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed Apr 02 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-04-02','2026-01-12 09:24:28'),(100,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Mon Jun 30 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-06-30','2026-01-12 09:24:28'),(101,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','','2026-01-12 09:24:28'),(102,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:24:28'),(103,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:24:28'),(104,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-06','2026-01-12 09:24:43'),(105,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Dec 06 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-06','2026-01-12 09:24:43'),(106,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:24:43'),(107,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:24:43'),(108,10,7,'vikas@surbhi.net','SEPL - Vikas','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:45:03'),(109,10,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Sat Oct 01 2022 00:00:00 GMT+0000 (Coordinated Universal Time)','2022-10-01','2026-01-12 09:45:03'),(110,10,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Sun Jan 01 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-01-01','2026-01-12 09:45:03'),(111,10,7,'vikas@surbhi.net','SEPL - Vikas','update','sepl_entry_number','','EMD-404','2026-01-12 09:45:03'),(112,10,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-12 09:45:03'),(113,10,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-12 09:45:03'),(114,9,7,'vikas@surbhi.net','SEPL - Vikas','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:45:11'),(115,9,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Sat Oct 08 2022 00:00:00 GMT+0000 (Coordinated Universal Time)','2022-10-08','2026-01-12 09:45:11'),(116,9,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Sun Jan 08 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-01-08','2026-01-12 09:45:11'),(117,9,7,'vikas@surbhi.net','SEPL - Vikas','update','sepl_entry_number','','EMD-406','2026-01-12 09:45:11'),(118,9,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-12 09:45:11'),(119,9,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-12 09:45:11'),(120,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:47:44'),(121,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Sep 02 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-09-02','2026-01-12 09:47:44'),(122,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat Dec 02 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-12-02','2026-01-12 09:47:44'),(123,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','EMD-420','2026-01-12 09:47:44'),(124,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:47:44'),(125,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:47:44'),(126,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:59:32'),(127,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Mon Mar 11 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-03-11','2026-01-12 09:59:32'),(128,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Mon Sep 30 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-09-30','2026-01-12 09:59:32'),(129,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','EMD-425','2026-01-12 09:59:32'),(130,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:59:32'),(131,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:59:32'),(132,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:59:40'),(133,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed Apr 02 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-04-02','2026-01-12 09:59:40'),(134,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Mon Jun 30 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-06-30','2026-01-12 09:59:40'),(135,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','EMD-436','2026-01-12 09:59:40'),(136,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:59:40'),(137,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:59:40'),(138,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 09:59:47'),(139,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed Apr 23 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-04-23','2026-01-12 09:59:47'),(140,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Jul 23 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-07-23','2026-01-12 09:59:47'),(141,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','EMD-437','2026-01-12 09:59:47'),(142,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:59:47'),(143,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:59:47'),(144,17,36,'raghu@surbhi.net','SEPL : Raghu Sharma','delete','record','exists','deleted','2026-01-12 10:40:08'),(145,18,7,'vikas@surbhi.net','SEPL - Vikas','create','record','none','created','2026-01-13 07:20:10'),(146,18,7,'vikas@surbhi.net','SEPL - Vikas','delete','record','exists','deleted','2026-01-15 09:17:00'),(147,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-17 08:54:53'),(148,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-17 08:56:19'),(149,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jan 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-17','2026-01-17 08:56:19'),(150,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun May 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-05-17','2026-01-17 08:56:19'),(151,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','Gem/2025/B/6790582(Revised)','2026-01-17 08:56:19'),(152,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','icici bank','2026-01-17 08:56:19'),(153,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','EMD-Emd-441','2026-01-17 08:56:19'),(154,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jan 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-17','2026-01-17 08:59:10'),(155,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun May 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-05-17','2026-01-17 08:59:10'),(156,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','EMD-Emd-441','EMD-441','2026-01-17 08:59:10'),(157,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-17 08:59:10'),(158,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-17 08:59:10'),(159,20,7,'vikas@surbhi.net','SEPL - Vikas','create','record','none','created','2026-01-28 06:05:50'),(160,20,7,'vikas@surbhi.net','SEPL - Vikas','delete','record','exists','deleted','2026-01-28 06:05:59'),(161,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','Received (SEPL)','2026-01-30 09:25:26'),(162,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed Apr 23 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-04-23','2026-01-30 09:25:26'),(163,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Jul 23 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-07-23','2026-01-30 09:25:26'),(164,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','2026-01-29','2026-01-30 09:25:26'),(165,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','RECEIPT 147','2026-01-30 09:25:26'),(166,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','create','record','none','created','2026-02-24 04:42:39'),(167,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','status','To Be Created','Live EMD / ePBG','2026-02-24 04:45:41'),(168,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','created_date','Tue Feb 24 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-24','2026-02-24 04:45:41'),(169,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','expiry_date','Wed Jun 24 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-06-24','2026-02-24 04:45:41'),(170,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','reference_number','','test','2026-02-24 04:45:41'),(171,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','issuing_bank','','sbi','2026-02-24 04:45:41'),(172,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','sepl_entry_number','','EMD-se-00765','2026-02-24 04:45:41'),(173,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','update','remarks','','','2026-02-24 04:45:41'),(174,21,56,'harsh@surbhi.net','SEPL - Harsh Jain','delete','record','exists','deleted','2026-02-24 04:46:11'),(175,22,56,'harsh@surbhi.net','SEPL - Harsh Jain','create','record','none','created','2026-02-24 09:32:40'),(176,22,56,'harsh@surbhi.net','SEPL - Harsh Jain','delete','record','exists','deleted','2026-02-24 09:32:50'),(177,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','Live EMD / ePBG','To Be Created','2026-02-24 11:58:30'),(178,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jan 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-17','2026-02-24 11:58:30'),(179,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun May 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-05-17','2026-02-24 11:58:30'),(180,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','To Be Released (Expiry)','2026-02-24 12:00:12'),(181,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jan 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-17','2026-02-24 12:00:12'),(182,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun May 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-17','2026-02-24 12:00:12'),(183,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-02-24 12:00:12'),(184,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-02-24 12:00:12'),(185,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','Received (SEPL)','2026-02-24 12:00:43'),(186,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jan 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-01-17','2026-02-24 12:00:43'),(187,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Feb 17 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-17','2026-02-24 12:00:43'),(188,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','2026-02-24','2026-02-24 12:00:43'),(189,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','160','2026-02-24 12:00:43');
/*!40000 ALTER TABLE `emd_audit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `emd_notifications`
--

DROP TABLE IF EXISTS `emd_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emd_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `emd_id` int NOT NULL,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text,
  `notification_type` enum('status_change','reminder','update') DEFAULT 'update',
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_emd` (`emd_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `emd_notifications_ibfk_1` FOREIGN KEY (`emd_id`) REFERENCES `emd` (`id`) ON DELETE CASCADE,
  CONSTRAINT `emd_notifications_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `emd_notifications`
--

LOCK TABLES `emd_notifications` WRITE;
/*!40000 ALTER TABLE `emd_notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `emd_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `emd_status_history`
--

DROP TABLE IF EXISTS `emd_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emd_status_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `emd_id` int NOT NULL,
  `user_id` int NOT NULL,
  `old_status` enum('To Be Created','Live EMD / ePBG','To Be Released (Expiry)','Received (SEPL)') DEFAULT NULL,
  `new_status` enum('To Be Created','Live EMD / ePBG','To Be Released (Expiry)','Received (SEPL)') DEFAULT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_emd_id` (`emd_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `emd_status_history_ibfk_1` FOREIGN KEY (`emd_id`) REFERENCES `emd` (`id`) ON DELETE CASCADE,
  CONSTRAINT `emd_status_history_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=103 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `emd_status_history`
--

LOCK TABLES `emd_status_history` WRITE;
/*!40000 ALTER TABLE `emd_status_history` DISABLE KEYS */;
INSERT INTO `emd_status_history` VALUES (63,6,36,NULL,'To Be Released (Expiry)','EMD created','2026-01-06 11:16:47'),(65,8,28,NULL,'To Be Released (Expiry)','EMD created','2026-01-07 10:13:36'),(66,8,28,'To Be Released (Expiry)','Received (SEPL)','Status updated','2026-01-07 10:20:18'),(67,9,28,NULL,'To Be Released (Expiry)','EMD created','2026-01-07 10:28:00'),(68,10,28,NULL,'To Be Released (Expiry)','EMD created','2026-01-07 10:30:35'),(69,11,28,NULL,'To Be Released (Expiry)','EMD created','2026-01-07 10:35:13'),(70,12,28,NULL,'To Be Released (Expiry)','EMD created','2026-01-07 10:45:20'),(71,13,28,NULL,'To Be Released (Expiry)','EMD created','2026-01-07 10:52:37'),(72,14,28,NULL,'To Be Created','EMD created','2026-01-07 10:56:48'),(73,14,28,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 10:57:04'),(74,14,8,'Live EMD / ePBG','To Be Created','Status updated','2026-01-12 06:40:37'),(75,14,8,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 06:40:44'),(77,14,7,'Live EMD / ePBG','To Be Created','Status updated','2026-01-12 08:19:45'),(79,14,36,'Live EMD / ePBG','To Be Released (Expiry)','Status updated','2026-01-12 09:04:06'),(80,14,36,'To Be Released (Expiry)','Received (SEPL)','Status updated','2026-01-12 09:04:52'),(85,6,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:24:28'),(86,10,7,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:45:03'),(87,9,7,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:45:11'),(88,11,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:47:44'),(89,12,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:59:32'),(90,6,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:59:40'),(91,13,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 09:59:47'),(93,19,36,NULL,'To Be Created','EMD created','2026-01-17 08:54:53'),(94,19,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-17 08:56:19'),(96,13,36,'To Be Released (Expiry)','Received (SEPL)','Status updated','2026-01-30 09:25:26'),(100,19,36,'Live EMD / ePBG','To Be Created','Status updated','2026-02-24 11:58:30'),(101,19,36,'To Be Created','To Be Released (Expiry)','Status updated','2026-02-24 12:00:12'),(102,19,36,'To Be Released (Expiry)','Received (SEPL)','Status updated','2026-02-24 12:00:43');
/*!40000 ALTER TABLE `emd_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `epbg`
--

DROP TABLE IF EXISTS `epbg`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `epbg` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `project_reference_number` varchar(100) NOT NULL,
  `project_domain` enum('Cloud','Licenses','Hardware','Software','Others') NOT NULL,
  `value` decimal(15,2) NOT NULL,
  `created_date` date NOT NULL,
  `expiry_date` date NOT NULL,
  `payment_format` enum('DD','FD','Online Payment','ePBG') NOT NULL,
  `reference_number` varchar(100) DEFAULT NULL,
  `issuing_bank` varchar(255) DEFAULT NULL,
  `sepl_entry_number` varchar(100) DEFAULT NULL,
  `remarks` text,
  `status` enum('To Be Created','Live EMD / ePBG','To Be Released (Expiry)','Received (SEPL)') DEFAULT 'To Be Created',
  `delivery_date` date DEFAULT NULL,
  `receiving_reference` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `project_reference_number` (`project_reference_number`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_project_ref` (`project_reference_number`),
  KEY `idx_status` (`status`),
  KEY `idx_expiry_date` (`expiry_date`),
  CONSTRAINT `epbg_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `epbg`
--

LOCK TABLES `epbg` WRITE;
/*!40000 ALTER TABLE `epbg` DISABLE KEYS */;
INSERT INTO `epbg` VALUES (4,36,'DoIT & C','F5(99)/DoIT/Tech/99/Part-II/1278','Hardware',5000.00,'2005-09-05','2006-09-06','FD','41DD 597851','POST OFFICE','SD-09','SD-09 DEPT.OF DOIT AGAINST NSC POST OFFICE RAMGANJ','To Be Released (Expiry)',NULL,NULL,'2026-01-06 11:41:42','2026-01-12 10:00:09'),(5,36,'MBM ENGINEERING COLLEGE JODHPUR','TEQIP-III/RJ/mecj/65','Hardware',29860.00,'2019-06-15','2021-06-15','DD','203923','ICICI','SD-131','SD-131 DEAN MBM ENG. CLG. JODHPUR SUBMIT DD FORMAT','To Be Released (Expiry)',NULL,NULL,'2026-01-06 11:46:33','2026-01-12 10:00:15'),(6,36,'PHQ Jaipur','V-15(40)PS/SAMAGRI/COLOR PRINTER/2021-22/9667','Hardware',4800.00,'2021-12-20','2025-03-20','DD','031226','Standard Chartered','SD-144','SD-144 DGP RAJASTHAN POLICE DD FORMAT','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:02:16','2026-01-12 10:01:04'),(7,36,'RFC Jaipur','GEMC-511687793675078','Hardware',23233.00,'2022-03-09','2025-03-09','DD','031314','Standard Chartered','SD-145','SD-145 RAJASTHAN FINANCIAL COORPRETATION UDHYOG BHAWAN JAIPUR DD FORMAT','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:04:25','2026-01-12 10:00:57'),(8,36,'Revenue Department Ajmer','GEMC-511687754240718','Hardware',33696.85,'2023-09-26','2023-10-11','Online Payment','GEM-2023-418829','SBI','SD-160','SD-160 REVENUE DEPT RAJASTHAN AJMER AGAINST GEM FEES ONLINE PAYMENT ','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:08:45','2026-01-12 10:00:33'),(9,36,'RISL(MAAPRI TONK) JAIPUR','F4.3(225)/RISL/TECH/2017/5955','Hardware',141650.00,'2018-10-04','2021-12-04','FD','15329030','ICICI','SD-123','SD-123 MANAGING DIRECTOR RISL TONK MAAPRI CASH AGAINST FDR FORMAT','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:18:45','2026-01-12 10:00:20'),(10,36,'RISL(MLA) JAIPUR','F3.3(278)/RISL/PUR/2019-20/9796','Hardware',5894.00,'2020-08-21','2023-10-21','FD','15330255','ICICI','SD-137','SD-137 RISL MLA AGAINST FDR FORMAT','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:21:07','2026-01-12 10:00:43'),(11,36,'IIT JODHPUR','IITJ/SPS/I/C/2025-26/DIA/06','Software',56000.00,'2025-08-14','2026-11-14','FD','22524279','ICICI','SD-162','SD-162,FDR','Live EMD / ePBG',NULL,NULL,'2026-01-06 12:24:40','2026-01-12 10:01:45'),(12,36,'NORTHERN WESTERN RAILWAY','CHAL-CHAKSHU','Software',28100.00,'2021-11-25','2022-01-26','DD','CASH-01','ICICI','SD-143','SD- 143 ,SECURITY AMOUNT HOLD 10% Rs.28100\n','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:40:36','2026-01-12 10:00:26'),(13,36,'INDIAN INSTITUTE OF REMOTE SENSING UTTRAKHAND','PAYMENT - 2 ','Licenses',37203.00,'2025-12-20','2026-02-20','DD','CASH-02','STANDARD CHARTERED','SD-165','SD-165, PAYMENT DEDUCTION 3% AGAINST INVOICE NO.SEPL/2025-26/64','To Be Released (Expiry)',NULL,NULL,'2026-01-06 12:44:07','2026-02-23 11:18:12'),(14,36,'ICICI BANK LOCKER','LOCKER - 1234','Others',10000.00,'2010-04-16','2030-04-16','FD','882378','ICICI','SD-11','SD-11, FDR MADE FOR LOCKER OPERATION IN THE RAJASTHAN BANK(ICICI)','Live EMD / ePBG',NULL,NULL,'2026-01-06 12:49:35','2026-01-12 10:03:05'),(15,36,'JAIPUR DEVELOPMENT AUTHORITY','GEMC-511687757357594','Hardware',60800.00,'2022-05-21','2027-02-14','FD','40997396305','SBI','SD-147','SD-147, SBI FDR GENERATED AGAINST JDA','Live EMD / ePBG',NULL,NULL,'2026-01-07 06:56:28','2026-01-12 10:02:11'),(16,36,'SMS MEDICAL COLLEGE','GEMC-511687720336396','Hardware',68700.00,'2022-11-19','2025-02-19','DD','41437868089','SBI','SD-149','SD-149, SBI FDR GENERATED AGAINST SMS MEDICAL COLLEGE','To Be Released (Expiry)',NULL,NULL,'2026-01-07 06:59:04','2026-01-12 10:00:51'),(17,36,'AVVNL AJMER','AVVNL/SE(IT)/XEN(IT-2)/AJMER/F.TN-IT-53/D.1277','Hardware',105750.00,'2023-01-27','2026-04-27','FD','41620142582','SBI','SD-150','SD-150, SBI FDR GENERATED AGAINST AVVNL AJMER','Live EMD / ePBG',NULL,NULL,'2026-01-07 07:02:03','2026-01-12 09:58:11'),(18,36,'COLLEGE EDUCATION DEPARTMENT RAJASTHAN (RAMSA)','GEMC-511687712153081','Hardware',8305.00,'2023-02-07','2026-05-07','FD','41650936838','SBI','SD-153','SD-153, SBI FDR AGAINST COLLEGE EDUCATION DEPARTMENT','Live EMD / ePBG',NULL,NULL,'2026-01-07 07:06:43','2026-01-12 10:01:19'),(19,36,'COLLEGE EDUCATION DEPARTMENT RAJASTHAN (RAMSA)','GEMC-511687764098868','Hardware',29370.00,'2023-02-07','2026-05-07','FD','41650936113','SBI','SD-152','SD-152, SBI FDR GENERATED AGAINST RAMSA','Live EMD / ePBG',NULL,NULL,'2026-01-07 07:09:01','2026-01-12 10:01:26'),(20,36,'JDVVNL JODHPUR','JdVVNL/SC(IT)/XCN(IT)/AEN(IT)/FTN-IT-31/D.','Hardware',837600.00,'2023-05-16','2026-10-16','FD','41919738564','SBI','SD-158','SD-158, SBI FDR GENERATED JDVVNL','Live EMD / ePBG',NULL,NULL,'2026-01-07 07:11:34','2026-01-12 10:01:37'),(21,36,'JDVVNL JODHPUR','JdVVNL/SC(IT)/XCN(IT)/AEN(IT)/FTN-IT-31/D.601','Hardware',418000.00,'2023-10-03','2027-01-03','FD','42318775182','SBI','SD-159','SD-159, SBI FDR GENERATED JDVVNL','Live EMD / ePBG',NULL,NULL,'2026-01-07 07:13:45','2026-01-12 10:01:58'),(22,36,'UP- ELECTRONICS CORPORATION LIMITED','UTLC:SW:3108:(2025-2026):1329:3003','Software',10000000.00,'2025-10-30','2027-01-29','ePBG','BG NO. - 0408025BG0B00104','SBI','SD-163','SD-163, SBI FDR AGAINST BG','Live EMD / ePBG',NULL,NULL,'2026-01-07 07:26:56','2026-01-12 10:02:05'),(24,36,'JOINT SECRETARY FINANCE','F-4(113)FD/EAD/SPFM-PMU/P.I.F.D/2020/446','Hardware',4017421.00,'2021-08-07','2026-11-22','ePBG','0012NDDG00019222','ICICI','SD-101','SDBG-101, ICICI BANK 100% FDR MARGIN FOR JOINT SECRETORY','Live EMD / ePBG',NULL,NULL,'2026-01-07 08:44:51','2026-01-12 10:01:52'),(25,36,'THE RAJASTHAN STATE COORPERATIVE BANK LIMITED','RSCB/EDP/179-11(3)H3/2023-2024/6418','Hardware',8762010.00,'2023-09-28','2028-12-27','ePBG','3188323BG0001462','SBI','SD-127','SDBG-127, 100% FDR MARGIN SBI BANK','Live EMD / ePBG',NULL,NULL,'2026-01-07 08:48:28','2026-01-12 10:02:47'),(26,36,'CIPET','GEMC-511687774236304','Hardware',301596.00,'2023-03-04','2026-06-02','ePBG','318823BG0000519','SBI','SD-154','SDBG-154, SBI BANK FDR 100% MARGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 08:50:46','2026-01-12 10:01:31'),(27,36,'BPCL','GEMC-511687768460856','Cloud',1440670.00,'2024-11-12','2030-05-11','ePBG','3188324BG0Y01749','SBI','SD-159','SDBG-159, SBI FDR 100% MARGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 08:53:02','2026-01-12 10:02:26'),(28,36,'GUJ INFO PETRO LIMITED','GIPL/CEO/LOI/CSP/24-25/1684','Software',500000.00,'2024-11-12','2028-05-11','ePBG','3188324BG0Y01750','SBI','SD-160','SDBG-160, SBI FDR 100% MARGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 09:33:01','2026-01-12 10:02:34'),(29,36,'SAMAGRA SHIKHSA LUCKNOW','GEMC-511687780268734','Hardware',8059410.00,'2025-05-21','2028-11-15','ePBG','0408025BG0Y00040','SBI','SD-161','SDBG-161, SBI FDR 100% MARGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 09:41:30','2026-01-12 10:02:41'),(30,36,'NATIONAL INSTITUTE OF TECHNOLOGY WARANGAL','NITW/MICROSOFT 365 A3/GEM-O/2025-26/LOI','Cloud',126620.00,'2025-12-15','2027-02-14','ePBG','0408025BG0B00124','SBI','SD-164','SDBG-164, SBI FDR 100% MRAGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 09:44:44','2026-01-12 10:02:18'),(31,36,'BEST','DMM/T-1/GEN/02/T-TA77707/1045/2024-25','Cloud',12745136.00,'2024-05-29','2029-05-22','ePBG','024BG07241440006','YES BANK','SD-156','SDBG-156, YES BANK FDR 100% MARGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 09:50:04','2026-01-12 10:02:53'),(32,36,'DHARAMSHAL SMART CITY LIMITED','DSCL/SMART CLASS/2018-193-197','Hardware',1774200.00,'2024-07-25','2025-07-24','ePBG','024BC01242070010','YES BANK','SD-157','SDBG-157, YES BANK FDR 100% MARGIN','Received (SEPL)','2026-01-22','024BC01242070010','2026-01-07 09:53:40','2026-01-23 06:55:20'),(33,36,'THE RAJASTHAN CORPERATIVE BANK LIMITED','GEMC-511687769235393','Hardware',2057900.00,'2024-10-28','2030-01-27','ePBG','024BG01243020004','YES BANK','SD-158','SDBG-158, YES BANK FDR 100% MARGIN','Live EMD / ePBG',NULL,NULL,'2026-01-07 09:55:24','2026-01-12 10:02:59'),(34,36,'Electricity Connection Vjay City','F01','Others',3000.00,'2012-01-01','2050-01-01','Online Payment','F02','ICICI','SD-002','Electricity Connection Vjay City 812-815\nSD-50','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:34:30','2026-01-12 10:44:08'),(35,36,'Electricity connection vjay city','F02','Others',3000.00,'2015-01-01','2050-01-01','Online Payment','F01','ICICI','SD-001','Electricity connection vjay city 801-816\nSD - ','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:35:52','2026-01-12 10:43:53'),(36,36,'Kendriya Bhandar','F03','Others',20000.00,'2010-01-01','2030-01-01','Online Payment','F03','ICICI','SD-003','Kendriya Bhandar Contact Mr. Joshi','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:37:02','2026-01-12 10:44:24'),(37,36,'Nagar Nigam Jaipur','F04','Others',50000.00,'2017-01-01','2030-01-01','DD','F04','ICICI','SD-004','Nagar Nigam Jaipur security desposit','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:37:57','2026-01-12 10:44:37'),(38,36,'Sales Tax Department','F05','Others',3000.00,'2005-01-01','2030-01-01','FD','F05','POST OFFICE ','SD-005','Sales Tax Department - NSc - 3000','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:39:09','2026-01-12 10:44:54'),(39,36,'Plan Security Department Dharamshala','F06','Others',5943.00,'2019-01-01','2030-01-01','Online Payment','F06','SC','SD-006','Plan Security Department Dharamshala','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:40:23','2026-01-12 10:45:13'),(40,36,'Railtel corporatation of india ltd','F07/EOI-481','Others',200000.00,'2025-12-06','2028-12-06','Online Payment','F07-Online Payment','SC','SD-007','Railtail Empanelment emd fees which is non refundable cause the old empanelemnt emd amount 100000 is adjusted with the new empanelemt and the remaining amount has been paid via online method which is non refundable','Live EMD / ePBG',NULL,NULL,'2026-01-12 09:42:35','2026-01-12 10:45:40'),(41,9,'UP Electronics Corporation Limited Phase 2','UPLC:SW:3108:(2025-2026):1329:4008','Others',3312500.00,'2026-02-03','2031-02-03','ePBG',NULL,NULL,NULL,'UP Electronics Corporation Limited Phase 2 order as per same terms and condition Contract Value - 66250000+18%','To Be Created',NULL,NULL,'2026-02-03 11:05:20','2026-02-06 06:23:07');
/*!40000 ALTER TABLE `epbg` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `epbg_audit`
--

DROP TABLE IF EXISTS `epbg_audit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `epbg_audit` (
  `id` int NOT NULL AUTO_INCREMENT,
  `epbg_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `user_email` varchar(255) DEFAULT NULL,
  `user_name` varchar(255) DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `field_name` varchar(100) DEFAULT NULL,
  `old_value` text,
  `new_value` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_epbg` (`epbg_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `epbg_audit_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=288 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `epbg_audit`
--

LOCK TABLES `epbg_audit` WRITE;
/*!40000 ALTER TABLE `epbg_audit` DISABLE KEYS */;
INSERT INTO `epbg_audit` VALUES (1,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-07 09:50:04'),(2,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','In Process','2026-01-07 09:50:44'),(3,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed May 29 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-05-29','2026-01-07 09:50:44'),(4,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue May 22 2029 00:00:00 GMT+0000 (Coordinated Universal Time)','2029-05-22','2026-01-07 09:50:44'),(5,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','024BG07241440006','2026-01-07 09:50:44'),(6,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','YES BANK','2026-01-07 09:50:44'),(7,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-07 09:53:40'),(8,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-07 09:55:24'),(9,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','In Process','2026-01-07 09:55:52'),(10,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Mon Oct 28 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-10-28','2026-01-07 09:55:52'),(11,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Jan 27 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-01-27','2026-01-07 09:55:52'),(12,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','024BG01243020004','2026-01-07 09:55:52'),(13,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','YES BANK','2026-01-07 09:55:52'),(14,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','value','8059407.00','8059410.00','2026-01-07 10:07:42'),(15,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed May 21 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-05-21','2026-01-07 10:07:42'),(16,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Nov 15 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-11-15','2026-01-07 10:07:42'),(17,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-07 10:07:42'),(18,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-07 10:07:42'),(19,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','In Process','2026-01-07 10:08:56'),(20,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-07 10:08:56'),(21,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-07 10:08:56'),(22,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','CASH-02','2026-01-07 10:08:56'),(23,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','STANDARD CHARTERED','2026-01-07 10:08:56'),(24,13,7,'vikas@surbhi.net','SEPL - Vikas','update','status','Live EMD / ePBG','To Be Created','2026-01-12 08:53:57'),(25,13,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-12 08:53:57'),(26,13,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-12 08:53:57'),(27,13,7,'vikas@surbhi.net','SEPL - Vikas','update','sepl_entry_number','','','2026-01-12 08:53:57'),(28,13,7,'vikas@surbhi.net','SEPL - Vikas','update','status','Live EMD / ePBG','To Be Created','2026-01-12 08:56:24'),(29,13,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-12 08:56:24'),(30,13,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-12 08:56:24'),(31,13,7,'vikas@surbhi.net','SEPL - Vikas','update','status','To Be Created','Live EMD / ePBG','2026-01-12 08:56:28'),(32,13,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-12 08:56:28'),(33,13,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-12 08:56:28'),(34,17,7,'vikas@surbhi.net','SEPL - Vikas','update','status','Live EMD / ePBG','To Be Created','2026-01-12 09:22:04'),(35,17,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Fri Jan 27 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-01-27','2026-01-12 09:22:04'),(36,17,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Mon Apr 27 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-04-27','2026-01-12 09:22:04'),(37,17,7,'vikas@surbhi.net','SEPL - Vikas','update','sepl_entry_number','','','2026-01-12 09:22:04'),(38,17,7,'vikas@surbhi.net','SEPL - Vikas','update','status','To Be Created','Live EMD / ePBG','2026-01-12 09:22:18'),(39,17,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Fri Jan 27 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-01-27','2026-01-12 09:22:18'),(40,17,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Mon Apr 27 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-04-27','2026-01-12 09:22:18'),(41,17,7,'vikas@surbhi.net','SEPL - Vikas','update','sepl_entry_number','','SC-150','2026-01-12 09:22:18'),(42,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:34:30'),(43,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:35:52'),(44,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:37:02'),(45,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:37:57'),(46,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:39:09'),(47,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:40:23'),(48,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','create','record','none','created','2026-01-12 09:42:35'),(49,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','project_reference_number','EOI-481','F07/EOI-481','2026-01-12 09:43:24'),(50,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-06','2026-01-12 09:43:24'),(51,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Dec 06 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-06','2026-01-12 09:43:24'),(52,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','','2026-01-12 09:43:24'),(53,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','','2026-01-12 09:43:24'),(54,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','','2026-01-12 09:43:24'),(55,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 09:43:24'),(56,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 09:43:24'),(57,17,7,'vikas@surbhi.net','SEPL - Vikas','update','created_date','Fri Jan 27 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-01-27','2026-01-12 09:58:11'),(58,17,7,'vikas@surbhi.net','SEPL - Vikas','update','expiry_date','Mon Apr 27 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-04-27','2026-01-12 09:58:11'),(59,17,7,'vikas@surbhi.net','SEPL - Vikas','update','sepl_entry_number','SC-150','SD-150','2026-01-12 09:58:11'),(60,17,7,'vikas@surbhi.net','SEPL - Vikas','update','delivery_date','','','2026-01-12 09:58:11'),(61,17,7,'vikas@surbhi.net','SEPL - Vikas','update','receiving_reference','','','2026-01-12 09:58:11'),(62,4,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:09'),(63,4,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Mon Sep 05 2005 00:00:00 GMT+0000 (Coordinated Universal Time)','2005-09-05','2026-01-12 10:00:09'),(64,4,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Sep 06 2006 00:00:00 GMT+0000 (Coordinated Universal Time)','2006-09-06','2026-01-12 10:00:09'),(65,4,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-09','2026-01-12 10:00:09'),(66,4,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:09'),(67,4,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:09'),(68,5,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:15'),(69,5,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jun 15 2019 00:00:00 GMT+0000 (Coordinated Universal Time)','2019-06-15','2026-01-12 10:00:15'),(70,5,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Jun 15 2021 00:00:00 GMT+0000 (Coordinated Universal Time)','2021-06-15','2026-01-12 10:00:15'),(71,5,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-131','2026-01-12 10:00:15'),(72,5,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:15'),(73,5,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:15'),(74,9,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:20'),(75,9,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Oct 04 2018 00:00:00 GMT+0000 (Coordinated Universal Time)','2018-10-04','2026-01-12 10:00:20'),(76,9,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat Dec 04 2021 00:00:00 GMT+0000 (Coordinated Universal Time)','2021-12-04','2026-01-12 10:00:20'),(77,9,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-123','2026-01-12 10:00:20'),(78,9,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:20'),(79,9,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:20'),(80,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:26'),(81,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Nov 25 2021 00:00:00 GMT+0000 (Coordinated Universal Time)','2021-11-25','2026-01-12 10:00:26'),(82,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Jan 26 2022 00:00:00 GMT+0000 (Coordinated Universal Time)','2022-01-26','2026-01-12 10:00:26'),(83,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-143','2026-01-12 10:00:26'),(84,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:26'),(85,12,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:26'),(86,8,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:33'),(87,8,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Sep 26 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-09-26','2026-01-12 10:00:33'),(88,8,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Oct 11 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-10-11','2026-01-12 10:00:33'),(89,8,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-160','2026-01-12 10:00:33'),(90,8,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:33'),(91,8,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:33'),(92,10,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:43'),(93,10,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Fri Aug 21 2020 00:00:00 GMT+0000 (Coordinated Universal Time)','2020-08-21','2026-01-12 10:00:43'),(94,10,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat Oct 21 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-10-21','2026-01-12 10:00:43'),(95,10,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-137','2026-01-12 10:00:43'),(96,10,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:43'),(97,10,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:43'),(98,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:51'),(99,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Nov 19 2022 00:00:00 GMT+0000 (Coordinated Universal Time)','2022-11-19','2026-01-12 10:00:51'),(100,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Feb 19 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-02-19','2026-01-12 10:00:51'),(101,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-149','2026-01-12 10:00:51'),(102,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:51'),(103,16,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:51'),(104,7,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:00:57'),(105,7,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed Mar 09 2022 00:00:00 GMT+0000 (Coordinated Universal Time)','2022-03-09','2026-01-12 10:00:57'),(106,7,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Mar 09 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-03-09','2026-01-12 10:00:57'),(107,7,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-145','2026-01-12 10:00:57'),(108,7,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:00:57'),(109,7,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:00:57'),(110,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:01:04'),(111,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Mon Dec 20 2021 00:00:00 GMT+0000 (Coordinated Universal Time)','2021-12-20','2026-01-12 10:01:04'),(112,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu Mar 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-03-20','2026-01-12 10:01:04'),(113,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-144','2026-01-12 10:01:04'),(114,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:04'),(115,6,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:04'),(116,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','To Be Released (Expiry)','2026-01-12 10:01:11'),(117,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Jul 25 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-07-25','2026-01-12 10:01:11'),(118,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu Jul 24 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-07-24','2026-01-12 10:01:11'),(119,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-157','2026-01-12 10:01:11'),(120,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:11'),(121,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:11'),(122,18,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Feb 07 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-02-07','2026-01-12 10:01:19'),(123,18,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu May 07 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-05-07','2026-01-12 10:01:19'),(124,18,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-153','2026-01-12 10:01:19'),(125,18,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:19'),(126,18,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:19'),(127,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Feb 07 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-02-07','2026-01-12 10:01:26'),(128,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu May 07 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-05-07','2026-01-12 10:01:26'),(129,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-152','2026-01-12 10:01:26'),(130,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:26'),(131,19,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:26'),(132,26,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Mar 04 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-03-04','2026-01-12 10:01:31'),(133,26,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Jun 02 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-06-02','2026-01-12 10:01:31'),(134,26,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-154','2026-01-12 10:01:31'),(135,26,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:31'),(136,26,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:31'),(137,20,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue May 16 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-05-16','2026-01-12 10:01:38'),(138,20,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Fri Oct 16 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-10-16','2026-01-12 10:01:38'),(139,20,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-158','2026-01-12 10:01:38'),(140,20,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:38'),(141,20,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:38'),(142,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Aug 14 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-08-14','2026-01-12 10:01:45'),(143,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat Nov 14 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-11-14','2026-01-12 10:01:45'),(144,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-162','2026-01-12 10:01:45'),(145,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:45'),(146,11,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:45'),(147,24,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Aug 07 2021 00:00:00 GMT+0000 (Coordinated Universal Time)','2021-08-07','2026-01-12 10:01:52'),(148,24,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Nov 22 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-11-22','2026-01-12 10:01:52'),(149,24,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-101','2026-01-12 10:01:52'),(150,24,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:52'),(151,24,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:52'),(152,21,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Oct 03 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-10-03','2026-01-12 10:01:58'),(153,21,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Jan 03 2027 00:00:00 GMT+0000 (Coordinated Universal Time)','2027-01-03','2026-01-12 10:01:58'),(154,21,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-159','2026-01-12 10:01:58'),(155,21,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:01:58'),(156,21,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:01:58'),(157,22,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Oct 30 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-10-30','2026-01-12 10:02:05'),(158,22,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Fri Jan 29 2027 00:00:00 GMT+0000 (Coordinated Universal Time)','2027-01-29','2026-01-12 10:02:05'),(159,22,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-163','2026-01-12 10:02:05'),(160,22,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:05'),(161,22,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:05'),(162,15,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat May 21 2022 00:00:00 GMT+0000 (Coordinated Universal Time)','2022-05-21','2026-01-12 10:02:11'),(163,15,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Feb 14 2027 00:00:00 GMT+0000 (Coordinated Universal Time)','2027-02-14','2026-01-12 10:02:11'),(164,15,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-147','2026-01-12 10:02:11'),(165,15,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:11'),(166,15,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:11'),(167,30,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Mon Dec 15 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-15','2026-01-12 10:02:18'),(168,30,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Feb 14 2027 00:00:00 GMT+0000 (Coordinated Universal Time)','2027-02-14','2026-01-12 10:02:18'),(169,30,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-164','2026-01-12 10:02:18'),(170,30,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:18'),(171,30,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:18'),(172,27,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Nov 12 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-11-12','2026-01-12 10:02:26'),(173,27,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat May 11 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-05-11','2026-01-12 10:02:26'),(174,27,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-159','2026-01-12 10:02:26'),(175,27,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:26'),(176,27,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:26'),(177,28,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Nov 12 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-11-12','2026-01-12 10:02:34'),(178,28,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu May 11 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-05-11','2026-01-12 10:02:34'),(179,28,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-160','2026-01-12 10:02:34'),(180,28,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:34'),(181,28,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:34'),(182,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed May 21 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-05-21','2026-01-12 10:02:41'),(183,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Nov 15 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-11-15','2026-01-12 10:02:41'),(184,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-161','2026-01-12 10:02:41'),(185,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:41'),(186,29,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:41'),(187,25,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Sep 28 2023 00:00:00 GMT+0000 (Coordinated Universal Time)','2023-09-28','2026-01-12 10:02:47'),(188,25,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Dec 27 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-27','2026-01-12 10:02:47'),(189,25,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-127','2026-01-12 10:02:47'),(190,25,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:47'),(191,25,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:47'),(192,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Wed May 29 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-05-29','2026-01-12 10:02:53'),(193,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue May 22 2029 00:00:00 GMT+0000 (Coordinated Universal Time)','2029-05-22','2026-01-12 10:02:53'),(194,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-156','2026-01-12 10:02:53'),(195,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:02:53'),(196,31,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:02:53'),(197,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Mon Oct 28 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-10-28','2026-01-12 10:02:59'),(198,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sun Jan 27 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-01-27','2026-01-12 10:02:59'),(199,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-158','2026-01-12 10:03:00'),(200,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:03:00'),(201,33,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:03:00'),(202,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Fri Apr 16 2010 00:00:00 GMT+0000 (Coordinated Universal Time)','2010-04-16','2026-01-12 10:03:05'),(203,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Apr 16 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-04-16','2026-01-12 10:03:05'),(204,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-11','2026-01-12 10:03:05'),(205,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:03:05'),(206,14,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:03:05'),(207,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-06','2026-01-12 10:43:12'),(208,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Dec 06 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-06','2026-01-12 10:43:12'),(209,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','','2026-01-12 10:43:12'),(210,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','','2026-01-12 10:43:12'),(211,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','','2026-01-12 10:43:12'),(212,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','','2026-01-12 10:43:12'),(213,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','','2026-01-12 10:43:12'),(214,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:43:53'),(215,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Jan 01 2015 00:00:00 GMT+0000 (Coordinated Universal Time)','2015-01-01','2026-01-12 10:43:53'),(216,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat Jan 01 2050 00:00:00 GMT+0000 (Coordinated Universal Time)','2050-01-01','2026-01-12 10:43:53'),(217,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F01','2026-01-12 10:43:53'),(218,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','ICICI','2026-01-12 10:43:53'),(219,35,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-001','2026-01-12 10:43:53'),(220,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:44:08'),(221,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sun Jan 01 2012 00:00:00 GMT+0000 (Coordinated Universal Time)','2012-01-01','2026-01-12 10:44:08'),(222,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Sat Jan 01 2050 00:00:00 GMT+0000 (Coordinated Universal Time)','2050-01-01','2026-01-12 10:44:08'),(223,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F02','2026-01-12 10:44:08'),(224,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','ICICI','2026-01-12 10:44:08'),(225,34,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-002','2026-01-12 10:44:08'),(226,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:44:24'),(227,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Fri Jan 01 2010 00:00:00 GMT+0000 (Coordinated Universal Time)','2010-01-01','2026-01-12 10:44:24'),(228,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Jan 01 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-01-01','2026-01-12 10:44:24'),(229,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F03','2026-01-12 10:44:24'),(230,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','ICICI','2026-01-12 10:44:24'),(231,36,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-003','2026-01-12 10:44:24'),(232,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:44:37'),(233,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sun Jan 01 2017 00:00:00 GMT+0000 (Coordinated Universal Time)','2017-01-01','2026-01-12 10:44:37'),(234,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Jan 01 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-01-01','2026-01-12 10:44:37'),(235,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F04','2026-01-12 10:44:37'),(236,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','ICICI','2026-01-12 10:44:37'),(237,37,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-004','2026-01-12 10:44:37'),(238,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:44:54'),(239,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Jan 01 2005 00:00:00 GMT+0000 (Coordinated Universal Time)','2005-01-01','2026-01-12 10:44:54'),(240,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Jan 01 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-01-01','2026-01-12 10:44:54'),(241,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F05','2026-01-12 10:44:54'),(242,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','POST OFFICE ','2026-01-12 10:44:54'),(243,38,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-005','2026-01-12 10:44:54'),(244,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:45:13'),(245,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Tue Jan 01 2019 00:00:00 GMT+0000 (Coordinated Universal Time)','2019-01-01','2026-01-12 10:45:13'),(246,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Tue Jan 01 2030 00:00:00 GMT+0000 (Coordinated Universal Time)','2030-01-01','2026-01-12 10:45:13'),(247,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F06','2026-01-12 10:45:13'),(248,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','SC','2026-01-12 10:45:13'),(249,39,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-006','2026-01-12 10:45:13'),(250,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-12 10:45:40'),(251,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-06','2026-01-12 10:45:40'),(252,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Wed Dec 06 2028 00:00:00 GMT+0000 (Coordinated Universal Time)','2028-12-06','2026-01-12 10:45:40'),(253,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','reference_number','','F07-Online Payment','2026-01-12 10:45:40'),(254,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','issuing_bank','','SC','2026-01-12 10:45:40'),(255,40,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','sepl_entry_number','','SD-007','2026-01-12 10:45:40'),(256,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','To Be Released (Expiry)','Received (SEPL)','2026-01-23 06:55:20'),(257,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Thu Jul 25 2024 00:00:00 GMT+0000 (Coordinated Universal Time)','2024-07-25','2026-01-23 06:55:20'),(258,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Thu Jul 24 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-07-24','2026-01-23 06:55:20'),(259,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','delivery_date','','2026-01-22','2026-01-23 06:55:20'),(260,32,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','receiving_reference','','024BC01242070010','2026-01-23 06:55:20'),(261,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','status','Live EMD / ePBG','To Be Created','2026-01-30 08:00:49'),(262,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-30 08:00:49'),(263,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-30 08:00:49'),(264,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','status','To Be Created','Live EMD / ePBG','2026-01-30 08:01:28'),(265,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-30 08:01:28'),(266,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-30 08:01:28'),(267,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-30 08:02:09'),(268,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-30 08:02:09'),(269,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','delivery_date','','','2026-01-30 08:02:09'),(270,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','receiving_reference','','','2026-01-30 08:02:09'),(271,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','project_domain','Hardware','Licenses','2026-01-30 08:02:37'),(272,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20','2026-01-30 08:02:37'),(273,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20','2026-01-30 08:02:37'),(274,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','delivery_date','','','2026-01-30 08:02:37'),(275,13,9,'operations@surbhi.net','SEPL - Anchal Sharma','update','receiving_reference','','','2026-01-30 08:02:37'),(276,41,9,'operations@surbhi.net','SEPL - Anchal Sharma','create','record','none','created','2026-02-03 11:05:20'),(277,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','project_reference_number','UPLC:SW:3108:(2025-2026):1329:3003','UPLC:SW:3108:(2025-2026):1329:4008','2026-02-06 06:23:07'),(278,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','created_date','Tue Feb 03 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-03','2026-02-06 06:23:07'),(279,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','expiry_date','Mon Feb 03 2031 00:00:00 GMT+0000 (Coordinated Universal Time)','2031-02-03','2026-02-06 06:23:07'),(280,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','reference_number','','','2026-02-06 06:23:07'),(281,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','issuing_bank','','','2026-02-06 06:23:07'),(282,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','sepl_entry_number','','','2026-02-06 06:23:07'),(283,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','delivery_date','','','2026-02-06 06:23:07'),(284,41,54,'krati@surbhi.net','SEPL - Krati Jain','update','receiving_reference','','','2026-02-06 06:23:07'),(285,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','status','Live EMD / ePBG','To Be Released (Expiry)','2026-02-23 11:18:12'),(286,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','created_date','Sat Dec 20 2025 00:00:00 GMT+0000 (Coordinated Universal Time)','2025-12-20T00:00:00.000Z','2026-02-23 11:18:12'),(287,13,36,'raghu@surbhi.net','SEPL : Raghu Sharma','update','expiry_date','Fri Feb 20 2026 00:00:00 GMT+0000 (Coordinated Universal Time)','2026-02-20T00:00:00.000Z','2026-02-23 11:18:12');
/*!40000 ALTER TABLE `epbg_audit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `epbg_notifications`
--

DROP TABLE IF EXISTS `epbg_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `epbg_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `epbg_id` int NOT NULL,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text,
  `notification_type` enum('status_change','reminder','update') DEFAULT 'update',
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_epbg` (`epbg_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `epbg_notifications_ibfk_1` FOREIGN KEY (`epbg_id`) REFERENCES `epbg` (`id`) ON DELETE CASCADE,
  CONSTRAINT `epbg_notifications_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `epbg_notifications`
--

LOCK TABLES `epbg_notifications` WRITE;
/*!40000 ALTER TABLE `epbg_notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `epbg_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `epbg_status_history`
--

DROP TABLE IF EXISTS `epbg_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `epbg_status_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `epbg_id` int NOT NULL,
  `user_id` int NOT NULL,
  `old_status` enum('To Be Created','Live EMD / ePBG','To Be Released (Expiry)','Received (SEPL)') DEFAULT NULL,
  `new_status` enum('To Be Created','Live EMD / ePBG','To Be Released (Expiry)','Received (SEPL)') DEFAULT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_epbg_id` (`epbg_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `epbg_status_history_ibfk_1` FOREIGN KEY (`epbg_id`) REFERENCES `epbg` (`id`) ON DELETE CASCADE,
  CONSTRAINT `epbg_status_history_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=100 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `epbg_status_history`
--

LOCK TABLES `epbg_status_history` WRITE;
/*!40000 ALTER TABLE `epbg_status_history` DISABLE KEYS */;
INSERT INTO `epbg_status_history` VALUES (15,4,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 11:41:42'),(16,4,36,'To Be Released (Expiry)','Live EMD / ePBG','Status updated','2026-01-06 11:42:26'),(17,4,36,'Live EMD / ePBG','To Be Released (Expiry)','Status updated','2026-01-06 11:42:26'),(18,5,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 11:46:33'),(19,6,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 12:02:16'),(20,7,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 12:04:25'),(21,8,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 12:08:45'),(22,9,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 12:18:45'),(23,10,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 12:21:07'),(24,11,36,NULL,'To Be Created','ePBG created','2026-01-06 12:24:40'),(25,12,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-06 12:40:36'),(26,13,36,NULL,'To Be Created','ePBG created','2026-01-06 12:44:07'),(27,14,36,NULL,'To Be Created','ePBG created','2026-01-06 12:49:35'),(28,15,36,NULL,'To Be Created','ePBG created','2026-01-07 06:56:28'),(29,16,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-07 06:59:04'),(30,17,36,NULL,'To Be Created','ePBG created','2026-01-07 07:02:03'),(31,18,36,NULL,'To Be Created','ePBG created','2026-01-07 07:06:43'),(32,19,36,NULL,'To Be Created','ePBG created','2026-01-07 07:09:01'),(33,20,36,NULL,'To Be Created','ePBG created','2026-01-07 07:11:34'),(34,21,36,NULL,'To Be Created','ePBG created','2026-01-07 07:13:45'),(35,22,36,NULL,'To Be Created','ePBG created','2026-01-07 07:26:56'),(37,17,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:28:14'),(38,18,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:28:49'),(39,19,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:30:28'),(40,20,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:30:53'),(41,11,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:33:55'),(42,21,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:34:23'),(43,22,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:35:08'),(44,15,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:36:10'),(45,14,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 07:36:32'),(46,24,36,NULL,'To Be Created','ePBG created','2026-01-07 08:44:51'),(47,24,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 08:45:23'),(48,25,36,NULL,'To Be Created','ePBG created','2026-01-07 08:48:28'),(49,25,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 08:48:48'),(50,26,36,NULL,'To Be Created','ePBG created','2026-01-07 08:50:46'),(51,26,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 08:51:12'),(52,27,36,NULL,'To Be Created','ePBG created','2026-01-07 08:53:02'),(53,27,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 09:23:56'),(54,28,36,NULL,'To Be Created','ePBG created','2026-01-07 09:33:01'),(55,28,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 09:33:44'),(56,29,36,NULL,'To Be Created','ePBG created','2026-01-07 09:41:31'),(57,29,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 09:42:27'),(58,30,36,NULL,'To Be Created','ePBG created','2026-01-07 09:44:44'),(59,30,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 09:45:32'),(60,31,36,NULL,'To Be Created','ePBG created','2026-01-07 09:50:04'),(61,31,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 09:50:44'),(62,32,36,NULL,'To Be Released (Expiry)','ePBG created','2026-01-07 09:53:40'),(63,33,36,NULL,'To Be Created','ePBG created','2026-01-07 09:55:24'),(64,33,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 09:55:52'),(65,13,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-07 10:08:56'),(66,13,7,'Live EMD / ePBG','To Be Created','Status updated','2026-01-12 08:53:57'),(67,13,7,'Live EMD / ePBG','To Be Created','Status updated','2026-01-12 08:56:24'),(68,13,7,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 08:56:28'),(69,17,7,'Live EMD / ePBG','To Be Created','Status updated','2026-01-12 09:22:04'),(70,17,7,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 09:22:18'),(71,34,36,NULL,'To Be Created','ePBG created','2026-01-12 09:34:30'),(72,35,36,NULL,'To Be Created','ePBG created','2026-01-12 09:35:52'),(73,36,36,NULL,'To Be Created','ePBG created','2026-01-12 09:37:02'),(74,37,36,NULL,'To Be Created','ePBG created','2026-01-12 09:37:57'),(75,38,36,NULL,'To Be Created','ePBG created','2026-01-12 09:39:09'),(76,39,36,NULL,'To Be Created','ePBG created','2026-01-12 09:40:23'),(77,40,36,NULL,'To Be Created','ePBG created','2026-01-12 09:42:35'),(78,4,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:09'),(79,5,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:15'),(80,9,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:20'),(81,12,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:26'),(82,8,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:33'),(83,10,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:43'),(84,16,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:51'),(85,7,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:00:57'),(86,6,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:01:04'),(87,32,36,'To Be Released (Expiry)','To Be Released (Expiry)','Status updated','2026-01-12 10:01:11'),(88,35,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:43:53'),(89,34,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:44:08'),(90,36,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:44:24'),(91,37,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:44:37'),(92,38,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:44:54'),(93,39,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:45:13'),(94,40,36,'To Be Created','Live EMD / ePBG','Status updated','2026-01-12 10:45:40'),(95,32,36,'To Be Released (Expiry)','Received (SEPL)','Status updated','2026-01-23 06:55:20'),(96,13,9,'Live EMD / ePBG','To Be Created','Status updated','2026-01-30 08:00:49'),(97,13,9,'To Be Created','Live EMD / ePBG','Status updated','2026-01-30 08:01:28'),(98,41,9,NULL,'To Be Created','ePBG created','2026-02-03 11:05:20'),(99,13,36,'Live EMD / ePBG','To Be Released (Expiry)','Status updated','2026-02-23 11:18:12');
/*!40000 ALTER TABLE `epbg_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `insurance_notifications`
--

DROP TABLE IF EXISTS `insurance_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `insurance_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `claim_id` int DEFAULT NULL,
  `policy_id` int DEFAULT NULL,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text,
  `notification_type` enum('claim_update','policy_update','reminder') DEFAULT 'claim_update',
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `insurance_notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `insurance_notifications`
--

LOCK TABLES `insurance_notifications` WRITE;
/*!40000 ALTER TABLE `insurance_notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `insurance_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification_emails`
--

DROP TABLE IF EXISTS `notification_emails`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_emails` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `email` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_product_email` (`product_id`,`email`),
  KEY `idx_product_id` (`product_id`),
  CONSTRAINT `notification_emails_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_emails`
--

LOCK TABLES `notification_emails` WRITE;
/*!40000 ALTER TABLE `notification_emails` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification_emails` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `product_id` int NOT NULL,
  `status` enum('pending','sent','failed') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_product_id` (`product_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `notifications_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_history`
--

DROP TABLE IF EXISTS `product_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `changed_fields` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `product_history_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_history_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_history`
--

LOCK TABLES `product_history` WRITE;
/*!40000 ALTER TABLE `product_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_notifications`
--

DROP TABLE IF EXISTS `product_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `user_id` int NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `portal` varchar(50) DEFAULT 'products',
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_product` (`product_id`),
  CONSTRAINT `product_notifications_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_notifications_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_notifications`
--

LOCK TABLES `product_notifications` WRITE;
/*!40000 ALTER TABLE `product_notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `vendor` varchar(255) DEFAULT NULL,
  `purchase_date` date DEFAULT NULL,
  `expiry_date` date NOT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_expiry_date` (`expiry_date`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_customers`
--

DROP TABLE IF EXISTS `sepl_customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_customers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `alias` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_customers`
--

LOCK TABLES `sepl_customers` WRITE;
/*!40000 ALTER TABLE `sepl_customers` DISABLE KEYS */;
INSERT INTO `sepl_customers` VALUES (1,'Ministry of Defence','MOD','2026-01-07 13:27:03'),(2,'Indian Railways','IR','2026-01-07 13:27:03'),(3,'BSNL','Bharat Sanchar Nigam Limited','2026-01-07 13:27:03'),(4,'All India Institute Of Speech And Hearing (aiish)','AIISH','2026-01-07 13:27:03');
/*!40000 ALTER TABLE `sepl_customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_funnel_stages`
--

DROP TABLE IF EXISTS `sepl_funnel_stages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_funnel_stages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `stage_name` varchar(100) NOT NULL,
  `stage_order` int NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_funnel_stages`
--

LOCK TABLES `sepl_funnel_stages` WRITE;
/*!40000 ALTER TABLE `sepl_funnel_stages` DISABLE KEYS */;
INSERT INTO `sepl_funnel_stages` VALUES (1,'New / Identified',1,1,'2026-01-28 05:35:56'),(2,'Bid Submitted',2,1,'2026-01-28 05:35:56'),(3,'Under Evaluation',3,1,'2026-01-28 05:35:56'),(4,'Negotiation',4,1,'2026-01-28 05:35:56'),(5,'Won',5,1,'2026-01-28 05:35:56'),(6,'Lost',6,1,'2026-01-28 05:35:56');
/*!40000 ALTER TABLE `sepl_funnel_stages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_notifications`
--

DROP TABLE IF EXISTS `sepl_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `opportunity_id` int NOT NULL,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text,
  `notification_type` enum('status_change','owner_assigned','stage_moved','archived') DEFAULT 'status_change',
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_opportunity` (`opportunity_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `sepl_notifications_ibfk_1` FOREIGN KEY (`opportunity_id`) REFERENCES `sepl_opportunities` (`id`) ON DELETE CASCADE,
  CONSTRAINT `sepl_notifications_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_notifications`
--

LOCK TABLES `sepl_notifications` WRITE;
/*!40000 ALTER TABLE `sepl_notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `sepl_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_oems`
--

DROP TABLE IF EXISTS `sepl_oems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_oems` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_oems`
--

LOCK TABLES `sepl_oems` WRITE;
/*!40000 ALTER TABLE `sepl_oems` DISABLE KEYS */;
INSERT INTO `sepl_oems` VALUES (1,'Microsoft','2026-01-07 13:27:03'),(2,'Cisco','2026-01-07 13:27:03'),(3,'Palo Alto','2026-01-07 13:27:03'),(4,'Fortinet','2026-01-07 13:27:03'),(5,'AWS','2026-01-07 13:27:03');
/*!40000 ALTER TABLE `sepl_oems` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_opportunities`
--

DROP TABLE IF EXISTS `sepl_opportunities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_opportunities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `customer_name` varchar(255) DEFAULT NULL,
  `customer_alias` varchar(255) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `tender_number` varchar(100) DEFAULT NULL,
  `tender_name` varchar(500) DEFAULT NULL,
  `tender_publish_date` date DEFAULT NULL,
  `requirement_type` varchar(100) DEFAULT NULL,
  `pre_bid_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `submission_end_date` date DEFAULT NULL,
  `estimated_value` decimal(15,2) DEFAULT '0.00',
  `contract_year` int DEFAULT '0',
  `contract_month` int DEFAULT '0',
  `ra` decimal(15,2) DEFAULT '0.00',
  `emd` decimal(15,2) DEFAULT '0.00',
  `emd_value` varchar(50) DEFAULT NULL,
  `product_name` varchar(255) DEFAULT NULL,
  `oem_name` varchar(255) DEFAULT NULL,
  `quantity` int DEFAULT '0',
  `oic_name` varchar(255) DEFAULT NULL,
  `case_owner_email` varchar(255) DEFAULT NULL,
  `case_owner_name` varchar(255) DEFAULT NULL,
  `case_owners` json DEFAULT NULL,
  `eligible` tinyint(1) DEFAULT '1',
  `remarks` text,
  `created_date` date DEFAULT NULL,
  `current_stage` varchar(100) DEFAULT 'New / Identified',
  `status` enum('Bucket-Active','Bucket-Cold','Ongoing-Active','Submitted','Won','Lost','Drop','Archived') DEFAULT 'Bucket-Active',
  `loss_reason` text,
  `archived_reason` text,
  `assigned_owner_id` int DEFAULT NULL,
  `assigned_owner_name` varchar(255) DEFAULT NULL,
  `assigned_owner_email` varchar(255) DEFAULT NULL,
  `created_by_id` int DEFAULT NULL,
  `created_by_email` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `pricing_model` varchar(50) DEFAULT NULL,
  `quotation_amount` decimal(15,2) DEFAULT NULL,
  `gst_inclusive` tinyint(1) DEFAULT '1',
  `submission_date` date DEFAULT NULL,
  `l1_cost` decimal(18,2) DEFAULT NULL COMMENT 'L1 (lowest) competitor bid cost',
  `l1_company_name` varchar(255) DEFAULT NULL COMMENT 'L1 (lowest) competitor company name',
  PRIMARY KEY (`id`),
  KEY `idx_status` (`status`),
  KEY `idx_customer_name` (`customer_name`),
  KEY `idx_tender_number` (`tender_number`),
  KEY `idx_case_owner_email` (`case_owner_email`),
  KEY `idx_created_at` (`created_at`),
  KEY `created_by_id` (`created_by_id`),
  KEY `assigned_owner_id` (`assigned_owner_id`),
  CONSTRAINT `sepl_opportunities_ibfk_1` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `sepl_opportunities_ibfk_2` FOREIGN KEY (`assigned_owner_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_opportunities`
--

LOCK TABLES `sepl_opportunities` WRITE;
/*!40000 ALTER TABLE `sepl_opportunities` DISABLE KEYS */;
INSERT INTO `sepl_opportunities` VALUES (1,'Guj Info Petro Limited','GIPL','Gujarat','Gandhinagar','GIPL/Cloud Hosting/PBRMC/25-26/48','Cloud-Based Hosting Services for Porbandar Municipal  Corporation ERP Website. ','2026-01-30','Cloud',NULL,'2026-02-09','2026-02-09',0.00,NULL,NULL,NULL,NULL,NULL,'Cloud','Microsoft',1,NULL,NULL,NULL,NULL,1,'[03/02/2026 - User: SEPL - Anchal Sharma] Need to pay portal fee to participate on this bid\nNeed to pay bid processing fee 1770','2026-02-03','New / Identified','Bucket-Active',NULL,NULL,NULL,NULL,NULL,9,'operations@surbhi.net','2026-02-03 12:31:19','2026-02-04 08:50:38',NULL,NULL,1,'2026-02-03',NULL,NULL),(2,'Maharashtra Jeevan Pradhikaran ','MJP-SKY','Maharashtra','Mumbai','GEM/2026/B/7133580','Selection of Cloud Service Provider (CSP) / Managed Service Provider (MSP) for hosting of newly Developed Software  Application by Maharashtra Jeevan Pradhikaran on Cloud Infrastructure ','2026-01-27','Cloud','2026-01-30','2026-02-13','2026-02-13',0.00,3,NULL,NULL,1.00,'138000','Cloud','Microsoft',NULL,NULL,NULL,NULL,NULL,1,NULL,'2026-02-04','New / Identified','Bucket-Active',NULL,NULL,NULL,NULL,NULL,9,'operations@surbhi.net','2026-02-04 08:53:43','2026-02-04 08:53:43',NULL,NULL,1,'2026-02-04',NULL,NULL),(3,'Maharashtra Information Technology','MahaIT','Maharashtra','Mumbai','2026_ITD_1265216_1','Request for Proposal (RFP) for Selection of Managed Service Provider  (MSP) for Cloud Hosting Services for MahaIT','2026-01-01','Cloud','2026-01-16','2026-03-13','2026-02-13',12500000.00,3,NULL,NULL,NULL,NULL,'Cloud','Microsoft',NULL,NULL,NULL,NULL,NULL,0,NULL,'2026-02-04','New / Identified','Ongoing-Active',NULL,NULL,NULL,'SEPL : Siddharth Agarwal','siddharth@surbhi.net',9,'operations@surbhi.net','2026-02-04 08:58:23','2026-02-04 08:58:50',NULL,NULL,1,'2026-02-04',NULL,NULL);
/*!40000 ALTER TABLE `sepl_opportunities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_products`
--

DROP TABLE IF EXISTS `sepl_products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_products`
--

LOCK TABLES `sepl_products` WRITE;
/*!40000 ALTER TABLE `sepl_products` DISABLE KEYS */;
INSERT INTO `sepl_products` VALUES (1,'Cloud','2026-01-07 13:27:03'),(2,'Firewall','2026-01-07 13:27:03'),(3,'Load Balancer','2026-01-07 13:27:03'),(4,'Network Switch','2026-01-07 13:27:03'),(5,'Security Appliance','2026-01-07 13:27:03');
/*!40000 ALTER TABLE `sepl_products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepl_stage_history`
--

DROP TABLE IF EXISTS `sepl_stage_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepl_stage_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `opportunity_id` int NOT NULL,
  `from_stage` varchar(100) DEFAULT NULL,
  `to_stage` varchar(100) NOT NULL,
  `moved_by_id` int DEFAULT NULL,
  `moved_by_email` varchar(255) DEFAULT NULL,
  `moved_by_name` varchar(255) DEFAULT NULL,
  `remarks` text,
  `moved_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_opportunity_id` (`opportunity_id`),
  KEY `moved_by_id` (`moved_by_id`),
  CONSTRAINT `sepl_stage_history_ibfk_1` FOREIGN KEY (`opportunity_id`) REFERENCES `sepl_opportunities` (`id`) ON DELETE CASCADE,
  CONSTRAINT `sepl_stage_history_ibfk_2` FOREIGN KEY (`moved_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepl_stage_history`
--

LOCK TABLES `sepl_stage_history` WRITE;
/*!40000 ALTER TABLE `sepl_stage_history` DISABLE KEYS */;
INSERT INTO `sepl_stage_history` VALUES (1,1,NULL,'New / Identified',9,'operations@surbhi.net','SEPL - Anchal Sharma','Opportunity created','2026-02-03 12:31:19'),(2,2,NULL,'New / Identified',9,'operations@surbhi.net','SEPL - Anchal Sharma','Opportunity created','2026-02-04 08:53:43'),(3,3,NULL,'New / Identified',9,'operations@surbhi.net','SEPL - Anchal Sharma','Opportunity created','2026-02-04 08:58:23');
/*!40000 ALTER TABLE `sepl_stage_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `task_history`
--

DROP TABLE IF EXISTS `task_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `task_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `task_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `changed_fields` json DEFAULT NULL,
  `comment` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_task` (`task_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `task_history_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `task_history_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=76 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task_history`
--

LOCK TABLES `task_history` WRITE;
/*!40000 ALTER TABLE `task_history` DISABLE KEYS */;
INSERT INTO `task_history` VALUES (69,14,7,'updated','{\"due_at\": {\"to\": \"2026-02-26 02:59:00\", \"from\": \"2026-02-25T21:29:00.000Z\"}, \"notify\": {\"to\": true, \"from\": 1}}',NULL,'2026-02-23 12:00:42'),(70,14,7,'collaborators_updated','{\"added_users\": \"harsh@surbhi.net\"}',NULL,'2026-02-23 12:00:42'),(71,14,7,'updated','{\"due_at\": {\"to\": \"2026-02-26 08:29:00\", \"from\": \"2026-02-26T02:59:00.000Z\"}, \"notify\": {\"to\": true, \"from\": 1}}',NULL,'2026-02-23 12:22:09'),(72,14,7,'updated','{\"due_at\": {\"to\": \"2026-02-26 13:59:00\", \"from\": \"2026-02-26T08:29:00.000Z\"}, \"notify\": {\"to\": true, \"from\": 1}}',NULL,'2026-02-23 12:25:47'),(73,14,7,'collaborators_updated','{\"added_users\": \"vikas@surbhi.net\"}',NULL,'2026-02-23 12:25:47'),(74,14,7,'updated','{\"due_at\": {\"to\": \"2026-02-26 19:29:00\", \"from\": \"2026-02-26T13:59:00.000Z\"}, \"notify\": {\"to\": true, \"from\": 1}}',NULL,'2026-02-23 12:35:18'),(75,14,7,'updated','{\"due_at\": {\"to\": \"2026-02-27 00:59:00\", \"from\": \"2026-02-26T19:29:00.000Z\"}, \"notify\": {\"to\": true, \"from\": 1}}',NULL,'2026-02-23 12:39:20');
/*!40000 ALTER TABLE `task_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `task_notification_emails`
--

DROP TABLE IF EXISTS `task_notification_emails`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `task_notification_emails` (
  `id` int NOT NULL AUTO_INCREMENT,
  `task_id` int NOT NULL,
  `email` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_task_email` (`task_id`,`email`),
  CONSTRAINT `task_notification_emails_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=125 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task_notification_emails`
--

LOCK TABLES `task_notification_emails` WRITE;
/*!40000 ALTER TABLE `task_notification_emails` DISABLE KEYS */;
INSERT INTO `task_notification_emails` VALUES (110,13,'harsh@surbhi.net','2026-02-23 11:52:46'),(122,14,'harsh@surbhi.net','2026-02-23 12:39:20'),(123,14,'lakshya@surbhi.net','2026-02-23 12:39:20'),(124,14,'vikas@surbhi.net','2026-02-23 12:39:20');
/*!40000 ALTER TABLE `task_notification_emails` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `task_notifications`
--

DROP TABLE IF EXISTS `task_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `task_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `task_id` int NOT NULL,
  `user_id` int NOT NULL,
  `status` enum('scheduled','sent','pending','failed') DEFAULT 'scheduled',
  `frequency` enum('once','hourly','daily','weekly','monthly') DEFAULT 'once',
  `scheduled_for` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `is_read` tinyint(1) DEFAULT '0',
  `portal` varchar(50) DEFAULT 'tasks',
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_task` (`task_id`),
  CONSTRAINT `task_notifications_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `task_notifications_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=108 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task_notifications`
--

LOCK TABLES `task_notifications` WRITE;
/*!40000 ALTER TABLE `task_notifications` DISABLE KEYS */;
INSERT INTO `task_notifications` VALUES (101,13,7,'scheduled','once','2026-02-25 23:59:00','2026-02-23 11:52:46',0,'tasks'),(102,14,7,'scheduled','once','2026-02-25 21:29:00','2026-02-23 11:59:22',0,'tasks'),(103,14,7,'scheduled','once','2026-02-26 02:59:00','2026-02-23 12:00:42',0,'tasks'),(104,14,7,'scheduled','once','2026-02-26 08:29:00','2026-02-23 12:22:09',0,'tasks'),(105,14,7,'scheduled','once','2026-02-26 13:59:00','2026-02-23 12:25:47',0,'tasks'),(106,14,7,'scheduled','once','2026-02-26 19:29:00','2026-02-23 12:35:18',0,'tasks'),(107,14,7,'scheduled','once','2026-02-27 00:59:00','2026-02-23 12:39:20',0,'tasks');
/*!40000 ALTER TABLE `task_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tasks`
--

DROP TABLE IF EXISTS `tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tasks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text,
  `due_at` datetime NOT NULL,
  `notify` tinyint(1) DEFAULT '1',
  `frequency` enum('once','hourly','daily','weekly','monthly') DEFAULT 'once',
  `notification_email` varchar(255) DEFAULT NULL,
  `severity` enum('High','Medium','Low') DEFAULT 'Medium',
  `status` enum('pending','done') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_due` (`user_id`,`due_at`),
  CONSTRAINT `tasks_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tasks`
--

LOCK TABLES `tasks` WRITE;
/*!40000 ALTER TABLE `tasks` DISABLE KEYS */;
INSERT INTO `tasks` VALUES (13,7,'test','test','2026-02-25 23:59:00',1,'once','vikas@surbhi.net','Medium','pending','2026-02-23 11:52:46','2026-02-23 11:52:46'),(14,7,'test','test','2026-02-27 00:59:00',1,'once','vikas@surbhi.net','Medium','pending','2026-02-23 11:59:22','2026-02-23 12:39:20');
/*!40000 ALTER TABLE `tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_permissions`
--

DROP TABLE IF EXISTS `user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_permissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `can_view_products` tinyint(1) DEFAULT '0',
  `can_view_tasks` tinyint(1) DEFAULT '0',
  `can_view_emd` tinyint(1) DEFAULT '0',
  `is_admin` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `can_view_insurance` tinyint(1) DEFAULT '0',
  `can_create_products` tinyint(1) DEFAULT '0',
  `can_delete_products` tinyint(1) DEFAULT '0',
  `can_create_tasks` tinyint(1) DEFAULT '0',
  `can_delete_tasks` tinyint(1) DEFAULT '0',
  `can_create_emd` tinyint(1) DEFAULT '0',
  `can_delete_emd` tinyint(1) DEFAULT '0',
  `can_process_emd` tinyint(1) DEFAULT '0',
  `can_approve_emd` tinyint(1) DEFAULT '0',
  `can_create_insurance` tinyint(1) DEFAULT '0',
  `can_delete_insurance` tinyint(1) DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `can_view_sepl` tinyint(1) DEFAULT '0',
  `can_create_sepl` tinyint(1) DEFAULT '0',
  `can_delete_sepl` tinyint(1) DEFAULT '0',
  `can_view_billing_portal` tinyint(1) DEFAULT '0',
  `can_create_billing_portal` tinyint(1) DEFAULT '0',
  `can_delete_billing_portal` tinyint(1) DEFAULT '0',
  `can_view_tasktracker` tinyint(1) DEFAULT '0',
  `can_create_tasktracker` tinyint(1) DEFAULT '0',
  `can_delete_tasktracker` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `user_permissions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=77 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_permissions`
--

LOCK TABLES `user_permissions` WRITE;
/*!40000 ALTER TABLE `user_permissions` DISABLE KEYS */;
INSERT INTO `user_permissions` VALUES (1,7,1,1,1,1,'2025-12-30 06:38:38','2026-02-24 09:19:49',1,0,0,0,0,0,0,1,1,0,0,1,1,1,1,1,1,1,1,0,0),(2,40,1,1,1,1,'2025-12-30 07:24:35','2026-01-29 10:10:10',1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,1,0,0),(3,8,1,1,1,0,'2025-12-30 07:26:03','2026-02-11 06:23:04',1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,1,0,0),(4,9,0,0,1,0,'2025-12-30 08:27:45','2026-02-24 07:35:14',0,0,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0),(5,13,1,1,1,1,'2026-01-02 11:56:42','2026-02-24 08:34:56',1,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0),(7,22,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(8,24,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(9,38,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(10,35,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(11,49,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(12,29,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(13,12,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(14,26,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(15,39,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(16,31,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(17,23,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(18,27,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(19,28,1,0,1,0,'2026-01-03 04:42:44','2026-01-19 05:51:23',0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0),(20,11,0,0,0,1,'2026-01-03 04:42:44','2026-01-30 11:06:58',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(21,33,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(22,16,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(23,10,0,0,1,0,'2026-01-03 04:42:44','2026-01-06 07:54:54',0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0),(24,15,0,0,0,0,'2026-01-03 04:42:44','2026-01-13 09:50:19',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(25,20,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(26,42,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(27,17,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(28,18,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(29,37,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(30,21,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(31,34,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(32,43,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(33,30,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(34,25,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(35,44,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(36,14,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(37,41,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(38,47,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(39,36,0,0,1,0,'2026-01-03 04:42:44','2026-02-04 04:56:14',0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0),(40,1,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(41,2,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(42,3,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(43,4,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(44,5,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(45,6,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(46,45,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(47,48,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(48,46,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(49,32,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(50,19,0,0,0,0,'2026-01-03 04:42:44','2026-01-03 04:47:11',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(72,52,0,0,0,0,'2026-01-31 05:28:29','2026-01-31 05:28:35',0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0),(73,53,0,0,0,0,'2026-01-31 05:28:29','2026-01-31 05:28:29',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(74,54,0,0,1,0,'2026-01-31 05:28:29','2026-02-24 09:26:16',1,0,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0),(75,55,0,0,0,0,'2026-01-31 05:28:29','2026-01-31 05:28:29',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),(76,56,1,1,1,1,'2026-02-23 11:06:34','2026-02-24 09:24:49',1,0,0,0,0,1,0,0,1,0,0,1,1,0,0,1,0,0,1,0,0);
/*!40000 ALTER TABLE `user_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `azure_oid` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `azure_oid` (`azure_oid`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_email` (`email`),
  KEY `idx_azure_oid` (`azure_oid`)
) ENGINE=InnoDB AUTO_INCREMENT=57 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'demo-1766994442350','test@example.com','test',NULL,'2025-12-29 07:47:22','2025-12-29 07:47:22'),(2,'demo-1766994448607','user@example.com','user',NULL,'2025-12-29 07:47:28','2025-12-29 07:47:28'),(3,'demo-1766994649919','test@email.com','test',NULL,'2025-12-29 07:50:49','2025-12-29 07:50:49'),(4,'demo-1767001935456','test@1234','test',NULL,'2025-12-29 09:52:15','2025-12-29 09:52:15'),(5,'demo-1767002187511','testuser@example.com','testuser',NULL,'2025-12-29 09:56:27','2025-12-29 09:56:27'),(6,'demo-1767002257141','test@gmail.com','test',NULL,'2025-12-29 09:57:37','2025-12-29 09:57:37'),(7,'37ebd676-9bc5-43b9-b0e9-e2a3c5f3cd32','vikas@surbhi.net','SEPL - Vikas','2026-02-18 05:38:43','2025-12-29 11:03:26','2026-02-18 05:38:43'),(8,'968803d7-0471-4a53-b81e-1447878609f3','lakshya@surbhi.net','SEPL - Lakshya Methi','2026-02-23 06:17:28','2025-12-29 11:15:40','2026-02-23 06:17:28'),(9,'cef9a7a9-a0f4-40d4-b3fe-90cdc25a5403','operations@surbhi.net','SEPL - Anchal Sharma','2026-02-13 11:56:34','2025-12-29 11:44:24','2026-02-13 11:56:34'),(10,'62b94592-b357-4598-b27b-10676728f6d8','accounts@surbhi.net','SEPL : Accounts Department','2026-01-06 12:55:46','2025-12-30 07:24:16','2026-01-06 12:55:46'),(11,'55b4733b-43ae-4815-b93d-f8a368110bfa','admin@greenwelljaipur.onmicrosoft.com','Mukesh Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(12,'235a6355-2bc8-4187-93f5-f7c645a04456','admin@surbhi.net','SEPL Admin',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(13,'983d2586-6c1e-4c9b-9611-adb13948355c','agarwal@surbhi.net','Mukesh Agarwal','2026-01-12 10:29:21','2025-12-30 07:24:16','2026-01-12 10:29:21'),(14,'b8ee2474-c2b3-4cb4-b8a4-bb8bfc68350c','babita@surbhi.net','SEPL : Babita Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(15,'63538f80-734d-4793-9f5f-4ceddb7b31c0','cert.aayush@greenwelljaipur.onmicrosoft.com','Ayush Lohiya',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(16,'61a9fa13-dd0e-4816-8352-c38cff93428f','cert.devanshi@greenwelljaipur.onmicrosoft.com','Devanshi Shukla',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(17,'7e235436-7cb4-4c48-917d-0d23eadc17e5','cert.nikita@greenwelljaipur.onmicrosoft.com','Nikita Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(18,'96171752-bb78-4bdd-9a9f-10cdf5068294','cert.niraj@greenwelljaipur.onmicrosoft.com','Niraj Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(19,'f7edb7c5-a216-45d6-8859-c95fa75569a9','cert.shreyanshi@greenwelljaipur.onmicrosoft.com','Shreyanshi Shukla',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(20,'63ace573-1b66-415a-a24d-d451f1fd66f1','cert.sid@greenwelljaipur.onmicrosoft.com','Siddharth Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(21,'9be5e92f-d48b-40e0-bcb7-a9a608073cc7','cert.somil@greenwelljaipur.onmicrosoft.com','Somil Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(22,'029b1408-595e-454b-84c5-9e51cd154808','cert.suchita@greenwelljaipur.onmicrosoft.com','Suchita Singh',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(23,'4dfbd60a-6b1e-41eb-bad5-4306482ad2dc','chetan@surbhi.net','SEPL - Chetan',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(24,'077c08a1-06b7-4bee-8003-4819ff349fb5','cloud@surbhi.net','SEPL - Cloud Team',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(25,'aeb02a41-fdbb-4448-86f8-8849af21babe','cto@surbhi.net','SEPL - CTO',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(26,'2b3b139c-eee7-4701-b97f-1f1325eb08a1','dilip.banerjee@surbhi.net','SEPL : Dilip Banerjee',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(27,'53816907-2c48-409c-91c4-b017f555f139','eresponse@surbhi.net','SEPL : EResponse',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(28,'5486db99-56e7-4a0f-bbd2-cf12b4753609','harit@surbhi.net','SEPL - Harit Sharma','2026-02-04 09:18:02','2025-12-30 07:24:16','2026-02-04 09:18:02'),(29,'1758cf19-92ba-4519-82da-ae1e090645cd','hr@surbhi.net','SEPL - Human Resource',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(30,'a749ff65-ead8-422d-af93-c4f3599802ac','info@cloudedge.co.in','Team CloudEdge',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(31,'3b3ac660-8741-43bc-a618-89757bc7b5c0','info@surbhi.net','SEPL : Info',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(32,'f7cc75ff-f9ea-4710-9188-8d2956bedd80','minhal@surbhi.net','SEPL - Minhal Mehndi',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(33,'57221a80-b677-4e4c-b952-bf2f59b4a5d9','mohit@surbhi.net','SEPL : Mohit Gupta',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(34,'9ecee754-a9d6-456d-a0c1-0f1cdd2b704f','poc@surbhi.net','SEPL POC Account',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(35,'165df235-fec9-4171-9ca7-1b7942b0d572','projects@surbhi.net','SEPL - Project Team',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(36,'cceeecc0-037f-400f-b0e2-be31b9ac63ca','raghu@surbhi.net','SEPL : Raghu Sharma','2026-02-23 11:14:32','2025-12-30 07:24:16','2026-02-23 11:14:32'),(37,'991f5762-aac5-43e8-ab84-ab4f66374271','sales@surbhi.net','SEPL',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(38,'0b7e7e12-40b8-4b70-9674-0f5d1ddddeb7','sid@cloudedge.co.in','Siddharth Agarwal',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(39,'30e57702-a003-44cf-8acc-5186c1d6d2f4','siddapple91@gmail.com','siddapple91@gmail.com',NULL,'2025-12-30 07:24:16','2025-12-30 07:24:16'),(40,'addf291b-0e0e-4128-b553-6834132b7de1','siddharth@surbhi.net','SEPL : Siddharth Agarwal','2026-02-23 04:44:17','2025-12-30 07:24:16','2026-02-23 04:44:17'),(41,'c38b387c-56d0-42f7-bd49-13e869e37ea4','specialist@surbhi.net','SEPL - Solution Specialist',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(42,'6e7a1632-859d-4fd9-a4ef-c819c611c56f','suchita@surbhi.net','SEPL - Suchita Singh',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(43,'a09a8f8e-1d81-41ec-8f06-61ae492be0d4','support@cloudedge.co.in','CloudEdge - Support',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(44,'b391f600-55fd-44df-a5de-4c28753e49da','support@surbhi.net','SEPL : Service &  Support',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(45,'df40308c-9cd8-49e0-8562-f01b75dc090c','swapnil@surbhi.net','SEPL - Swapnil',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(46,'f4fdac6a-f895-4081-b20e-9a929ef35007','talent@surbhi.net','Talent Acquisition - SEPL',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(47,'c69697f8-7822-41f0-9dd5-f7b214f9fed1','tech@surbhi.net','SEPL - Sujeet',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(48,'f3eb07fe-fda9-44e9-afb6-cc91460cec7a','tenders@surbhi.net','SEPL - Meenakshi',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(49,'16ab3e74-8d03-4a4a-9804-9705f08f3061','vineet@surbhi.net','SEPL - Vineet Saxena',NULL,'2025-12-30 07:24:17','2025-12-30 07:24:17'),(52,'0693b4f0-c103-4bb9-9469-6f2a8391eec2','hemant@surbhi.net','SEPL - Hemant Wani',NULL,'2026-01-31 05:28:28','2026-01-31 05:28:28'),(53,'2f526057-4a9d-494e-9cc8-3717e29c27d9','hrd@surbhi.net','SEPL HR Department',NULL,'2026-01-31 05:28:29','2026-01-31 05:28:29'),(54,'43df3264-bfec-472e-905e-a486ed4b1546','krati@surbhi.net','SEPL - Krati Jain','2026-02-17 12:33:24','2026-01-31 05:28:29','2026-02-17 12:33:24'),(55,'6e74eb2e-6614-4e32-88d1-1e9b60284194','nishi@surbhi.net','SEPL - Nishi Mahajan',NULL,'2026-01-31 05:28:29','2026-01-31 05:28:29'),(56,'fca472f7-c651-498f-8e08-6fea659e67de','harsh@surbhi.net','SEPL - Harsh Jain','2026-02-23 11:13:33','2026-02-23 11:06:34','2026-02-23 11:13:33');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-02-24 12:15:38
