const request = require('supertest');
const app = require('../src/app');

describe('Health Endpoints', () => {
  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app)
        .get('/api/health')
        .expect(200);
      
      expect(res.body).toHaveProperty('status', 'healthy');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('uptime');
      expect(res.body).toHaveProperty('memory');
    });
  });

  describe('GET /api/health/database', () => {
    it('should return database health status', async () => {
      const res = await request(app)
        .get('/api/health/database')
        .expect(200);
      
      expect(res.body).toHaveProperty('status', 'healthy');
      expect(res.body).toHaveProperty('component', 'database');
    });
  });

  describe('GET /api/health/metrics', () => {
    it('should return application metrics', async () => {
      const res = await request(app)
        .get('/api/health/metrics')
        .expect(200);
      
      expect(res.body).toHaveProperty('status', 'healthy');
      expect(res.body).toHaveProperty('metrics');
      expect(res.body.metrics).toHaveProperty('users_total');
      expect(res.body.metrics).toHaveProperty('tasks_total');
    });
  });
});
