-- Migration to add new columns for task and meeting enhancements
USE tasktracker;

-- Add new columns to tasks table (ignore errors if columns exist)
ALTER TABLE tasks 
ADD COLUMN duration VARCHAR(50) AFTER notes;

ALTER TABLE tasks 
ADD COLUMN clients JSON AFTER duration;

ALTER TABLE tasks 
ADD COLUMN remark_type ENUM('follow-up', 'conclude', 'cancel') AFTER clients;

ALTER TABLE tasks 
ADD COLUMN follow_up_date DATE AFTER remark_type;

ALTER TABLE tasks 
ADD COLUMN follow_up_time TIME AFTER follow_up_date;

ALTER TABLE tasks 
ADD COLUMN remarks TEXT AFTER follow_up_time;

-- Add new columns to meetings table (ignore errors if columns exist)
ALTER TABLE meetings 
ADD COLUMN title VARCHAR(255) AFTER organizer_id;

ALTER TABLE meetings 
ADD COLUMN description TEXT AFTER title;

ALTER TABLE meetings 
ADD COLUMN duration VARCHAR(50) AFTER description;

ALTER TABLE meetings 
ADD COLUMN clients JSON AFTER duration;

ALTER TABLE meetings 
ADD COLUMN remark_type ENUM('follow-up', 'conclude', 'cancel') AFTER clients;

ALTER TABLE meetings 
ADD COLUMN follow_up_time TIME AFTER follow_up_date;

ALTER TABLE meetings 
ADD COLUMN remarks TEXT AFTER follow_up_time;
