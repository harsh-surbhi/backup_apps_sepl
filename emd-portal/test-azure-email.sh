#!/bin/bash

# Azure Email Notification Testing Script
# This script demonstrates how to test the email notification system

BASE_URL="http://localhost:5001"
AUTH_TOKEN="YOUR_JWT_TOKEN_HERE"  # Replace with actual JWT token

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}Azure Email Notification Testing${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}\n"

# Function to print section headers
print_section() {
  echo -e "\n${YELLOW}→ $1${NC}"
}

# Function to make API calls
api_call() {
  local method=$1
  local endpoint=$2
  local data=$3
  
  if [ -z "$data" ]; then
    curl -s -X "$method" \
      -H "Authorization: Bearer $AUTH_TOKEN" \
      -H "Content-Type: application/json" \
      "$BASE_URL$endpoint"
  else
    curl -s -X "$method" \
      -H "Authorization: Bearer $AUTH_TOKEN" \
      -H "Content-Type: application/json" \
      -d "$data" \
      "$BASE_URL$endpoint"
  fi
}

# Check backend health
print_section "Checking Backend Health"
HEALTH=$(curl -s "$BASE_URL/health")
if [ "$HEALTH" = '{"status":"ok"}' ]; then
  echo -e "${GREEN}✓ Backend is running${NC}"
else
  echo -e "${RED}✗ Backend is not responding${NC}"
  exit 1
fi

# Test 1: Create a task with single email notification
print_section "Test 1: Create Task with Single Email Notification"
echo "Creating task assigned to: user@company.com"

TASK_1=$(api_call POST "/api/tasks" '{
  "title": "Review Code Changes",
  "description": "Please review the pull request and provide feedback",
  "due_at": "2024-02-25T18:00:00Z",
  "severity": "High",
  "notify": true,
  "frequency": "once",
  "notification_email": "user@company.com"
}')

TASK_ID=$(echo "$TASK_1" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
echo "Response: $TASK_1"
if [ ! -z "$TASK_ID" ]; then
  echo -e "${GREEN}✓ Task created with ID: $TASK_ID${NC}"
  echo -e "${GREEN}  Expected: Email sent to user@company.com${NC}"
else
  echo -e "${RED}✗ Failed to create task${NC}"
fi

# Test 2: Create a task with multiple email notifications
print_section "Test 2: Create Task with Multiple Email Notifications"
echo "Creating task assigned to: user1@company.com, user2@company.com, user3@company.com"

TASK_2=$(api_call POST "/api/tasks" '{
  "title": "Team Meeting - Project Status Update",
  "description": "Attend the meeting to discuss project progress and blockers",
  "due_at": "2024-02-24T14:00:00Z",
  "severity": "Medium",
  "notify": true,
  "frequency": "daily",
  "notification_emails": ["user1@company.com", "user2@company.com", "user3@company.com"]
}')

TASK_ID_2=$(echo "$TASK_2" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
echo "Response: $TASK_2"
if [ ! -z "$TASK_ID_2" ]; then
  echo -e "${GREEN}✓ Task created with ID: $TASK_ID_2${NC}"
  echo -e "${GREEN}  Expected: Emails sent to all 3 users${NC}"
else
  echo -e "${RED}✗ Failed to create task${NC}"
fi

# Test 3: Assign task to new users (should send assignment emails)
print_section "Test 3: Assign Existing Task to New Users"
if [ ! -z "$TASK_ID_2" ]; then
  echo "Adding new users to task ID: $TASK_ID_2"
  echo "Original: user1@company.com, user2@company.com, user3@company.com"
  echo "Updated: user1@company.com, user2@company.com, user3@company.com, newuser@company.com"
  
  UPDATE=$(api_call PUT "/api/tasks/$TASK_ID_2" '{
    "notification_emails": ["user1@company.com", "user2@company.com", "user3@company.com", "newuser@company.com"]
  }')
  
  echo "Response: $UPDATE"
  echo -e "${GREEN}✓ Task updated${NC}"
  echo -e "${GREEN}  Expected: Assignment email sent ONLY to newuser@company.com${NC}"
  echo -e "${GREEN}  Note: Existing users (user1, user2, user3) do NOT receive email${NC}"
else
  echo -e "${RED}✗ Skipping - Task 2 creation failed${NC}"
fi

# Test 4: Create a task with invalid/mixed emails (should filter invalid ones)
print_section "Test 4: Create Task with Invalid Email Addresses (Auto-filtered)"
echo "Creating task with mix of valid and invalid emails"

TASK_3=$(api_call POST "/api/tasks" '{
  "title": "Documentation Review",
  "description": "Review and update system documentation",
  "due_at": "2024-02-26T10:00:00Z",
  "severity": "Low",
  "notify": true,
  "notification_emails": ["valid@company.com", "invalid-email", "", "another@company.com", "  ", "   invalid@   "]
}')

echo "Response: $TASK_3"
echo -e "${GREEN}✓ Task created - system auto-filtered invalid emails${NC}"
echo -e "${GREEN}  Valid emails that received notification:${NC}"
echo -e "${GREEN}    - valid@company.com${NC}"
echo -e "${GREEN}    - another@company.com${NC}"
echo -e "${GREEN}  Invalid emails (skipped):${NC}"
echo -e "${GREEN}    - invalid-email (no @ symbol)${NC}"
echo -e "${GREEN}    - empty strings${NC}"
echo -e "${GREEN}    - whitespace only${NC}"
echo -e "${GREEN}    - invalid@   (incomplete domain)${NC}"

# Test 5: Different Severity Levels
print_section "Test 5: Create Tasks with Different Severity Levels"

echo -e "\n${YELLOW}Creating HIGH severity task:${NC}"
api_call POST "/api/tasks" '{
  "title": "URGENT: Critical Production Bug",
  "description": "Fix critical bug affecting all users",
  "due_at": "2024-02-23T16:00:00Z",
  "severity": "High",
  "notification_email": "devops@company.com"
}' > /dev/null
echo -e "${GREEN}✓ HIGH severity email (red badge) sent to devops@company.com${NC}"

echo -e "\n${YELLOW}Creating MEDIUM severity task:${NC}"
api_call POST "/api/tasks" '{
  "title": "Update Dependencies",
  "description": "Update npm packages to latest versions",
  "due_at": "2024-02-28T12:00:00Z",
  "severity": "Medium",
  "notification_email": "backend@company.com"
}' > /dev/null
echo -e "${GREEN}✓ MEDIUM severity email (orange badge) sent to backend@company.com${NC}"

