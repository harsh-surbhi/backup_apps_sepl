-- MySQL dump 10.13  Distrib 8.0.45, for Linux (x86_64)
--
-- Host: localhost    Database: tasktracker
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
-- Table structure for table `activity_logs`
--

DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `activity_type` varchar(100) NOT NULL,
  `entity_type` varchar(50) DEFAULT NULL,
  `entity_id` int DEFAULT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_activity_type` (`activity_type`),
  CONSTRAINT `activity_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_logs`
--

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `leave_dates`
--

DROP TABLE IF EXISTS `leave_dates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leave_dates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `leave_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_date` (`user_id`,`leave_date`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leave_dates`
--

LOCK TABLES `leave_dates` WRITE;
/*!40000 ALTER TABLE `leave_dates` DISABLE KEYS */;
INSERT INTO `leave_dates` VALUES (1,7,'2026-03-18','2026-03-18 05:19:55'),(2,7,'2026-03-20','2026-03-18 05:28:37'),(3,1,'2026-03-19','2026-03-18 06:01:54'),(4,3,'2026-04-10','2026-04-09 05:00:44');
/*!40000 ALTER TABLE `leave_dates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `meeting_participants`
--

DROP TABLE IF EXISTS `meeting_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meeting_participants` (
  `id` int NOT NULL AUTO_INCREMENT,
  `meeting_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `participant_type` enum('internal','external') NOT NULL DEFAULT 'internal',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_meeting_id` (`meeting_id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `meeting_participants_ibfk_1` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `meeting_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meeting_participants`
--

LOCK TABLES `meeting_participants` WRITE;
/*!40000 ALTER TABLE `meeting_participants` DISABLE KEYS */;
/*!40000 ALTER TABLE `meeting_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `meetings`
--

DROP TABLE IF EXISTS `meetings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meetings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `organizer_id` int NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `description` text,
  `duration` varchar(50) DEFAULT NULL,
  `clients` json DEFAULT NULL,
  `remark_type` enum('follow-up','conclude','cancel') DEFAULT NULL,
  `client_name` varchar(255) NOT NULL,
  `client_email` varchar(255) DEFAULT NULL,
  `client_phone` varchar(20) DEFAULT NULL,
  `meeting_date` datetime NOT NULL,
  `duration_minutes` int DEFAULT '30',
  `agenda` text,
  `meeting_notes` text,
  `outcome` text,
  `follow_up_date` date DEFAULT NULL,
  `follow_up_time` time DEFAULT NULL,
  `remarks` text,
  `status` enum('scheduled','completed','cancelled','rescheduled') NOT NULL DEFAULT 'scheduled',
  `location` varchar(255) DEFAULT NULL,
  `meeting_link` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_organizer_id` (`organizer_id`),
  KEY `idx_meeting_date` (`meeting_date`),
  KEY `idx_status` (`status`),
  KEY `idx_follow_up_date` (`follow_up_date`),
  CONSTRAINT `meetings_ibfk_1` FOREIGN KEY (`organizer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meetings`
--

LOCK TABLES `meetings` WRITE;
/*!40000 ALTER TABLE `meetings` DISABLE KEYS */;
INSERT INTO `meetings` VALUES (1,1,'TEST','TEST','1','[{\"name\": \"User1\", \"email\": \"User@gmail.com\", \"contact\": \"748765364\"}]','follow-up','User1','User@gmail.com','748765364','2026-03-18 00:00:00',30,NULL,NULL,NULL,'2026-03-18',NULL,NULL,'scheduled',NULL,NULL,'2026-03-18 05:50:08','2026-03-18 05:50:08'),(2,1,'TEST meeting','test','1','[{\"name\": \"TEST\", \"email\": \"test@gmail.com\", \"contact\": \"746583465\"}]','follow-up','TEST','test@gmail.com','746583465','2026-03-18 00:00:00',30,NULL,NULL,NULL,'2026-03-19',NULL,NULL,'scheduled',NULL,NULL,'2026-03-18 06:01:24','2026-03-18 06:01:24'),(3,8,'Portal training','Portal training','1',NULL,'conclude','Portal training',NULL,NULL,'2026-03-19 00:00:00',30,NULL,NULL,NULL,NULL,NULL,'Need to check and update ','scheduled',NULL,NULL,'2026-03-19 10:37:33','2026-03-19 10:37:33'),(4,8,'BEST - Payment','BEST - Q1 to Q8 (Except Q7) Payment follow up','2',NULL,'cancel','BEST - Payment',NULL,NULL,'2026-04-07 00:00:00',30,NULL,NULL,NULL,NULL,NULL,'Test Entry','scheduled',NULL,NULL,'2026-04-07 02:25:25','2026-04-07 02:30:05'),(5,8,'MAHAIT','R&R - Extension Order',NULL,NULL,'cancel','MAHAIT',NULL,NULL,'2026-04-07 00:00:00',30,NULL,NULL,NULL,NULL,NULL,'Test Entry','scheduled',NULL,NULL,'2026-04-07 02:26:05','2026-04-07 02:29:53'),(6,8,'Environment',NULL,NULL,NULL,'cancel','Environment',NULL,NULL,'2026-04-07 00:00:00',30,NULL,NULL,NULL,NULL,NULL,'Test Entry','scheduled',NULL,NULL,'2026-04-07 02:26:29','2026-04-07 02:29:41'),(7,8,'MahaIT | MS Azure | Transfer','online Meeting called by SM network along with MahaIT','1',NULL,NULL,'MahaIT | MS Azure | Transfer',NULL,NULL,'2026-04-06 00:00:00',30,NULL,NULL,NULL,NULL,NULL,NULL,'scheduled',NULL,NULL,'2026-04-07 07:46:23','2026-04-07 07:46:23');
/*!40000 ALTER TABLE `meetings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `recipient_user_id` int NOT NULL,
  `actor_user_id` int DEFAULT NULL,
  `portal` varchar(100) DEFAULT 'tasktracker',
  `entity_type` varchar(50) DEFAULT NULL,
  `entity_id` int DEFAULT NULL,
  `message` text,
  `link` varchar(500) DEFAULT NULL,
  `read_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_recipient` (`recipient_user_id`),
  KEY `idx_actor` (`actor_user_id`),
  KEY `idx_entity` (`entity_type`,`entity_id`),
  KEY `idx_read_at` (`read_at`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`recipient_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `notifications_ibfk_2` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=239 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,1,7,'tasktracker','task',1,'New task created by SEPL - Harsh Jain: test','/tasktracker/tasks/1',NULL,'2026-03-18 05:18:39'),(2,2,7,'tasktracker','task',1,'New task created by SEPL - Harsh Jain: test','/tasktracker/tasks/1',NULL,'2026-03-18 05:18:39'),(3,3,7,'tasktracker','task',1,'New task created by SEPL - Harsh Jain: test','/tasktracker/tasks/1',NULL,'2026-03-18 05:18:39'),(4,4,7,'tasktracker','task',1,'New task created by SEPL - Harsh Jain: test','/tasktracker/tasks/1',NULL,'2026-03-18 05:18:39'),(5,5,7,'tasktracker','task',1,'New task created by SEPL - Harsh Jain: test','/tasktracker/tasks/1',NULL,'2026-03-18 05:18:39'),(6,6,7,'tasktracker','task',1,'New task created by SEPL - Harsh Jain: test','/tasktracker/tasks/1',NULL,'2026-03-18 05:18:39'),(7,1,7,'tasktracker','task',2,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/2',NULL,'2026-03-18 05:19:20'),(8,2,7,'tasktracker','task',2,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/2',NULL,'2026-03-18 05:19:20'),(9,3,7,'tasktracker','task',2,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/2',NULL,'2026-03-18 05:19:20'),(10,4,7,'tasktracker','task',2,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/2',NULL,'2026-03-18 05:19:20'),(11,5,7,'tasktracker','task',2,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/2',NULL,'2026-03-18 05:19:20'),(12,6,7,'tasktracker','task',2,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/2',NULL,'2026-03-18 05:19:20'),(13,1,7,'tasktracker','task',3,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/3',NULL,'2026-03-18 05:19:34'),(14,2,7,'tasktracker','task',3,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/3',NULL,'2026-03-18 05:19:34'),(15,3,7,'tasktracker','task',3,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/3',NULL,'2026-03-18 05:19:34'),(16,4,7,'tasktracker','task',3,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/3',NULL,'2026-03-18 05:19:34'),(17,5,7,'tasktracker','task',3,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/3',NULL,'2026-03-18 05:19:34'),(18,6,7,'tasktracker','task',3,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/3',NULL,'2026-03-18 05:19:34'),(19,1,7,'tasktracker','task',4,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/4',NULL,'2026-03-18 05:19:44'),(20,2,7,'tasktracker','task',4,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/4',NULL,'2026-03-18 05:19:44'),(21,3,7,'tasktracker','task',4,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/4',NULL,'2026-03-18 05:19:44'),(22,4,7,'tasktracker','task',4,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/4',NULL,'2026-03-18 05:19:44'),(23,5,7,'tasktracker','task',4,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/4',NULL,'2026-03-18 05:19:44'),(24,6,7,'tasktracker','task',4,'New task created by SEPL - Harsh Jain: test2','/tasktracker/tasks/4',NULL,'2026-03-18 05:19:44'),(25,1,7,'tasktracker','task',5,'New task created by SEPL - Harsh Jain: test3','/tasktracker/tasks/5',NULL,'2026-03-18 05:20:58'),(26,2,7,'tasktracker','task',5,'New task created by SEPL - Harsh Jain: test3','/tasktracker/tasks/5',NULL,'2026-03-18 05:20:58'),(27,3,7,'tasktracker','task',5,'New task created by SEPL - Harsh Jain: test3','/tasktracker/tasks/5',NULL,'2026-03-18 05:20:58'),(28,4,7,'tasktracker','task',5,'New task created by SEPL - Harsh Jain: test3','/tasktracker/tasks/5',NULL,'2026-03-18 05:20:58'),(29,5,7,'tasktracker','task',5,'New task created by SEPL - Harsh Jain: test3','/tasktracker/tasks/5',NULL,'2026-03-18 05:20:58'),(30,6,7,'tasktracker','task',5,'New task created by SEPL - Harsh Jain: test3','/tasktracker/tasks/5',NULL,'2026-03-18 05:20:58'),(31,1,7,'tasktracker','task',6,'New task created by SEPL - Harsh Jain: task6','/tasktracker/tasks/6',NULL,'2026-03-18 05:28:11'),(32,2,7,'tasktracker','task',6,'New task created by SEPL - Harsh Jain: task6','/tasktracker/tasks/6',NULL,'2026-03-18 05:28:11'),(33,3,7,'tasktracker','task',6,'New task created by SEPL - Harsh Jain: task6','/tasktracker/tasks/6',NULL,'2026-03-18 05:28:11'),(34,4,7,'tasktracker','task',6,'New task created by SEPL - Harsh Jain: task6','/tasktracker/tasks/6',NULL,'2026-03-18 05:28:11'),(35,5,7,'tasktracker','task',6,'New task created by SEPL - Harsh Jain: task6','/tasktracker/tasks/6',NULL,'2026-03-18 05:28:11'),(36,6,7,'tasktracker','task',6,'New task created by SEPL - Harsh Jain: task6','/tasktracker/tasks/6',NULL,'2026-03-18 05:28:11'),(37,1,7,'tasktracker','task',7,'New task created by SEPL - Harsh Jain: test7','/tasktracker/tasks/7',NULL,'2026-03-18 05:39:56'),(38,2,7,'tasktracker','task',7,'New task created by SEPL - Harsh Jain: test7','/tasktracker/tasks/7',NULL,'2026-03-18 05:39:56'),(39,3,7,'tasktracker','task',7,'New task created by SEPL - Harsh Jain: test7','/tasktracker/tasks/7',NULL,'2026-03-18 05:39:56'),(40,4,7,'tasktracker','task',7,'New task created by SEPL - Harsh Jain: test7','/tasktracker/tasks/7',NULL,'2026-03-18 05:39:56'),(41,5,7,'tasktracker','task',7,'New task created by SEPL - Harsh Jain: test7','/tasktracker/tasks/7',NULL,'2026-03-18 05:39:56'),(42,6,7,'tasktracker','task',7,'New task created by SEPL - Harsh Jain: test7','/tasktracker/tasks/7',NULL,'2026-03-18 05:39:56'),(43,1,7,'tasktracker','task',8,'New task created by SEPL - Harsh Jain: test8','/tasktracker/tasks/8',NULL,'2026-03-18 05:40:06'),(44,2,7,'tasktracker','task',8,'New task created by SEPL - Harsh Jain: test8','/tasktracker/tasks/8',NULL,'2026-03-18 05:40:06'),(45,3,7,'tasktracker','task',8,'New task created by SEPL - Harsh Jain: test8','/tasktracker/tasks/8',NULL,'2026-03-18 05:40:06'),(46,4,7,'tasktracker','task',8,'New task created by SEPL - Harsh Jain: test8','/tasktracker/tasks/8',NULL,'2026-03-18 05:40:06'),(47,5,7,'tasktracker','task',8,'New task created by SEPL - Harsh Jain: test8','/tasktracker/tasks/8',NULL,'2026-03-18 05:40:06'),(48,6,7,'tasktracker','task',8,'New task created by SEPL - Harsh Jain: test8','/tasktracker/tasks/8',NULL,'2026-03-18 05:40:06'),(49,2,1,'tasktracker','meeting',1,'New meeting scheduled by SEPL - Vikas: TEST','/tasktracker/meetings/1',NULL,'2026-03-18 05:50:08'),(50,3,1,'tasktracker','meeting',1,'New meeting scheduled by SEPL - Vikas: TEST','/tasktracker/meetings/1',NULL,'2026-03-18 05:50:08'),(51,4,1,'tasktracker','meeting',1,'New meeting scheduled by SEPL - Vikas: TEST','/tasktracker/meetings/1',NULL,'2026-03-18 05:50:08'),(52,5,1,'tasktracker','meeting',1,'New meeting scheduled by SEPL - Vikas: TEST','/tasktracker/meetings/1',NULL,'2026-03-18 05:50:08'),(53,6,1,'tasktracker','meeting',1,'New meeting scheduled by SEPL - Vikas: TEST','/tasktracker/meetings/1',NULL,'2026-03-18 05:50:08'),(54,7,1,'tasktracker','meeting',1,'New meeting scheduled by SEPL - Vikas: TEST','/tasktracker/meetings/1',NULL,'2026-03-18 05:50:08'),(55,2,1,'tasktracker','meeting',2,'New meeting scheduled by SEPL - Vikas: TEST meeting','/tasktracker/meetings/2',NULL,'2026-03-18 06:01:24'),(56,3,1,'tasktracker','meeting',2,'New meeting scheduled by SEPL - Vikas: TEST meeting','/tasktracker/meetings/2',NULL,'2026-03-18 06:01:24'),(57,4,1,'tasktracker','meeting',2,'New meeting scheduled by SEPL - Vikas: TEST meeting','/tasktracker/meetings/2',NULL,'2026-03-18 06:01:24'),(58,5,1,'tasktracker','meeting',2,'New meeting scheduled by SEPL - Vikas: TEST meeting','/tasktracker/meetings/2',NULL,'2026-03-18 06:01:24'),(59,6,1,'tasktracker','meeting',2,'New meeting scheduled by SEPL - Vikas: TEST meeting','/tasktracker/meetings/2',NULL,'2026-03-18 06:01:24'),(60,7,1,'tasktracker','meeting',2,'New meeting scheduled by SEPL - Vikas: TEST meeting','/tasktracker/meetings/2',NULL,'2026-03-18 06:01:24'),(61,1,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(62,2,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(63,3,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(64,4,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(65,5,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(66,6,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(67,7,8,'tasktracker','meeting',3,'New meeting scheduled by SEPL - Hemant Wani: Portal training','/tasktracker/meetings/3',NULL,'2026-03-19 10:37:33'),(68,2,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(69,3,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(70,4,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(71,5,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(72,6,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(73,7,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(74,8,1,'tasktracker','task',9,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/9',NULL,'2026-03-19 10:40:12'),(75,1,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(76,2,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(77,3,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(78,4,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(79,6,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(80,7,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(81,8,5,'tasktracker','task',10,'New task created by SEPL : Siddharth Agarwal: Meeting MD','/tasktracker/tasks/10',NULL,'2026-03-30 11:13:11'),(82,1,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(83,2,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(84,3,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(85,4,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(86,5,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(87,6,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(88,7,8,'tasktracker','meeting',4,'New meeting scheduled by SEPL - Hemant Wani: BEST - Payment','/tasktracker/meetings/4',NULL,'2026-04-07 02:25:25'),(89,1,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(90,2,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(91,3,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(92,4,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(93,5,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(94,6,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(95,7,8,'tasktracker','meeting',5,'New meeting scheduled by SEPL - Hemant Wani: MAHAIT','/tasktracker/meetings/5',NULL,'2026-04-07 02:26:05'),(96,1,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(97,2,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(98,3,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(99,4,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(100,5,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(101,6,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(102,7,8,'tasktracker','meeting',6,'New meeting scheduled by SEPL - Hemant Wani: Environment','/tasktracker/meetings/6',NULL,'2026-04-07 02:26:29'),(103,1,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(104,2,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(105,3,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(106,4,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(107,5,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(108,6,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(109,7,8,'tasktracker','task',11,'New task created by SEPL - Hemant Wani: BEST - Payment Followup','/tasktracker/tasks/11',NULL,'2026-04-07 02:31:22'),(110,1,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(111,2,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(112,3,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(113,4,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(114,5,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(115,6,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(116,7,8,'tasktracker','task',12,'New task created by SEPL - Hemant Wani: BEST - Q8 Invoice','/tasktracker/tasks/12',NULL,'2026-04-07 02:32:15'),(117,1,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(118,2,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(119,3,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(120,4,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(121,5,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(122,6,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(123,7,8,'tasktracker','task',13,'New task created by SEPL - Hemant Wani: MahaIT - R&R - Extension Order','/tasktracker/tasks/13',NULL,'2026-04-07 02:34:23'),(124,1,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(125,2,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(126,3,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(127,4,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(128,5,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(129,6,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(130,7,8,'tasktracker','task',14,'New task created by SEPL - Hemant Wani: MAHAIT - 3 project Pending Payment follow-up with COO & CFO','/tasktracker/tasks/14',NULL,'2026-04-07 02:34:59'),(131,1,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(132,2,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(133,3,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(134,4,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(135,5,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(136,6,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(137,7,8,'tasktracker','task',15,'New task created by SEPL - Hemant Wani: Environment Visit','/tasktracker/tasks/15',NULL,'2026-04-07 02:36:20'),(138,1,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(139,2,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(140,3,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(141,4,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(142,5,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(143,6,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(144,7,8,'tasktracker','task',16,'New task created by SEPL - Hemant Wani: BEST - E-office Proposal','/tasktracker/tasks/16',NULL,'2026-04-07 02:36:53'),(145,1,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(146,2,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(147,3,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(148,4,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(149,5,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(150,6,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(151,7,8,'tasktracker','task',17,'New task created by SEPL - Hemant Wani: Online Check Tender / Email / Documentation','/tasktracker/tasks/17',NULL,'2026-04-07 07:45:20'),(152,1,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(153,2,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(154,3,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(155,4,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(156,5,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(157,6,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(158,7,8,'tasktracker','meeting',7,'New meeting scheduled by SEPL - Hemant Wani: MahaIT | MS Azure | Transfer','/tasktracker/meetings/7',NULL,'2026-04-07 07:46:23'),(159,1,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(160,2,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(161,3,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(162,4,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(163,5,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(164,6,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(165,7,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(166,8,9,'tasktracker','task',18,'New task created by SEPL - Swapnil: db backup','/tasktracker/tasks/18',NULL,'2026-04-09 04:33:28'),(167,1,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(168,2,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(169,4,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(170,5,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(171,6,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(172,7,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(173,8,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:24'),(174,9,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:25'),(175,10,3,'tasktracker','task',19,'New task created by SEPL - Sunil: test','/tasktracker/tasks/19',NULL,'2026-04-09 05:00:25'),(176,1,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(177,2,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(178,3,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(179,5,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(180,6,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(181,7,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(182,8,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(183,9,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(184,10,4,'tasktracker','task',20,'New task created by SEPL - Lakshya Methi: Test','/tasktracker/tasks/20',NULL,'2026-04-09 05:50:21'),(185,1,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(186,2,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(187,3,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(188,4,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(189,5,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(190,6,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(191,7,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(192,9,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(193,10,8,'tasktracker','task',21,'New task created by SEPL - Hemant Wani: Online check of Tender','/tasktracker/tasks/21',NULL,'2026-04-09 06:00:13'),(194,1,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(195,2,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(196,3,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(197,4,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(198,5,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(199,6,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(200,7,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(201,9,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(202,10,8,'tasktracker','task',22,'New task created by SEPL - Hemant Wani: Internal follow for BEST and Environment case','/tasktracker/tasks/22',NULL,'2026-04-09 06:00:54'),(203,1,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(204,2,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(205,3,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(206,4,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(207,5,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(208,6,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(209,7,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(210,9,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(211,10,8,'tasktracker','task',23,'New task created by SEPL - Hemant Wani: Meet COO for R&R extension','/tasktracker/tasks/23',NULL,'2026-04-09 06:01:25'),(212,1,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(213,2,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(214,3,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(215,4,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(216,5,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(217,6,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(218,7,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(219,9,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(220,10,8,'tasktracker','task',24,'New task created by SEPL - Hemant Wani: BPCL - courtesy visit','/tasktracker/tasks/24',NULL,'2026-04-09 06:02:38'),(221,2,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(222,3,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(223,4,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(224,5,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(225,6,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(226,7,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(227,8,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(228,9,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(229,10,1,'tasktracker','task',25,'New task created by SEPL - Vikas: TEST','/tasktracker/tasks/25',NULL,'2026-04-09 08:19:09'),(230,1,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(231,2,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(232,4,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(233,5,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(234,6,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(235,7,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(236,8,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(237,9,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51'),(238,10,3,'tasktracker','task',26,'New task created by SEPL - Sunil: NTPC Bid Working','/tasktracker/tasks/26',NULL,'2026-04-09 08:32:51');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `productivity_ratings`
--

DROP TABLE IF EXISTS `productivity_ratings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `productivity_ratings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `rated_by_id` int NOT NULL,
  `rating_date` date NOT NULL,
  `rating` int NOT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_date` (`user_id`,`rating_date`),
  KEY `idx_user_date` (`user_id`,`rating_date`),
  KEY `idx_rated_by` (`rated_by_id`),
  CONSTRAINT `productivity_ratings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `productivity_ratings_ibfk_2` FOREIGN KEY (`rated_by_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `productivity_ratings_chk_1` CHECK ((`rating` between 1 and 10))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `productivity_ratings`
--

LOCK TABLES `productivity_ratings` WRITE;
/*!40000 ALTER TABLE `productivity_ratings` DISABLE KEYS */;
INSERT INTO `productivity_ratings` VALUES (1,1,8,'2026-03-20',10,NULL,'2026-03-19 10:40:48','2026-03-19 10:41:07'),(4,1,8,'2026-03-18',9,NULL,'2026-03-19 10:41:30','2026-03-19 10:41:30'),(5,7,1,'2026-03-17',10,NULL,'2026-03-19 12:38:21','2026-03-19 12:38:21'),(6,7,1,'2026-03-18',1,NULL,'2026-03-19 12:38:30','2026-03-19 12:38:30'),(7,7,1,'2026-03-19',10,NULL,'2026-03-19 12:38:36','2026-03-19 12:38:36'),(8,7,1,'2026-03-20',1,NULL,'2026-03-19 12:38:39','2026-03-19 12:38:39'),(9,4,1,'2026-04-08',1,NULL,'2026-04-09 05:50:33','2026-04-09 05:50:51');
/*!40000 ALTER TABLE `productivity_ratings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `report_cache`
--

DROP TABLE IF EXISTS `report_cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `report_cache` (
  `id` int NOT NULL AUTO_INCREMENT,
  `report_type` varchar(100) NOT NULL,
  `user_id` int DEFAULT NULL,
  `date` date DEFAULT NULL,
  `data` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_report_type` (`report_type`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `report_cache`
--

LOCK TABLES `report_cache` WRITE;
/*!40000 ALTER TABLE `report_cache` DISABLE KEYS */;
/*!40000 ALTER TABLE `report_cache` ENABLE KEYS */;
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
  `status` enum('planned','in_progress','completed','pending') NOT NULL DEFAULT 'planned',
  `priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  `assigned_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `notes` text,
  `duration` varchar(50) DEFAULT NULL,
  `clients` json DEFAULT NULL,
  `remark_type` enum('follow-up','conclude','cancel') DEFAULT NULL,
  `follow_up_date` date DEFAULT NULL,
  `follow_up_time` time DEFAULT NULL,
  `remarks` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_assigned_date` (`assigned_date`),
  KEY `idx_due_date` (`due_date`),
  CONSTRAINT `tasks_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tasks`
--

LOCK TABLES `tasks` WRITE;
/*!40000 ALTER TABLE `tasks` DISABLE KEYS */;
INSERT INTO `tasks` VALUES (1,7,'test','hjkjh','planned','medium','2026-03-17','2026-03-17',NULL,NULL,'1','[{\"name\": \"test\", \"email\": \"harshjain9951@gmail.com\", \"contact\": \"77897897789\"}]','conclude',NULL,NULL,'.','2026-03-18 05:18:39','2026-03-18 05:18:39'),(2,7,'test7','gsfug','planned','medium','2026-03-17','2026-03-21',NULL,NULL,'2','[{\"name\": \"har\", \"email\": \"har@gmail.com\", \"contact\": \"7998956545\"}]','follow-up','2026-03-23','14:10:00',NULL,'2026-03-18 05:19:20','2026-03-18 05:37:37'),(3,7,'test2','.','planned','medium','2026-03-17','2026-03-17',NULL,NULL,'5.5',NULL,'follow-up','2026-03-19','10:49:00',NULL,'2026-03-18 05:19:34','2026-03-18 05:19:34'),(4,7,'test2','.','planned','medium','2026-03-17','2026-03-17',NULL,NULL,'5.5',NULL,'follow-up','2026-03-19','10:49:00',NULL,'2026-03-18 05:19:44','2026-03-18 05:19:44'),(5,7,'test3','.','planned','medium','2026-03-17','2026-03-17',NULL,NULL,'1',NULL,'follow-up','2026-03-18',NULL,NULL,'2026-03-18 05:20:58','2026-03-18 05:20:58'),(6,7,'task6','.','planned','medium','2026-03-19','2026-03-19',NULL,NULL,'1',NULL,'conclude',NULL,NULL,'.','2026-03-18 05:28:10','2026-03-18 05:28:10'),(7,7,'test7','briereb','planned','medium','2026-03-21','2026-03-21',NULL,NULL,'2','[{\"name\": \"jhsdvfs\", \"email\": \"ahbhds@hj.com\", \"contact\": \"97999\"}]','conclude',NULL,NULL,'.hdsbvhs','2026-03-18 05:39:56','2026-03-18 05:39:56'),(8,7,'test8','briereb','planned','medium','2026-03-21','2026-03-21',NULL,NULL,'2','[{\"name\": \"jhsdvfs\", \"email\": \"ahbhds@hj.com\", \"contact\": \"97999\"}, {\"name\": \"jjjhhh\", \"email\": \"eng@test.com\", \"contact\": \"89989988\"}]','conclude',NULL,NULL,'.hdsbvhs','2026-03-18 05:40:06','2026-03-18 05:47:50'),(9,1,'TEST','TEST','planned','medium','2026-03-20','2026-03-20',NULL,NULL,'1',NULL,'conclude',NULL,NULL,'TEST','2026-03-19 10:40:12','2026-03-19 10:40:12'),(10,5,'Meeting MD','Tender discussion','planned','medium','2026-03-30','2026-03-30',NULL,NULL,'1',NULL,NULL,NULL,NULL,NULL,'2026-03-30 11:13:11','2026-03-30 11:13:11'),(11,8,'BEST - Payment Followup','For Understanding status of payment & its revised calculation for Q1 to Q6','planned','medium','2026-04-07','2026-04-07',NULL,NULL,'0.5',NULL,'conclude',NULL,NULL,'Detail revised calculation offline shared by user and forwarded to Siddarth Sir for Review and further dir3ections','2026-04-07 02:31:22','2026-04-07 07:47:34'),(12,8,'BEST - Q8 Invoice','Submission of Q8 Invoices','planned','medium','2026-04-07','2026-04-07',NULL,NULL,'0.5',NULL,'conclude',NULL,NULL,'q8 invoices submitted, Ack received','2026-04-07 02:32:15','2026-04-07 07:48:16'),(13,8,'MahaIT - R&R - Extension Order','MahaIT - R&R - Extension Order','planned','medium','2026-04-07','2026-04-07',NULL,NULL,'0.5',NULL,NULL,NULL,NULL,NULL,'2026-04-07 02:34:23','2026-04-07 07:49:24'),(14,8,'MAHAIT - 3 project Pending Payment follow-up with COO & CFO','MAHAIT - 3 project Pending Payment follow-up with COO & CFO','planned','medium','2026-04-07','2026-04-07',NULL,NULL,'1',NULL,NULL,NULL,NULL,NULL,'2026-04-07 02:34:59','2026-04-07 02:34:59'),(15,8,'Environment Visit','Just make aware to client that we are working and 4-5 day required for working on compliance part of budgetary proposal','planned','medium','2026-04-07','2026-04-07',NULL,NULL,'0.5',NULL,NULL,NULL,NULL,NULL,'2026-04-07 02:36:20','2026-04-07 02:36:20'),(16,8,'BEST - E-office Proposal','BEST - E-office Proposal','planned','medium','2026-04-07','2026-04-07',NULL,NULL,'0.5',NULL,'follow-up','2026-04-08','15:00:00',NULL,'2026-04-07 02:36:53','2026-04-07 07:48:54'),(17,8,'Online Check Tender / Email / Documentation','Online Check Tender / Email / Documentation','planned','medium','2026-04-06','2026-04-06',NULL,NULL,'5',NULL,NULL,NULL,NULL,NULL,'2026-04-07 07:45:20','2026-04-07 07:45:20'),(18,9,'db backup','backup sucess','planned','medium','2026-04-09','2026-04-09',NULL,NULL,'0.5',NULL,'conclude',NULL,NULL,'completed','2026-04-09 04:33:28','2026-04-09 04:33:28'),(19,3,'test','test','planned','medium','2026-04-09','2026-04-09',NULL,NULL,'2',NULL,'conclude',NULL,NULL,'completed','2026-04-09 05:00:24','2026-04-09 05:00:24'),(20,4,'Test','Test','planned','medium','2026-04-08','2026-04-08',NULL,NULL,'2',NULL,'conclude',NULL,NULL,NULL,'2026-04-09 05:50:21','2026-04-09 05:50:21'),(21,8,'Online check of Tender','Online check of Tender','planned','medium','2026-04-08','2026-04-08',NULL,NULL,'3',NULL,NULL,NULL,NULL,NULL,'2026-04-09 06:00:13','2026-04-09 06:00:13'),(22,8,'Internal follow for BEST and Environment case','Internal follow for BEST and Environment case','planned','medium','2026-04-08','2026-04-08',NULL,NULL,'1',NULL,NULL,NULL,NULL,NULL,'2026-04-09 06:00:54','2026-04-09 06:00:54'),(23,8,'Meet COO for R&R extension','Meet COO for R&R extension','planned','medium','2026-04-09','2026-04-09',NULL,NULL,'1',NULL,NULL,NULL,NULL,NULL,'2026-04-09 06:01:25','2026-04-09 06:01:25'),(24,8,'BPCL - courtesy visit','BPCL - courtesy visit','planned','medium','2026-04-09','2026-04-09',NULL,NULL,'1',NULL,NULL,NULL,NULL,NULL,'2026-04-09 06:02:38','2026-04-09 06:02:38'),(25,1,'TEST','TEST','planned','medium','2026-04-08','2026-04-08',NULL,NULL,'1',NULL,'conclude',NULL,NULL,'TEST','2026-04-09 08:19:09','2026-04-09 08:19:09'),(26,3,'NTPC Bid Working','NTPC Bid Working on annexure','planned','medium','2026-04-09','2026-04-09',NULL,NULL,'8','[{\"name\": \"NTPC\", \"email\": \"\", \"contact\": \"\"}]','conclude',NULL,NULL,NULL,'2026-04-09 08:32:51','2026-04-09 08:32:51');
/*!40000 ALTER TABLE `tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `role` enum('sales_executive','admin','manager') NOT NULL DEFAULT 'sales_executive',
  `department` varchar(100) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_email` (`email`),
  KEY `idx_role` (`role`),
  KEY `idx_is_active` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'vikas@surbhi.net','SEPL - Vikas','sales_executive',NULL,NULL,1,'2026-01-28 11:21:16','2026-01-28 11:21:16'),(2,'test@test.com','test','sales_executive',NULL,NULL,1,'2026-01-29 10:35:10','2026-01-29 10:35:10'),(3,'operations@surbhi.net','SEPL - Anchal Sharma','sales_executive',NULL,NULL,1,'2026-01-31 04:52:13','2026-01-31 04:52:13'),(4,'lakshya@surbhi.net','SEPL - Lakshya Methi','sales_executive',NULL,NULL,1,'2026-02-11 06:23:19','2026-02-11 06:23:19'),(5,'siddharth@surbhi.net','SEPL : Siddharth Agarwal','sales_executive',NULL,NULL,1,'2026-02-11 09:04:37','2026-02-11 09:04:37'),(6,'lakshay@surbhi.net','lakshay','sales_executive',NULL,NULL,1,'2026-02-16 07:26:48','2026-02-16 07:26:48'),(7,'harsh@surbhi.net','SEPL - Harsh Jain','sales_executive',NULL,NULL,1,'2026-03-18 05:17:29','2026-03-18 05:17:29'),(8,'hemant@surbhi.net','SEPL - Hemant Wani','sales_executive',NULL,NULL,1,'2026-03-19 10:28:50','2026-03-19 10:28:50'),(9,'swapnil@surbhi.net','SEPL - Swapnil','sales_executive',NULL,NULL,1,'2026-04-09 04:31:05','2026-04-09 04:31:05'),(10,'krati@surbhi.net','SEPL - Krati Jain','sales_executive',NULL,NULL,1,'2026-04-09 04:56:35','2026-04-09 04:56:35');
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

-- Dump completed on 2026-04-09 10:20:03
