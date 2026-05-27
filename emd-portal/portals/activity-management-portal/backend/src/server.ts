import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import tasksRoutes from './routes/tasks';
import meetingsRoutes from './routes/meetings';
import reportsRoutes from './routes/reports';
import leavesRoutes from './routes/leaves';
import adminRoutes from './routes/admin';
import ratingsRoutes from './routes/ratings';
import notificationsRoutes from './routes/notifications';
import uploadCalendarRoutes from './routes/uploadCalendar';
import { initializeMissingActivityNotifier } from './jobs/missingActivityNotifier';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5004;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/meetings', meetingsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/leaves', leavesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ratings', ratingsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/upload-calendar', uploadCalendarRoutes);

// Background jobs
initializeMissingActivityNotifier();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {});
