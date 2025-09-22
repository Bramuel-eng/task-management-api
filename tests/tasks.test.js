const request = require('supertest');
const app = require('../src/app');

describe('Task Endpoints', () => {
  let authToken;
  let userId;

  beforeEach(async () => {
    // Register and login a user
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({
        username: `taskuser${Date.now()}`,
        email: `tasks${Date.now()}@example.com`,
        password: 'password123'
      });
    
    authToken = registerRes.body.token;
    userId = registerRes.body.user.id;
  });

  describe('POST /api/tasks', () => {
    it('should create a new task', async () => {
      const newTask = {
        title: 'Test Task',
        description: 'This is a test task',
        priority: 'high'
      };

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(newTask)
        .expect(201);
      
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.task).toHaveProperty('title', newTask.title);
      expect(res.body.task).toHaveProperty('priority', newTask.priority);
      expect(res.body.task).toHaveProperty('status', 'pending');
    });

    it('should not create task without authentication', async () => {
      const newTask = {
        title: 'Test Task',
        description: 'This is a test task'
      };

      await request(app)
        .post('/api/tasks')
        .send(newTask)
        .expect(401);
    });

    it('should not create task with invalid data', async () => {
      const invalidTask = {
        title: '', // Empty title should fail validation
        priority: 'invalid-priority'
      };

      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidTask)
        .expect(400);
    });
  });

  describe('GET /api/tasks', () => {
    beforeEach(async () => {
      // Create a few test tasks
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Task 1',
          description: 'First task',
          priority: 'high'
        });

      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Task 2',
          description: 'Second task',
          priority: 'low'
        });
    });

    it('should get all tasks for authenticated user', async () => {
      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('tasks');
      expect(res.body.tasks).toHaveLength(2);
      expect(res.body).toHaveProperty('count', 2);
    });

    it('should not get tasks without authentication', async () => {
      await request(app)
        .get('/api/tasks')
        .expect(401);
    });
  });
});