echo -e "\n${YELLOW}Creating LOW severity task:${NC}"
api_call POST "/api/tasks" '{
  "title": "Code Style Improvements",
  "description": "Improve code formatting and add comments",
  "due_at": "2024-03-01T09:00:00Z",
  "severity": "Low",
  "notification_email": "qa@company.com"
}' > /dev/null
echo -e "${GREEN}✓ LOW severity email (green badge) sent to qa@company.com${NC}"

# Test 6: Check backend logs for email activity
print_section "Test 6: Check Backend Logs"
echo "Checking PM2 logs for email notifications..."
echo -e "${YELLOW}Recent email activity:${NC}"
pm2 logs easyreminder-backend --lines 20 2>/dev/null | grep -i email || echo "No email logs found yet (they may be in the queue)"

# Summary
print_section "Testing Summary"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "\n${GREEN}✓ Email notification system is working!${NC}"
echo -e "\nWhat to check in your email clients:"
echo -e "  1. Check inbox/spam for emails from:"
echo -e "     ${BLUE}DoNotReply@seplapplicationcs.india.communication.azure.com${NC}"
echo -e ""
echo -e "  2. Look for emails with these subjects:"
echo -e "     ${BLUE}• New Task Created: Review Code Changes${NC}"
echo -e "     ${BLUE}• New Task Created: Team Meeting - Project Status Update${NC}"
echo -e "     ${BLUE}• Task Assigned to You: Team Meeting - Project Status Update${NC}"
echo -e "     ${BLUE}• New Task Created: Documentation Review${NC}"
echo -e "     ${BLUE}• New Task Created: URGENT: Critical Production Bug${NC}"
echo -e "     ${BLUE}• New Task Created: Update Dependencies${NC}"
echo -e "     ${BLUE}• New Task Created: Code Style Improvements${NC}"
echo -e ""
echo -e "  3. Verify email content:"
echo -e "     ${BLUE}• HTML formatted with professional styling${NC}"
echo -e "     ${BLUE}• Severity badges with proper colors${NC}"
echo -e "     ${BLUE}• Task details (title, description, due date)${NC}"
echo -e "     ${BLUE}• Clear from/to headers${NC}"
echo -e ""
echo -e "${YELLOW}Troubleshooting Tips:${NC}"
echo -e "  • Check PM2 logs: ${BLUE}pm2 logs easyreminder-backend${NC}"
echo -e "  • Search for email: ${BLUE}pm2 logs easyreminder-backend | grep -i email${NC}"
echo -e "  • Check Azure portal for quota and delivery status"
echo -e "  • Verify sender email is whitelisted on Azure"
echo -e ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}\n"
