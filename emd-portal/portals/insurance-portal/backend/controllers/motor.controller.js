const db = require('../config/database');

class MotorInsuranceController {
  async getAllMotorPolicies(req, res) {
    try {
      const { familyGroupId } = req.user;
      const isAdmin = req.user.role === 'admin';
      const userId = req.user.id;

      console.log(`[Motor API] ==== Motor Policy Request ====`);
      console.log(`[Motor API] User ID: ${userId} (type: ${typeof userId})`);
      console.log(`[Motor API] Role: "${req.user.role}" (type: ${typeof req.user.role})`);
      console.log(`[Motor API] IsAdmin: ${isAdmin}`);
      console.log(`[Motor API] FamilyGroupId: ${familyGroupId} (type: ${typeof familyGroupId})`);
      console.log(`[Motor API] req.user object:`, JSON.stringify(req.user));

      let query = `SELECT m.*, 'Motor Insurance' as policy_type, u.first_name, u.last_name FROM motor_insurance_policies m 
                   JOIN users u ON m.user_id = u.id WHERE `;
      let values = [];

      if (isAdmin) {
        query += `u.family_group_id = ?`;
        values.push(familyGroupId);
      } else {
        query += 'm.user_id = ?';
        values.push(userId);
      }

      query += ' ORDER BY m.end_date DESC';
      console.log(`[Motor API] Final Query: ${query}`);
      console.log(`[Motor API] Query Values: ${JSON.stringify(values)}`);
      
      const [policies] = await db.query(query, values);
      console.log(`[Motor API] Query successful - Returned ${policies.length} motor policies`);
      if (policies.length > 0) {
        console.log(`[Motor API] First policy:`, JSON.stringify(policies[0]));
      }
      res.json(policies);
    } catch (error) {
      console.error('[Motor API] Error fetching motor policies:', error);
      res.status(500).json({ error: 'Failed to fetch motor policies' });
    }
  }

  async getMotorPolicyById(req, res) {
    try {
      const { id } = req.params;
      const { familyGroupId, role, id: userId } = req.user;

      let query = `
        SELECT mp.*, 'Motor Insurance' as policy_type, u.id as user_id, u.email, u.first_name, u.last_name
        FROM motor_insurance_policies mp
        JOIN users u ON mp.user_id = u.id
        WHERE mp.id = ?
      `;

      if (role !== 'admin') {
        query += ' AND mp.user_id = ?';
      }

      const values = role !== 'admin' ? [id, userId] : [id];
      const [policies] = await db.query(query, values);

      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      res.json(policies[0]);
    } catch (error) {
      console.error('Error fetching motor policy:', error);
      res.status(500).json({ error: 'Failed to fetch motor policy' });
    }
  }

