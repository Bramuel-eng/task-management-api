const express = require('express');
const router = express.Router();
const { getDb } = require('../database/db');

// GET /api/health - Basic health check
router.get('/', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// GET /api/health/database - Database health check
router.get('/database', (req, res) => {
  try {
    const db = getDb();
    
    db.get('SELECT 1 as test', (err, row) => {
      if (err) {
        return res.status(500).json({
          status: 'unhealthy',
          component: 'database',
          error: 'Database connection failed'
        });
      }
      
      res.json({
        status: 'healthy',
        component: 'database',
        timestamp: new Date().toISOString()
      });
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      component: 'database',
      error: error.message
    });
  }
});

// GET /api/health/metrics - Application metrics
router.get('/metrics', (req, res) => {
  const db = getDb();
  
  db.all('SELECT COUNT(*) as count FROM users', (err, userCount) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    db.all('SELECT COUNT(*) as count FROM tasks', (err, taskCount) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      res.json({
        status: 'healthy',
        metrics: {
          users_total: userCount[0]?.count || 0,
          tasks_total: taskCount[0]?.count || 0,
          uptime_seconds: process.uptime(),
          memory_usage_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          node_version: process.version
        },
        timestamp: new Date().toISOString()
      });
    });
  });
});

module.exports = router;
