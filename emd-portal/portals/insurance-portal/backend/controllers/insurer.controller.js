const db = require('../config/database');

class InsurerController {
  // Get all insurers
  async getAllInsurers(req, res) {
    try {
      const [insurers] = await db.query(
        'SELECT * FROM insurers ORDER BY name ASC'
      );
      res.json(insurers);
    } catch (error) {
      console.error('Get insurers error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get single insurer
  async getInsurerById(req, res) {
    try {
      const { id } = req.params;
      const [insurers] = await db.query(
        'SELECT * FROM insurers WHERE id = ?',
        [id]
      );

      if (insurers.length === 0) {
        return res.status(404).json({ error: 'Insurer not found' });
      }

      res.json(insurers[0]);
    } catch (error) {
      console.error('Get insurer error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Create new insurer (Admin only)
  async createInsurer(req, res) {
    try {
      const { name, website, phone, email } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Insurer name is required' });
      }

      const [result] = await db.query(
        'INSERT INTO insurers (name, website, phone, email) VALUES (?, ?, ?, ?)',
        [name, website || null, phone || null, email || null]
      );

      res.status(201).json({
        message: 'Insurer created successfully',
        insurerId: result.insertId
      });
    } catch (error) {
      console.error('Create insurer error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Update insurer (Admin only)
  async updateInsurer(req, res) {
    try {
      const { id } = req.params;
      const { name, website, phone, email } = req.body;

      const [insurers] = await db.query('SELECT id FROM insurers WHERE id = ?', [id]);
      if (insurers.length === 0) {
        return res.status(404).json({ error: 'Insurer not found' });
      }

      const updates = [];
      const values = [];

      if (name !== undefined) {
        updates.push('name = ?');
        values.push(name);
      }
      if (website !== undefined) {
        updates.push('website = ?');
        values.push(website);
      }
      if (phone !== undefined) {
        updates.push('phone = ?');
        values.push(phone);
      }
      if (email !== undefined) {
        updates.push('email = ?');
        values.push(email);
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(id);
      await db.query(
        `UPDATE insurers SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      res.json({ message: 'Insurer updated successfully' });
    } catch (error) {
      console.error('Update insurer error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Delete insurer (Admin only)
  async deleteInsurer(req, res) {
    try {
      const { id } = req.params;

      const [insurers] = await db.query('SELECT name FROM insurers WHERE id = ?', [id]);
      if (insurers.length === 0) {
        return res.status(404).json({ error: 'Insurer not found' });
      }
      const insurerName = insurers[0].name;

      // Check if insurer has associated policies (stored by name)
      const [policies] = await db.query(
        'SELECT COUNT(*) as count FROM insurance_policies WHERE LOWER(TRIM(insurer_name)) = LOWER(TRIM(?))',
        [insurerName]
      );

      if (policies[0].count > 0) {
        return res.status(400).json({ 
          error: 'Cannot delete insurer with associated policies' 
        });
      }

      const [result] = await db.query('DELETE FROM insurers WHERE id = ?', [id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Insurer not found' });
      }

      res.json({ message: 'Insurer deleted successfully' });
    } catch (error) {
      console.error('Delete insurer error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new InsurerController();
