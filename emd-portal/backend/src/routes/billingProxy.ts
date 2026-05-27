import { Router } from 'express';
import axios from 'axios';

const router = Router();

const BILLING_BACKEND_URL = 'http://localhost:3004/api';

// Proxy all billing portal requests to the billing backend
router.all('/*', async (req, res) => {
  try {
    const path = req.path;
    const url = `${BILLING_BACKEND_URL}${path}`;
    
    const response = await axios({
      method: req.method,
      url,
      data: req.body,
      params: req.query,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    res.status(response.status).json(response.data);
  } catch (error: any) {
    console.error('Billing proxy error:', error.message);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to connect to billing service' 
      });
    }
  }
});

export default router;
