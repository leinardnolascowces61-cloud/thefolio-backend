// backend/routes/comment.routes.js
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const { protect } = require('../middleware/auth.middleware'); 
const { memberOrAdmin } = require('../middleware/role.middleware');

// GET /api/comments/:postId - Public
router.get('/:postId', async (req, res) => {
  try {
    const comments = await pool.query(
      `SELECT c.*, u.name AS author_name, u.profile_pic AS author_pic 
       FROM comments c 
       JOIN users u ON c.author_id = u.id 
       WHERE c.post_id = $1 
       ORDER BY c.created_at DESC`,
      [req.params.postId]
    );
    res.json(comments.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/comments/:postId - Members Only
router.post('/:postId', protect, memberOrAdmin, async (req, res) => {
  try {
    const newComment = await pool.query(
      'INSERT INTO comments (post_id, author_id, body) VALUES ($1, $2, $3) RETURNING *',
      [req.params.postId, req.user.id, req.body.body] 
    );

    const commentWithAuthor = await pool.query(
      `SELECT c.*, u.name AS author_name, u.profile_pic AS author_pic 
       FROM comments c 
       JOIN users u ON c.author_id = u.id 
       WHERE c.id = $1`,
      [newComment.rows[0].id]
    );

    res.status(201).json(commentWithAuthor.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/comments/:id - Edit comment (own comment or admin)
router.put('/:id', protect, async (req, res) => {
  try {
    const { body } = req.body;
    if (!body || !body.trim())
      return res.status(400).json({ message: 'Comment cannot be empty' });

    const comment = await pool.query(
      'SELECT * FROM comments WHERE id = $1',
      [req.params.id]
    );
    if (comment.rows.length === 0)
      return res.status(404).json({ message: 'Comment not found' });

    const isOwner = comment.rows[0].author_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: 'Forbidden' });

    await pool.query(
      'UPDATE comments SET body = $1 WHERE id = $2',
      [body.trim(), req.params.id]
    );

    const updated = await pool.query(
      `SELECT c.*, u.name AS author_name, u.profile_pic AS author_pic 
       FROM comments c 
       JOIN users u ON c.author_id = u.id 
       WHERE c.id = $1`,
      [req.params.id]
    );

    res.json(updated.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/comments/:id - Author or Admin Only
router.delete('/:id', protect, async (req, res) => {
  try {
    const comment = await pool.query(
      'SELECT * FROM comments WHERE id = $1',
      [req.params.id]
    );
    if (comment.rows.length === 0)
      return res.status(404).json({ message: 'Not found' });

    if (comment.rows[0].author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.query('DELETE FROM comments WHERE id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;