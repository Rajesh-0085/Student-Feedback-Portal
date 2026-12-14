const path = require('node:path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const feedbackRoutes = require('./routes/feedbackRoutes');

dotenv.config();

const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false }));

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/feedback', feedbackRoutes);

  // Serve static frontend assets
  const frontendDir = path.resolve(__dirname, '../frontend');
  app.use(express.static(frontendDir));

  // Explicit 404 for unknown API routes
  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON request payload.'
      });
    }

    console.error('Server error:', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal server error.'
    });
  });

  return app;
};

const startServer = async () => {
  const PORT = Number(process.env.PORT) || 5000;
  await connectDB();

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`Student Feedback Portal server listening on http://localhost:${PORT}`);
  });
  return server;
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
