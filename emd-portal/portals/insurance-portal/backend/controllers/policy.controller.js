const db = require('../config/database');
const { generateSeplReferenceNumber } = require('../utils/referenceNumber');

class PolicyController {
  // Get all policies (Admin sees all, User sees only their own)
  async getAllPolicies(req, res) {
    try {
      const familyGroupId = req.user.familyGroupId;
      const userId = req.user.id;
      const role = req.user.role;
      
      console.log(`[Policy API] ==== Policy Request ====`);
      console.log(`[Policy API] User ID: ${userId} (type: ${typeof userId})`);
      console.log(`[Policy API] Role: "${role}" (type: ${typeof role})`);
      console.log(`[Policy API] FamilyGroupId: ${familyGroupId} (type: ${typeof familyGroupId})`);
      
      if (!familyGroupId) {
        return res.status(400).json({ error: 'Invalid family group' });
      }
      
      let query = `
        SELECT p.*, u.first_name, u.last_name
        FROM insurance_policies p
        JOIN users u ON p.user_id = u.id
        WHERE u.family_group_id = ?
      `;
      const params = [familyGroupId];

      // Regular users only see their own policies
      console.log(`[Policy API] Checking role: role !== 'admin' evaluates to ${role !== 'admin'}`);
      if (role !== 'admin') {
        query += ' AND p.user_id = ?';
        params.push(userId);
      }

      query += ' ORDER BY p.created_at DESC';

      // Auto-mark expired policies as Inactive before returning
      await db.query(
        `UPDATE insurance_policies p
         JOIN users u ON p.user_id = u.id
         SET p.continue_status = 'Inactive'
         WHERE u.family_group_id = ?
           AND DATE(p.expiry_date) < CURDATE()
           AND p.continue_status = 'Active'`,
        [familyGroupId]
      );

      console.log(`[Policy API] Final Query: ${query}`);
      console.log(`[Policy API] Query Params: ${JSON.stringify(params)}`);
      
      const [policies] = await db.query(query, params);
      
      console.log(`[Policy API] Query successful - Returned ${policies.length} policies`);
      if (policies.length > 0) {
        console.log(`[Policy API] First policy:`, JSON.stringify(policies[0]));
      }
      
      res.json(policies);
    } catch (error) {
      console.error('[Policy API] Get policies error:', error);
      res.status(500).json({ error: 'Failed to fetch policies. Please try again later.' });
    }
  }

  // Get single policy
  async getPolicyById(req, res) {
    try {
      const { id } = req.params;
      const familyGroupId = req.user.familyGroupId;

      if (!id || isNaN(id)) {
        return res.status(400).json({ error: 'Invalid policy ID' });
      }

      const [policies] = await db.query(
        `SELECT p.*, u.first_name, u.last_name
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE p.id = ? AND u.family_group_id = ?`,
        [id, familyGroupId]
      );

      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      const policy = policies[0];

      // Regular users can only view their own policies
      if (req.user.role !== 'admin' && policy.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied. You can only view your own policies.' });
      }

      res.json(policy);
    } catch (error) {
      console.error('[Policy API] Get policy error:', error);
      res.status(500).json({ error: 'Failed to fetch policy details. Please try again later.' });
    }
  }

