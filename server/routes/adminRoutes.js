const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// Admin login - authenticates against database
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            console.log('Missing username or password');
            return res.json({ success: false, message: 'Username and password required' });
        }

        console.log(`Attempting admin login for username: ${username}`);

        // Query database for admin user
        const [rows] = await pool.execute(
            'SELECT id, username, email, password FROM admins WHERE username = ?',
            [username]
        );

        console.log(`Database query returned ${rows.length} rows`);

        if (rows.length === 0) {
            console.log(`No admin found with username: ${username}`);
            return res.json({ success: false, message: 'Invalid username or password' });
        }

        const admin = rows[0];
        console.log(`Admin found: ${admin.username}, password stored as: ${admin.password.substring(0, 20)}...`);
        
        // Check if password is hashed (bcrypt format starts with $2a$, $2b$, $2y$)
        let isPasswordValid = false;
        if (admin.password.startsWith('$2')) {
            // Password is hashed, use bcrypt comparison
            console.log('Comparing hashed password');
            isPasswordValid = await bcrypt.compare(password, admin.password);
        } else {
            // Password is plain text (for backward compatibility with default admin)
            console.log('Comparing plain text password');
            isPasswordValid = password === admin.password;
        }

        console.log(`Password valid: ${isPasswordValid}`);

        if (isPasswordValid) {
            // Login successful
            console.log(`Admin ${admin.username} logged in successfully`);
            res.json({ 
                success: true, 
                user: { 
                    id: admin.id,
                    username: admin.username, 
                    email: admin.email 
                } 
            });
        } else {
            // Login failed
            console.log(`Password mismatch for admin: ${admin.username}`);
            res.json({ success: false, message: 'Invalid username or password' });
        }
    } catch (error) {
        console.error('Admin login error:', error);
        res.json({ success: false, message: 'Server error: ' + error.message });
    }
});

module.exports = router;
