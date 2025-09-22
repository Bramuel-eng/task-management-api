
// Only start server if not in test environment
if (require.main === module) {
  // Initialize database and start server
  db.init().then(() => {
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      console.log(`Task Management API running on http://localhost:${PORT}`);
    });
  }).catch(err => {
    logger.error('Failed to initialize database:', err);
    process.exit(1);
  });
} else {
  // For tests, just initialize database
  db.init().catch(err => {
    console.error('Failed to initialize database:', err);
  });
}

module.exports = app;
