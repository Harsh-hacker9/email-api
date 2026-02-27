import express from 'express';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './src/server/routes/auth';
import templateRoutes from './src/server/routes/templates';
import emailRoutes from './src/server/routes/emails';
import subscriberRoutes from './src/server/routes/subscribers';
import otpRoutes from './src/server/routes/otp';
import contactRoutes from './src/server/routes/contact';
import apiKeyRoutes from './src/server/routes/api_keys';
import trackingRoutes from './src/server/routes/tracking';
import billingRoutes from './src/server/routes/billing';
import securityRoutes from './src/server/routes/security';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(helmet({ contentSecurityPolicy: false })); // Disable CSP for Vite dev server
  app.use(cors());
  app.use(express.json());

  // Public Tracking Routes (must be before API routes or handled separately)
  app.use('/tracking', trackingRoutes);

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/templates', templateRoutes);
  app.use('/api/emails', emailRoutes);
  app.use('/api/subscribers', subscriberRoutes);
  app.use('/api/otp', otpRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/api-keys', apiKeyRoutes);
  app.use('/api/billing', billingRoutes);
  app.use('/api/security', securityRoutes);

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