  // Create new policy
  async createPolicy(req, res) {
    try {
      const {
        userId,
        insurerName,
        policyType,
        subCategory,
        agencyName,
        agentName,
        agentCountryCode,
        agentNumber,
        agentEmail,
        policyHolderName,
        dateOfBirth,
        gender,
        nomineeName,
        relationshipWithNominee,
        policyStatus,
        paymentMethod,
        documents,
        policyNumber,
        sumInsured,
        premiumAmount,
        premiumFrequency,
        riskCoverage,
        refundabilityType,
        startDate,
        expiryDate,
        // Motor insurance fields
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
        vehicle_type,
        vehicle_details,
        third_party_limit,
        deductible,
        // Property insurance fields
        property_address,
        contents_list,
        contact_number,
        contact_country_code,
        // Home Insurance specific fields
        building_sum_insured,
        contents_sum_insured,
        construction_type,
        year_built,
        // Office/Commercial Property specific fields
        company_name,
        // Fire Insurance specific fields
        coverage_details,
        // Shop Insurance specific fields
        business_name,
        shop_address,
        business_interruption_cover,
        // Electronics/Gadget Insurance specific fields
        owner_name,
        item_description,
        brand,
        model,
        serial_number,
        purchase_date,
        coverage_period,
        // Life Insurance specific fields
        insurance_plan,
        term_years,
        sum_assured,
        coverage_amount,
        rider_benefits,
        medical_checkup_required
      } = req.body;

      const familyGroupId = req.user.familyGroupId;

      // Generate SEPL reference number if policyNumber is not provided
      let finalPolicyNumber = policyNumber;
      if (!policyNumber || policyNumber.trim() === '') {
        try {
          finalPolicyNumber = await generateSeplReferenceNumber();
        } catch (error) {
          return res.status(500).json({ error: 'Failed to generate policy reference number' });
        }
      }

      // Validate required fields
      if (!insurerName || !policyType || !sumInsured || !premiumAmount || !premiumFrequency || !startDate || !expiryDate) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Normalize premiumFrequency to allowed enum
      const allowedFrequencies = ['monthly', 'quarterly', 'yearly'];
      const normalizedFreq = (premiumFrequency || '').toLowerCase();
      if (!allowedFrequencies.includes(normalizedFreq)) {
        return res.status(400).json({ error: 'Invalid premium frequency' });
      }

      // Auto-determine continue_status based on expiry date
      const today = new Date(); today.setHours(0,0,0,0);
      const expiry = expiryDate ? new Date(expiryDate) : null;
      const autoContinueStatus = (expiry && expiry < today) ? 'Inactive' : 'Active';

      // Determine target user
      let targetUserId = userId || req.user.id;

      // Regular users can only create policies for themselves
      if (req.user.role !== 'admin') {
        targetUserId = req.user.id;
      } else {
        // Admin must verify target user is in same family
        const [users] = await db.query(
          'SELECT id FROM users WHERE id = ? AND family_group_id = ?',
          [targetUserId, familyGroupId]
        );
        if (users.length === 0) {
          return res.status(400).json({ error: 'Invalid user ID' });
        }
      }

      const [result] = await db.query(
        `INSERT INTO insurance_policies 
         (user_id, insurer_name, policy_type, sub_category, agency_name, agent_name, agent_country_code, agent_number, agent_email, policy_holder_name, date_of_birth, gender, nominee_name, relationship_with_nominee, policy_status, payment_method, documents, policy_number, insurance_plan, sum_insured, premium_amount, risk_coverage, refundability_type, premium_frequency, start_date, expiry_date, term_years, sum_assured, coverage_amount, rider_benefits, medical_checkup_required, vehicle_make, vehicle_model, registration_number, chassis_number, engine_number, manufacture_year, registration_date, insurable_value, own_damage_cover, third_party_cover, vehicle_type, vehicle_details, third_party_limit, deductible, property_address, contents_list, contact_number, contact_country_code, building_sum_insured, contents_sum_insured, construction_type, year_built, company_name, coverage_details, business_name, shop_address, business_interruption_cover, owner_name, item_description, brand, model, serial_number, purchase_date, coverage_period, continue_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[
          targetUserId,
          insurerName,
          policyType,
          subCategory || null,
          agencyName || null,
          agentName || null,
          agentCountryCode || null,
          agentNumber || null,
          agentEmail || null,
          policyHolderName || null,
          dateOfBirth || null,
          gender || null,
          nomineeName || null,
          relationshipWithNominee || null,
          policyStatus || null,
          paymentMethod || null,
          documents || null,
          finalPolicyNumber,
          insurance_plan || null,
          sumInsured,
          premiumAmount,
          riskCoverage || null,
          refundabilityType || 'Non-Refundable',
          normalizedFreq,
          startDate,
          expiryDate,
          term_years || null,
          sum_assured || null,
          coverage_amount || null,
          rider_benefits || null,
          medical_checkup_required || null,
          vehicle_make || null,
          vehicle_model || null,
          registration_number || null,
          chassis_number || null,
          engine_number || null,
          manufacture_year || null,
          registration_date || null,
          insurable_value || null,
          own_damage_cover || null,
          third_party_cover || null,
          vehicle_type || null,
          vehicle_details || null,
          third_party_limit || null,
          deductible || null,
          property_address || null,
          contents_list || null,
          contact_number || null,
          contact_country_code || null,
          building_sum_insured || null,
          contents_sum_insured || null,
          construction_type || null,
          year_built || null,
          company_name || null,
          coverage_details || null,
          business_name || null,
          shop_address || null,
          business_interruption_cover || null,
          owner_name || null,
          item_description || null,
          brand || null,
          model || null,
          serial_number || null,
          purchase_date || null,
          coverage_period || null,
          autoContinueStatus
        ]
      );

      res.status(201).json({
        message: 'Policy created successfully',
        policyId: result.insertId
      });
    } catch (error) {
      console.error('Create policy error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Update policy
  async updatePolicy(req, res) {
    try {
      const { id } = req.params;
      
      console.log('=== POLICY UPDATE DEBUG ===');
      console.log('Policy ID:', id);
      console.log('Request body:', JSON.stringify(req.body, null, 2));
      console.log('User:', req.user?.id, req.user?.role);

      const cleanedBody = Object.fromEntries(
        Object.entries(req.body).map(([key, value]) => [key, value === '' ? undefined : value])
      );
      
      const {
        userId,
        insurerName,
        policyType,
        subCategory,
        agencyName,
        agentName,
        agentCountryCode,
        agentNumber,
        agentEmail,
        policyHolderName,
        dateOfBirth,
        gender,
        nomineeName,
        relationshipWithNominee,
        policyStatus,
        paymentMethod,
        documents,
        policyNumber,
        sumInsured,
        premiumAmount,
        premiumFrequency,
        riskCoverage,
        refundabilityType,
        startDate,
        expiryDate,
        // Motor insurance fields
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
        vehicle_type,
        vehicle_details,
        third_party_limit,
        deductible,
        // Property insurance fields
        property_address,
        contents_list,
        contact_number,
        contact_country_code,
        // Home Insurance specific fields
        building_sum_insured,
        contents_sum_insured,
        construction_type,
        year_built,
        // Office/Commercial Property specific fields
        company_name,
        // Fire Insurance specific fields
        coverage_details,
        // Shop Insurance specific fields
        business_name,
        shop_address,
        business_interruption_cover,
        // Electronics/Gadget Insurance specific fields
        owner_name,
        item_description,
        brand,
        model,
        serial_number,
        purchase_date,
        coverage_period,
        // Life Insurance specific fields
        insurance_plan,
        term_years,
        sum_assured,
        coverage_amount,
        rider_benefits,
        medical_checkup_required,
        continueStatus
      } = cleanedBody;

      // Convert empty strings to null for decimal/numeric fields to avoid SQL errors
      const sanitizeDecimal = (value) => (value === '' || value === undefined || value === null) ? null : value;
      const sanitizeInt = (value) => (value === '' || value === undefined || value === null) ? null : value;

      const familyGroupId = req.user.familyGroupId;

      // Check if policy exists and belongs to family
      const [policies] = await db.query(
        `SELECT p.user_id FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE p.id = ? AND u.family_group_id = ?`,
        [id, familyGroupId]
      );

      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      const policy = policies[0];

      // Regular users can only update their own policies
      if (req.user.role !== 'admin' && policy.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Build update query
      const updates = [];
      const values = [];
      const normalizeDate = (value) => (value === '' ? null : value);

      if (insurerName !== undefined) {
        updates.push('insurer_name = ?');
        values.push(insurerName);
      }
      if (policyType !== undefined) {
        updates.push('policy_type = ?');
        values.push(policyType);
      }
      if (subCategory !== undefined) {
        updates.push('sub_category = ?');
        values.push(subCategory);
      }
      if (agencyName !== undefined) {
        updates.push('agency_name = ?');
        values.push(agencyName);
      }
      if (agentName !== undefined) {
        updates.push('agent_name = ?');
        values.push(agentName);
      }
      if (agentCountryCode !== undefined) {
        updates.push('agent_country_code = ?');
        values.push(agentCountryCode);
      }
      if (agentNumber !== undefined) {
        updates.push('agent_number = ?');
        values.push(agentNumber);
      }
      if (agentEmail !== undefined) {
        updates.push('agent_email = ?');
        values.push(agentEmail);
      }
      if (policyHolderName !== undefined) {
        updates.push('policy_holder_name = ?');
        values.push(policyHolderName);
      }
      // Handle userId update for admin users mapping policy to different family members
      if (userId !== undefined && req.user.role === 'admin') {
        updates.push('user_id = ?');
        values.push(userId);
      }
      if (dateOfBirth !== undefined) {
        updates.push('date_of_birth = ?');
        values.push(normalizeDate(dateOfBirth));
      }
      if (gender !== undefined) {
        updates.push('gender = ?');
        values.push(gender);
      }
      if (nomineeName !== undefined) {
        updates.push('nominee_name = ?');
        values.push(nomineeName);
      }
      if (relationshipWithNominee !== undefined) {
        updates.push('relationship_with_nominee = ?');
        values.push(relationshipWithNominee);
      }
      if (policyStatus !== undefined) {
        updates.push('policy_status = ?');
        values.push(policyStatus);
      }
      if (paymentMethod !== undefined) {
        updates.push('payment_method = ?');
        values.push(paymentMethod);
      }
      if (documents !== undefined) {
        updates.push('documents = ?');
        values.push(documents);
      }
      if (policyNumber !== undefined) {
        updates.push('policy_number = ?');
        values.push(policyNumber);
      }
      if (sumInsured !== undefined) {
        updates.push('sum_insured = ?');
        values.push(sumInsured);
      }
      if (premiumAmount !== undefined) {
        updates.push('premium_amount = ?');
        values.push(premiumAmount);
      }
      if (riskCoverage !== undefined) {
        updates.push('risk_coverage = ?');
        values.push(riskCoverage);
      }
      if (refundabilityType !== undefined) {
        updates.push('refundability_type = ?');
        values.push(refundabilityType);
      }
      if (premiumFrequency !== undefined) {
        updates.push('premium_frequency = ?');
        values.push(premiumFrequency);
      }
      if (startDate !== undefined) {
        updates.push('start_date = ?');
        values.push(normalizeDate(startDate));
      }
      if (expiryDate !== undefined) {
        updates.push('expiry_date = ?');
        values.push(normalizeDate(expiryDate));
      }
      if (insurance_plan !== undefined) {
        updates.push('insurance_plan = ?');
        values.push(insurance_plan);
      }
      if (term_years !== undefined) {
        updates.push('term_years = ?');
        values.push(sanitizeInt(term_years));
      }
      if (sum_assured !== undefined) {
        updates.push('sum_assured = ?');
        values.push(sanitizeDecimal(sum_assured));
      }
      if (coverage_amount !== undefined) {
        updates.push('coverage_amount = ?');
        values.push(sanitizeDecimal(coverage_amount));
      }
      if (rider_benefits !== undefined) {
        updates.push('rider_benefits = ?');
        values.push(rider_benefits);
      }
      if (medical_checkup_required !== undefined) {
        updates.push('medical_checkup_required = ?');
        values.push(medical_checkup_required);
      }
      if (vehicle_make !== undefined) {
        updates.push('vehicle_make = ?');
        values.push(vehicle_make);
      }
      if (vehicle_model !== undefined) {
        updates.push('vehicle_model = ?');
        values.push(vehicle_model);
      }
      if (registration_number !== undefined) {
        updates.push('registration_number = ?');
        values.push(registration_number);
      }
      if (chassis_number !== undefined) {
        updates.push('chassis_number = ?');
        values.push(chassis_number);
      }
      if (engine_number !== undefined) {
        updates.push('engine_number = ?');
        values.push(engine_number);
      }
      if (manufacture_year !== undefined) {
        updates.push('manufacture_year = ?');
        values.push(sanitizeInt(manufacture_year));
      }
      if (registration_date !== undefined) {
        updates.push('registration_date = ?');
        values.push(normalizeDate(registration_date));
      }
      if (insurable_value !== undefined) {
        updates.push('insurable_value = ?');
        values.push(sanitizeDecimal(insurable_value));
      }
      if (own_damage_cover !== undefined) {
        updates.push('own_damage_cover = ?');
        values.push(own_damage_cover);
      }
      if (third_party_cover !== undefined) {
        updates.push('third_party_cover = ?');
        values.push(third_party_cover);
      }
      if (vehicle_type !== undefined) {
        updates.push('vehicle_type = ?');
        values.push(vehicle_type);
      }
      if (vehicle_details !== undefined) {
        updates.push('vehicle_details = ?');
        values.push(vehicle_details);
      }
      if (third_party_limit !== undefined) {
        updates.push('third_party_limit = ?');
        values.push(third_party_limit);
      }
      if (deductible !== undefined) {
        updates.push('deductible = ?');
        values.push(deductible);
      }
      if (property_address !== undefined) {
        updates.push('property_address = ?');
        values.push(property_address);
      }
      if (contents_list !== undefined) {
        updates.push('contents_list = ?');
        values.push(contents_list);
      }
      if (contact_number !== undefined) {
        updates.push('contact_number = ?');
        values.push(contact_number);
      }
      if (contact_country_code !== undefined) {
        updates.push('contact_country_code = ?');
        values.push(contact_country_code);
      }
      if (building_sum_insured !== undefined) {
        updates.push('building_sum_insured = ?');
        values.push(sanitizeDecimal(building_sum_insured));
      }
      if (contents_sum_insured !== undefined) {
        updates.push('contents_sum_insured = ?');
        values.push(sanitizeDecimal(contents_sum_insured));
      }
      if (construction_type !== undefined) {
        updates.push('construction_type = ?');
        values.push(construction_type);
      }
      if (year_built !== undefined) {
        updates.push('year_built = ?');
        values.push(sanitizeInt(year_built));
      }
      if (company_name !== undefined) {
        updates.push('company_name = ?');
        values.push(company_name);
      }
      if (coverage_details !== undefined) {
        updates.push('coverage_details = ?');
        values.push(coverage_details);
      }
      if (business_name !== undefined) {
        updates.push('business_name = ?');
        values.push(business_name);
      }
      if (shop_address !== undefined) {
        updates.push('shop_address = ?');
        values.push(shop_address);
      }
      if (business_interruption_cover !== undefined) {
        updates.push('business_interruption_cover = ?');
        values.push(business_interruption_cover);
      }
      if (owner_name !== undefined) {
        updates.push('owner_name = ?');
        values.push(owner_name);
      }
      if (item_description !== undefined) {
        updates.push('item_description = ?');
        values.push(item_description);
      }
      if (brand !== undefined) {
        updates.push('brand = ?');
        values.push(brand);
      }
      if (model !== undefined) {
        updates.push('model = ?');
        values.push(model);
      }
      if (serial_number !== undefined) {
        updates.push('serial_number = ?');
        values.push(serial_number);
      }
      if (purchase_date !== undefined) {
        updates.push('purchase_date = ?');
        values.push(normalizeDate(purchase_date));
      }
      if (coverage_period !== undefined) {
        updates.push('coverage_period = ?');
        values.push(sanitizeInt(coverage_period));
      }
      // Handle continue_status: user can set Active/Inactive, but force Inactive if expired
      if (continueStatus !== undefined) {
        // Check if expiry_date would make it expired (force Inactive)
        const effectiveExpiry = expiryDate ? new Date(expiryDate) : null;
        const today = new Date(); today.setHours(0,0,0,0);
        const forceInactive = effectiveExpiry && effectiveExpiry < today;
        updates.push('continue_status = ?');
        values.push(forceInactive ? 'Inactive' : (continueStatus === 'Inactive' ? 'Inactive' : 'Active'));
      }
      // Auto-mark inactive when expiry_date is updated to a past date
      if (expiryDate !== undefined && continueStatus === undefined) {
        const effectiveExpiry = expiryDate ? new Date(expiryDate) : null;
        const today = new Date(); today.setHours(0,0,0,0);
        if (effectiveExpiry && effectiveExpiry < today) {
          updates.push('continue_status = ?');
          values.push('Inactive');
        }
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(id);
      const query = `UPDATE insurance_policies SET ${updates.join(', ')} WHERE id = ?`;
      
      console.log('=== EXECUTING UPDATE ===');
      console.log('Policy ID:', id);
      console.log('Number of fields to update:', updates.length);
      console.log('Fields:', updates.slice(0, 10).join(', '), updates.length > 10 ? '...' : '');
      console.log('Sample values:', values.slice(0, 5));
      
      const [result] = await db.query(query, values);

      if (result.affectedRows === 0) {
        console.error('No rows affected by update for policy ID:', id);
        return res.status(404).json({ error: 'Policy not found or no changes made' });
      }

      console.log('Policy updated successfully, affected rows:', result.affectedRows);
      res.json({ message: 'Policy updated successfully' });
    } catch (error) {
      console.error('Update policy error:', error);
      console.error('Error details:', error.message);
      res.status(500).json({ error: 'Server error', details: error.message });
    }
  }

  // Delete policy (admin only) — also removes all related payment_history records
  async deletePolicy(req, res) {
    try {
      const { id } = req.params;
      const familyGroupId = req.user.familyGroupId;

      // Only admins can delete policies
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied. Only admins can delete policies.' });
      }

      // Check if policy exists and belongs to this family group
      const [policies] = await db.query(
        `SELECT p.id, p.user_id FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE p.id = ? AND u.family_group_id = ?`,
        [id, familyGroupId]
      );

      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      // Delete all related payment history first (avoids FK constraint issues)
      await db.query('DELETE FROM payment_history WHERE policy_id = ? AND policy_source = ?', [id, 'regular']);

      // Now delete the policy itself
      await db.query('DELETE FROM insurance_policies WHERE id = ?', [id]);

      res.json({ message: 'Policy and all related payment records deleted successfully' });
    } catch (error) {
      console.error('Delete policy error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new PolicyController();
