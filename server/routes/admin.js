const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/database');

// POST admin login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        const [admins] = await pool.query(
            'SELECT * FROM admins WHERE username = ?',
            [username]
        );
        
        if (admins.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
        }
        
        const admin = admins[0];
        
        // Compare password (assuming plain text for default admin, hashed for others)
        let isMatch = false;
        if (admin.password.startsWith('$2')) {
            isMatch = await bcrypt.compare(password, admin.password);
        } else {
            isMatch = (password === admin.password);
        }
        
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
        }
        
        res.json({
            success: true,
            message: 'Admin login successful',
            admin: {
                id: admin.id,
                username: admin.username,
                email: admin.email
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;