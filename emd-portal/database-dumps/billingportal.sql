-- MySQL dump 10.13  Distrib 8.0.45, for Linux (x86_64)
--
-- Host: localhost    Database: billingportal
-- ------------------------------------------------------
-- Server version	8.0.45-0ubuntu0.22.04.1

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
-- Table structure for table `billing_entries`
--

DROP TABLE IF EXISTS `billing_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `billing_entries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `billing_year` int NOT NULL,
  `billing_month` int NOT NULL,
  `portal_billing` decimal(15,2) NOT NULL DEFAULT '0.00',
  `purchase_billing` decimal(15,2) NOT NULL DEFAULT '0.00',
  `sales_billing` decimal(15,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_project_year_month` (`project_id`,`billing_year`,`billing_month`),
  KEY `idx_project_id` (`project_id`),
  KEY `idx_year_month` (`billing_year`,`billing_month`),
  CONSTRAINT `fk_billing_entries_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `billing_entries`
--

LOCK TABLES `billing_entries` WRITE;
/*!40000 ALTER TABLE `billing_entries` DISABLE KEYS */;
INSERT INTO `billing_entries` VALUES (3,6,2025,2,0.00,166.55,180.00,'2026-03-26 06:33:12','2026-03-31 05:12:31');
/*!40000 ALTER TABLE `billing_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `billing_entry_items`
--

DROP TABLE IF EXISTS `billing_entry_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `billing_entry_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `billing_entry_id` int NOT NULL,
  `project_item_id` int NOT NULL,
  `billing_type` enum('portal','sales','purchase') COLLATE utf8mb4_unicode_ci NOT NULL,
  `price_entered` decimal(15,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_entry_item_type` (`billing_entry_id`,`project_item_id`,`billing_type`),
  KEY `fk_billing_items_item` (`project_item_id`),
  KEY `idx_billing_entry_id` (`billing_entry_id`),
  CONSTRAINT `fk_billing_items_entry` FOREIGN KEY (`billing_entry_id`) REFERENCES `billing_entries` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_billing_items_item` FOREIGN KEY (`project_item_id`) REFERENCES `project_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `billing_entry_items`
--

LOCK TABLES `billing_entry_items` WRITE;
/*!40000 ALTER TABLE `billing_entry_items` DISABLE KEYS */;
INSERT INTO `billing_entry_items` VALUES (25,3,3,'sales',20.00,'2026-03-26 07:03:32'),(26,3,4,'sales',20.00,'2026-03-26 07:03:32'),(27,3,7,'sales',20.00,'2026-03-26 07:03:32'),(28,3,8,'sales',20.00,'2026-03-26 07:03:32'),(29,3,9,'sales',20.00,'2026-03-26 07:03:32'),(30,3,10,'sales',20.00,'2026-03-26 07:03:32'),(31,3,13,'sales',20.00,'2026-03-26 07:03:32'),(32,3,14,'sales',20.00,'2026-03-26 07:03:32'),(33,3,15,'sales',20.00,'2026-03-26 07:03:32'),(45,3,3,'purchase',8.25,'2026-03-26 10:22:05'),(46,3,4,'purchase',8.25,'2026-03-26 10:22:05'),(47,3,7,'purchase',8.25,'2026-03-26 10:22:05'),(48,3,8,'purchase',8.25,'2026-03-26 10:22:05'),(49,3,9,'purchase',8.25,'2026-03-26 10:22:05'),(50,3,10,'purchase',82.50,'2026-03-26 10:22:05'),(51,3,11,'purchase',8.25,'2026-03-26 10:22:05'),(52,3,12,'purchase',8.25,'2026-03-26 10:22:05'),(53,3,13,'purchase',8.25,'2026-03-26 10:22:05'),(54,3,14,'purchase',8.25,'2026-03-26 10:22:05'),(55,3,15,'purchase',9.80,'2026-03-26 10:22:05');
/*!40000 ALTER TABLE `billing_entry_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `billing_partners`
--

DROP TABLE IF EXISTS `billing_partners`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `billing_partners` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_partner_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `billing_partners`
--

LOCK TABLES `billing_partners` WRITE;
/*!40000 ALTER TABLE `billing_partners` DISABLE KEYS */;
INSERT INTO `billing_partners` VALUES (1,'Ingram','2026-02-07 12:23:22','2026-02-07 12:23:22'),(2,'TATA Tele','2026-02-07 12:23:29','2026-03-25 09:07:54'),(3,'Savex','2026-03-25 09:04:07','2026-03-25 09:04:07'),(4,'Tech Data','2026-03-25 09:04:27','2026-03-25 09:04:27');
/*!40000 ALTER TABLE `billing_partners` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cloud_discounts`
--

DROP TABLE IF EXISTS `cloud_discounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cloud_discounts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `discount_type` enum('PAYG','RI') COLLATE utf8mb4_unicode_ci NOT NULL,
  `financial_year` varchar(9) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_percent` decimal(5,2) NOT NULL,
  `lsp_partner_id` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_project_type_fy` (`project_id`,`discount_type`,`financial_year`),
  KEY `idx_project_id` (`project_id`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cloud_discounts`
--

LOCK TABLES `cloud_discounts` WRITE;
/*!40000 ALTER TABLE `cloud_discounts` DISABLE KEYS */;
INSERT INTO `cloud_discounts` VALUES (13,5,'PAYG','2302-2603',18.00,1,'2026-03-25 06:42:24','2026-03-25 06:42:24'),(16,5,'RI','2302-2603',7.00,1,'2026-03-25 06:43:17','2026-03-25 06:43:26'),(23,6,'PAYG','2401-2603',20.00,1,'2026-03-26 12:24:51','2026-03-26 12:27:02'),(24,6,'RI','2401-2603',5.00,1,'2026-03-26 12:24:51','2026-03-26 12:27:02');
/*!40000 ALTER TABLE `cloud_discounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `oems`
--

DROP TABLE IF EXISTS `oems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `oems` (
  `id` int NOT NULL AUTO_INCREMENT,
  `oem_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `partnership_status` enum('Active','Inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Active',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `oem_name` (`oem_name`),
  KEY `idx_oem_name` (`oem_name`),
  KEY `idx_partnership_status` (`partnership_status`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `oems`
--

LOCK TABLES `oems` WRITE;
/*!40000 ALTER TABLE `oems` DISABLE KEYS */;
INSERT INTO `oems` VALUES (1,'Microsoft Corporation','Active','2026-01-28 05:32:09','2026-01-28 05:32:09'),(2,'Adobe Inc.','Active','2026-01-28 05:32:09','2026-01-28 05:32:09'),(3,'Autodesk','Active','2026-01-28 05:32:09','2026-03-25 07:13:29'),(4,'Oracle Corporation','Active','2026-01-28 05:32:09','2026-01-28 05:32:09');
/*!40000 ALTER TABLE `oems` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `oem_id` int NOT NULL,
  `product_category` enum('Cloud','Security','License') COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_oem_id` (`oem_id`),
  KEY `idx_product_category` (`product_category`),
  KEY `idx_product_name` (`product_name`),
  CONSTRAINT `fk_products_oem` FOREIGN KEY (`oem_id`) REFERENCES `oems` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (3,1,'Cloud','Compute','Virtual Machine - D2as v4','2026-03-25 08:59:36','2026-03-25 08:59:36'),(4,1,'Cloud','Networking','Application Gateway','2026-03-25 09:02:36','2026-03-25 09:02:36'),(5,1,'Cloud','Networking','Bandwidth','2026-03-26 05:20:43','2026-03-26 05:20:43'),(6,1,'Cloud','Networking','Virtual Network','2026-03-26 05:21:06','2026-03-26 05:21:06'),(7,1,'Cloud','Management and Governance','Backup','2026-03-26 05:22:25','2026-03-26 05:22:25'),(8,1,'Cloud','Storage','Standard SSD LRS','2026-03-26 05:24:39','2026-03-26 05:24:39'),(9,1,'Cloud','Storage','Standard HDD LRS','2026-03-26 05:25:27','2026-03-26 05:25:27'),(10,1,'Cloud','Storage','Standard HDD ZRS','2026-03-26 05:25:45','2026-03-26 05:25:45'),(11,1,'Cloud','Storage','Blob Storage','2026-03-26 05:26:04','2026-03-26 05:26:04'),(12,1,'Cloud','Storage','Files','2026-03-26 05:26:15','2026-03-26 05:26:15'),(13,1,'Cloud','Analytics','Azure Monitor','2026-03-26 05:26:36','2026-03-26 05:26:36'),(14,1,'Cloud','Others','Testing','2026-03-26 05:27:37','2026-03-26 05:27:37'),(15,1,'Cloud','Networking','Azure Bastion','2026-03-26 05:33:03','2026-03-26 05:33:03');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_invoices`
--

DROP TABLE IF EXISTS `project_invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_invoices` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `billing_year` int NOT NULL,
  `billing_month` int NOT NULL,
  `invoice_reference_number` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `invoice_total_amount_excl_gst` decimal(15,2) NOT NULL DEFAULT '0.00',
  `invoice_type` enum('PAYG','RI') COLLATE utf8mb4_unicode_ci NOT NULL,
  `invoice_date` date NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_invoice_month` (`project_id`,`billing_year`,`billing_month`),
  KEY `idx_project_invoice_type` (`project_id`,`invoice_type`),
  CONSTRAINT `fk_project_invoices_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_invoices`
--

LOCK TABLES `project_invoices` WRITE;
/*!40000 ALTER TABLE `project_invoices` DISABLE KEYS */;
INSERT INTO `project_invoices` VALUES (1,6,2025,2,'8921373',156.75,'PAYG','2026-01-12',NULL,'2026-03-26 10:40:36','2026-03-26 12:02:02'),(2,6,2025,2,'376125634',8.50,'RI','2026-02-01',NULL,'2026-03-26 10:41:04','2026-03-26 12:03:15');
/*!40000 ALTER TABLE `project_invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_items`
--

DROP TABLE IF EXISTS `project_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `sales_header_id` int NOT NULL,
  `product` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `distributor` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quoted_price` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `unit_measure` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` int DEFAULT NULL,
  `model` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `deployed_on` date DEFAULT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `deactivation_date` date DEFAULT NULL,
  `discovery_status` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `purchase_header` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `purchase_header_id` int DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `resource_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_id` (`project_id`),
  KEY `idx_sales_header_id` (`sales_header_id`),
  KEY `idx_purchase_header_id` (`purchase_header_id`),
  CONSTRAINT `fk_project_items_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_items_purchase_header` FOREIGN KEY (`purchase_header_id`) REFERENCES `purchase_headers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_project_items_sales_header` FOREIGN KEY (`sales_header_id`) REFERENCES `sales_headers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_items`
--

LOCK TABLES `project_items` WRITE;
/*!40000 ALTER TABLE `project_items` DISABLE KEYS */;
INSERT INTO `project_items` VALUES (3,6,3,'Compute','Virtual Machine - D2as v4','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-25 09:56:24','2026-03-25 09:56:24'),(4,6,4,'Networking','Application Gateway','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-25 10:55:17','2026-03-25 10:55:17'),(7,6,5,'Networking','Bandwidth','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:29:27','2026-03-26 05:29:27'),(8,6,6,'Networking','Virtual Network','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:30:02','2026-03-26 05:30:02'),(9,6,7,'Management and Governance','Backup','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:30:40','2026-03-26 05:30:40'),(10,6,8,'Storage','Standard HDD ZRS','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:32:02','2026-03-26 05:32:02'),(11,6,8,'Storage','Standard SSD LRS','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:32:02','2026-03-26 05:32:02'),(12,6,8,'Storage','Blob Storage','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:32:02','2026-03-26 05:32:02'),(13,6,9,'Analytics','Azure Monitor','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:32:41','2026-03-26 05:32:41'),(14,6,11,'Networking','Azure Bastion','Ingram','0','Unit',1,'PAYG','2025-06-30',NULL,NULL,'Discovered','Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',NULL,'','',1,'2026-03-26 05:33:43','2026-03-26 05:33:43'),(15,6,12,'Others','Testing','Ingram','0','Unit',1,'RI','2025-06-30',NULL,NULL,'Discovered','RI Consumption',NULL,'','',1,'2026-03-26 05:34:11','2026-03-26 10:20:16');
/*!40000 ALTER TABLE `project_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projects`
--

DROP TABLE IF EXISTS `projects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `projects` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `tenure_years` int DEFAULT '0',
  `tenure_months` int DEFAULT '0',
  `project_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Licenses Only',
  `billing_partner_id` int DEFAULT NULL,
  `owner_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `owner_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `monthly_purchasing_value` decimal(15,2) DEFAULT '0.00',
  `monthly_sales_value` decimal(15,2) DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_name` (`project_name`),
  KEY `idx_start_date` (`start_date`),
  KEY `idx_owner_email` (`owner_email`),
  KEY `idx_billing_partner_id` (`billing_partner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projects`
--

LOCK TABLES `projects` WRITE;
/*!40000 ALTER TABLE `projects` DISABLE KEYS */;
INSERT INTO `projects` VALUES (1,'Microsoft Azure Services','2026-01-01','2028-12-31',3,0,'Licenses Only',NULL,'John Doe','john.doe@example.com',150000.00,180000.00,'2026-01-28 05:32:09','2026-01-28 05:32:09'),(2,'Office 365 Enterprise','2025-06-01','2027-05-31',2,0,'Licenses Only',NULL,'Jane Smith','jane.smith@example.com',75000.00,95000.00,'2026-01-28 05:32:09','2026-01-28 05:32:09'),(5,'MAHAIT (R&R)','2023-02-21','2026-03-31',3,1,'Cloud',1,'SEPL - Vikas','vikas@surbhi.net',0.00,0.00,'2026-03-25 06:34:59','2026-03-25 06:34:59'),(6,'MAHAIT-LTD (DOA)','2025-02-20','2026-03-31',1,1,'Cloud',1,'SEPL - Vikas','vikas@surbhi.net',0.00,0.00,'2026-03-25 08:53:40','2026-03-25 08:53:40');
/*!40000 ALTER TABLE `projects` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_headers`
--

DROP TABLE IF EXISTS `purchase_headers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_headers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `header_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `project_id` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `header_name` (`header_name`),
  KEY `idx_header_name` (`header_name`),
  KEY `idx_project_id` (`project_id`),
  CONSTRAINT `fk_purchase_headers_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_headers`
--

LOCK TABLES `purchase_headers` WRITE;
/*!40000 ALTER TABLE `purchase_headers` DISABLE KEYS */;
INSERT INTO `purchase_headers` VALUES (2,'Pay-as-you-go (PAYG) Consumption - MAHAIT-LTD',6,'2026-03-25 09:12:13','2026-03-25 09:12:13'),(3,'RI Consumption',6,'2026-03-26 10:03:33','2026-03-26 10:03:33');
/*!40000 ALTER TABLE `purchase_headers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_headers`
--

DROP TABLE IF EXISTS `sales_headers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_headers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `header_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `display_order` int NOT NULL DEFAULT '0',
  `is_expanded` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_id` (`project_id`),
  KEY `idx_header_name` (`header_name`),
  CONSTRAINT `fk_sales_headers_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_headers`
--

LOCK TABLES `sales_headers` WRITE;
/*!40000 ALTER TABLE `sales_headers` DISABLE KEYS */;
INSERT INTO `sales_headers` VALUES (3,6,'Virtual Machines',1,NULL,0,1,'2026-03-25 08:55:41','2026-03-25 08:55:41'),(4,6,'Application Gateway',1,NULL,0,1,'2026-03-25 08:56:03','2026-03-25 08:56:03'),(5,6,'Bandwidth',1,NULL,0,1,'2026-03-25 08:56:32','2026-03-25 08:56:32'),(6,6,'Virtual Network',1,NULL,0,1,'2026-03-25 08:57:01','2026-03-25 08:57:01'),(7,6,'Backup',1,NULL,0,1,'2026-03-25 08:57:09','2026-03-25 08:57:09'),(8,6,'Storage',1,NULL,0,1,'2026-03-25 08:57:20','2026-03-25 08:57:20'),(9,6,'Azure Monitor',1,NULL,0,1,'2026-03-25 08:57:31','2026-03-25 08:57:31'),(11,6,'Azure Bastion',1,NULL,0,1,'2026-03-26 05:19:42','2026-03-26 05:19:42'),(12,6,'Others',1,NULL,0,1,'2026-03-26 05:19:51','2026-03-26 05:19:51');
/*!40000 ALTER TABLE `sales_headers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'billingportal'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-22  4:59:41
