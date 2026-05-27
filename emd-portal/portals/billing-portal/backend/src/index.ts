import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import projectRoutes from './routes/projects';
import oemRoutes from './routes/oems';
import dashboardRoutes from './routes/dashboard';
import partnersRoutes from './routes/partners';
import productRoutes from './routes/products';
import purchaseHeaderRoutes from './routes/purchaseHeaders';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/projects', projectRoutes);
app.use('/api/oems', oemRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/partners', partnersRoutes);
app.use('/api/products', productRoutes);
app.use('/api/purchase-headers', purchaseHeaderRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Billing Portal API' });
});

app.listen(PORT, () => {
  console.log(`✓ Billing Portal Backend running on port ${PORT}`);
});

export default app;