  async createMotorPolicy(req, res) {
    try {
      const { id: userId, role, familyGroupId } = req.user;
      const {
        policy_number,
        insurer_name,
        agency_name,
        policy_holder_name,
        vehicle_make,
        vehicle_model,
        registration_number,
        chassis_number,
        engine_number,
        manufacture_year,
        registration_date,
        insurable_value,
        own_damage_cover,
        third_party_cover,
        premium_amount,
        premium_frequency,
        sub_category,
        start_date,
        end_date,
        payment_method,
        contact_number,
        documents,
        userId: selectedUserId
      } = req.body;

      // Determine which user this policy belongs to
      const policyUserId = role === 'admin' && selectedUserId ? selectedUserId : userId;

      // Verify user belongs to same family group (for admin)
      if (role === 'admin' && selectedUserId) {
        const [users] = await db.query(
          'SELECT id FROM users WHERE id = ? AND family_group_id = ?',
          [selectedUserId, familyGroupId]
        );
        if (users.length === 0) {
          return res.status(403).json({ error: 'User not in your family group' });
        }
      }

      const [result] = await db.query(
        `INSERT INTO motor_insurance_policies 
        (user_id, policy_number, insurer_name, agency_name, policy_holder_name, 
         vehicle_make, vehicle_model, registration_number, chassis_number, engine_number,
         manufacture_year, registration_date, insurable_value, own_damage_cover,
         third_party_cover, premium_amount, premium_frequency, sub_category, start_date, end_date, payment_method,
         contact_number, documents)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          policyUserId, policy_number, insurer_name, agency_name, policy_holder_name,
          vehicle_make, vehicle_model, registration_number, chassis_number, engine_number,
          manufacture_year, registration_date, insurable_value, own_damage_cover,
          third_party_cover, premium_amount, premium_frequency, sub_category, start_date, end_date, payment_method,
          contact_number, documents
        ]
      );

      res.json({ id: result.insertId, message: 'Motor insurance policy created successfully' });
    } catch (error) {
      console.error('Error creating motor policy:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        const field = error.message.includes('policy_number') ? 'policy number' :
                     error.message.includes('registration_number') ? 'registration number' :
                     error.message.includes('chassis_number') ? 'chassis number' :
                     error.message.includes('engine_number') ? 'engine number' : 'field';
        return res.status(400).json({ error: `This ${field} already exists` });
      }
      res.status(500).json({ error: 'Failed to create motor policy' });
    }
  }

  async updateMotorPolicy(req, res) {
    try {
      const { id } = req.params;
      const { role, id: userId } = req.user;
      const {
        policy_number,
        insurer_name,
        agency_name,
        policy_holder_name,
        vehicle_make,
        vehicle_model,
        registration_number,
        chassis_number,
        engine_number,
        manufacture_year,
        registration_date,
        insurable_value,
        own_damage_cover,
        third_party_cover,
        premium_amount,
        premium_frequency,
        sub_category,
        start_date,
        end_date,
        payment_method,
        contact_number,
        documents
      } = req.body;

      // Verify ownership
      const [policies] = await db.query(
        'SELECT user_id FROM motor_insurance_policies WHERE id = ?',
        [id]
      );

      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      if (role !== 'admin' && policies[0].user_id !== userId) {
        return res.status(403).json({ error: 'You do not have permission to update this policy' });
      }

      const query = `UPDATE motor_insurance_policies SET
         policy_number = ?, insurer_name = ?, agency_name = ?, policy_holder_name = ?,
         vehicle_make = ?, vehicle_model = ?, registration_number = ?, chassis_number = ?,
         engine_number = ?, manufacture_year = ?, registration_date = ?, insurable_value = ?,
         own_damage_cover = ?, third_party_cover = ?, premium_amount = ?, premium_frequency = ?,
         sub_category = ?, start_date = ?, end_date = ?, payment_method = ?, contact_number = ?, documents = ?
         WHERE id = ?`;
      
      const values = [
        policy_number, insurer_name, agency_name, policy_holder_name,
        vehicle_make, vehicle_model, registration_number, chassis_number,
        engine_number, manufacture_year, registration_date, insurable_value,
        own_damage_cover, third_party_cover, premium_amount, premium_frequency,
        sub_category, start_date, end_date, payment_method, contact_number, documents, id
      ];
      
      console.log('Updating motor policy ID:', id);
      const [result] = await db.query(query, values);

      if (result.affectedRows === 0) {
        console.error('No rows affected by motor policy update for ID:', id);
        return res.status(404).json({ error: 'Policy not found or no changes made' });
      }

      console.log('Motor policy updated successfully, affected rows:', result.affectedRows);
      res.json({ message: 'Motor insurance policy updated successfully' });
    } catch (error) {
      console.error('Error updating motor policy:', error);
      console.error('Error details:', error.message);
      res.status(500).json({ error: 'Failed to update motor policy', details: error.message });
    }
  }

  async deleteMotorPolicy(req, res) {
    try {
      const { id } = req.params;
      const { role, id: userId } = req.user;

      // Verify ownership
      const [policies] = await db.query(
        'SELECT user_id FROM motor_insurance_policies WHERE id = ?',
        [id]
      );

      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      if (role !== 'admin' && policies[0].user_id !== userId) {
        return res.status(403).json({ error: 'You do not have permission to delete this policy' });
      }

      await db.query('DELETE FROM motor_insurance_policies WHERE id = ?', [id]);
      res.json({ message: 'Motor insurance policy deleted successfully' });
    } catch (error) {
      console.error('Error deleting motor policy:', error);
      res.status(500).json({ error: 'Failed to delete motor policy' });
    }
  }
}

module.exports = new MotorInsuranceController();
