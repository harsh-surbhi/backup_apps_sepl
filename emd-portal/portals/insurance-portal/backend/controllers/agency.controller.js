const db = require('../config/database');

class AgencyController {
  // Get all agencies
  async getAllAgencies(req, res) {
    try {
      const [agencies] = await db.query(
        'SELECT * FROM agencies ORDER BY name ASC'
      );
      res.json(agencies);
    } catch (error) {
      console.error('Get agencies error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get single agency by ID
  async getAgencyById(req, res) {
    try {
      const { id } = req.params;
      const [agencies] = await db.query(
        'SELECT * FROM agencies WHERE id = ?',
        [id]
      );
      
      if (agencies.length === 0) {
        return res.status(404).json({ error: 'Agency not found' });
      }
      
      res.json(agencies[0]);
    } catch (error) {
      console.error('Get agency error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Create new agency (Admin only)
  async createAgency(req, res) {
    try {
      const { name, agentName, agentCountryCode, agentNumber, agentEmail } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: 'Agency name is required' });
      }

      const [result] = await db.query(
        `INSERT INTO agencies (name, agent_name, agent_country_code, agent_number, agent_email) 
         VALUES (?, ?, ?, ?, ?)`,
        [name, agentName || null, agentCountryCode || 'IN', agentNumber || null, agentEmail || null]
      );

      res.status(201).json({ 
        message: 'Agency created successfully', 
        id: result.insertId 
      });
    } catch (error) {
      console.error('Create agency error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Update agency (Admin only)
  async updateAgency(req, res) {
    try {
      const { id } = req.params;
      const { name, agentName, agentCountryCode, agentNumber, agentEmail } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Agency name is required' });
      }

      const [result] = await db.query(
        `UPDATE agencies 
         SET name = ?, agent_name = ?, agent_country_code = ?, agent_number = ?, agent_email = ?
         WHERE id = ?`,
        [name, agentName || null, agentCountryCode || 'IN', agentNumber || null, agentEmail || null, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Agency not found' });
      }

      res.json({ message: 'Agency updated successfully' });
    } catch (error) {
      console.error('Update agency error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Delete agency (Admin only)
  async deleteAgency(req, res) {
    try {
      const { id } = req.params;

      const [result] = await db.query(
        'DELETE FROM agencies WHERE id = ?',
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Agency not found' });
      }

      res.json({ message: 'Agency deleted successfully' });
    } catch (error) {
      console.error('Delete agency error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new AgencyController();
