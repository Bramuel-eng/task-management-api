const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { getDb } = require('../database/db');
const auth = require('../middleware/auth');

// Validation schemas
const createTaskSchema = Joi.object({
  title: Joi.string().min(1).max(100).required(),
  description: Joi.string().max(500).optional(),
  priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
  status: Joi.string().valid('pending', 'in-progress', 'completed').default('pending')
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(1).max(100).optional(),
  description: Joi.string().max(500).optional(),
  priority: Joi.string().valid('low', 'medium', 'high').optional(),
  status: Joi.string().valid('pending', 'in-progress', 'completed').optional()
});

// GET /api/tasks - Get all tasks for authenticated user
router.get('/', auth, (req, res) => {
  const db = getDb();
  
  db.all(
    'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({
        success: true,
        tasks: rows,
        count: rows.length
      });
    }
  );
});

// GET /api/tasks/:id - Get specific task
router.get('/:id', auth, (req, res) => {
  const db = getDb();
  const taskId = req.params.id;
  
  db.get(
    'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
    [taskId, req.user.id],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!row) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.json({
        success: true,
        task: row
      });
    }
  );
});

// POST /api/tasks - Create new task
router.post('/', auth, (req, res) => {
  const { error, value } = createTaskSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation error',
      details: error.details[0].message
    });
  }
  
  const db = getDb();
  const { title, description, priority, status } = value;
  
  db.run(
    'INSERT INTO tasks (title, description, priority, status, user_id) VALUES (?, ?, ?, ?, ?)',
    [title, description, priority, status, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      // Get the created task
      db.get(
        'SELECT * FROM tasks WHERE id = ?',
        [this.lastID],
        (err, row) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          res.status(201).json({
            success: true,
            message: 'Task created successfully',
            task: row
          });
        }
      );
    }
  );
});

// PUT /api/tasks/:id - Update task
router.put('/:id', auth, (req, res) => {
  const { error, value } = updateTaskSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation error',
      details: error.details[0].message
    });
  }
  
  const db = getDb();
  const taskId = req.params.id;
  
  // Check if task exists and belongs to user
  db.get(
    'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
    [taskId, req.user.id],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!row) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // Build update query dynamically
      const updates = [];
      const values = [];
      
      Object.keys(value).forEach(key => {
        updates.push(`${key} = ?`);
        values.push(value[key]);
      });
      
      if (updates.length === 0) {
        return res.status(400).json({ error: 'No valid fields to update' });
      }
      
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(taskId, req.user.id);
      
      db.run(
        `UPDATE tasks SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
        values,
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          
          // Get updated task
          db.get(
            'SELECT * FROM tasks WHERE id = ?',
            [taskId],
            (err, updatedRow) => {
              if (err) {
                return res.status(500).json({ error: 'Database error' });
              }
              res.json({
                success: true,
                message: 'Task updated successfully',
                task: updatedRow
              });
            }
          );
        }
      );
    }
  );
});

// DELETE /api/tasks/:id - Delete task
router.delete('/:id', auth, (req, res) => {
  const db = getDb();
  const taskId = req.params.id;
  
  db.run(
    'DELETE FROM tasks WHERE id = ? AND user_id = ?',
    [taskId, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      res.json({
        success: true,
        message: 'Task deleted successfully'
      });
    }
  );
});

// GET /api/tasks/user/stats - Get task statistics
router.get('/user/stats', auth, (req, res) => {
  const db = getDb();
  
  db.all(
    `SELECT 
      status,
      COUNT(*) as count,
      priority
    FROM tasks 
    WHERE user_id = ? 
    GROUP BY status, priority`,
    [req.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      const stats = {
        total: 0,
        by_status: {},
        by_priority: {}
      };
      
      rows.forEach(row => {
        stats.total += row.count;
        stats.by_status[row.status] = (stats.by_status[row.status] || 0) + row.count;
        stats.by_priority[row.priority] = (stats.by_priority[row.priority] || 0) + row.count;
      });
      
      res.json({
        success: true,
        stats
      });
    }
  );
});

module.exports = router;
