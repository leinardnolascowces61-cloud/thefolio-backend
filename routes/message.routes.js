const express = require("express");
const pool = require("../config/db"); // Replaced Message model with PostgreSQL pool
const router  = express.Router();

// POST /api/messages — anyone can send (guest or member)
router.post("/", async (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message)
      return res.status(400).json({ message: "All fields are required" });
      
    // Insert into PostgreSQL instead of Mongoose .create()
    const msg = await pool.query(
      'INSERT INTO messages (name, email, message) VALUES ($1, $2, $3) RETURNING *',
      [name, email, message]
    );
    
    res.status(201).json({ message: "Message sent!", data: msg.rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;