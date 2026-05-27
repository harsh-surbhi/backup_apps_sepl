const fs = require('fs');
const path = require('path');

// Fix motor.controller.js
let motorContent = fs.readFileSync(path.join(__dirname, 'backend/controllers/motor.controller.js'), 'utf8');
motorContent = motorContent.replace(
  'let query = `SELECT m.*, u.first_name, u.last_name FROM motor_insurance_policies m',
  'let query = `SELECT m.*, \'Motor Insurance\' as policy_type, u.first_name, u.last_name FROM motor_insurance_policies m'
);
motorContent = motorContent.replace(
  'SELECT mp.*, u.id as user_id, u.email, u.first_name, u.last_name',
  'SELECT mp.*, \'Motor Insurance\' as policy_type, u.id as user_id, u.email, u.first_name, u.last_name'
);
fs.writeFileSync(path.join(__dirname, 'backend/controllers/motor.controller.js'), motorContent);
console.log('Fixed motor.controller.js');
