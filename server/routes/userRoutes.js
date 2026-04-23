const express = require('express');
const router  = express.Router();

const db      = require('../config/db');
const bcrypt  = require('bcryptjs');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

// ─── Multer: save uploaded images to /uploads folder ─────────────────────────
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `user_${Date.now()}${ext}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif|webp/;
        const ok = allowed.test(path.extname(file.originalname).toLowerCase())
                && allowed.test(file.mimetype);
        ok ? cb(null, true) : cb(new Error('Images only'));
    }
});

// ─── GET all users ────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, fullName, username, email, avatar, cover FROM users'
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ status: 'error', message: 'Database error' });
    }
});

// ─── REGISTER ─────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
    const { fullName, username, email, password } = req.body;

    if (!fullName || !username || !email || !password)
        return res.status(400).json({ status: 'error', message: 'All fields are required' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            'INSERT INTO users(fullName, username, email, password, avatar, cover) VALUES(?,?,?,?,?,?)',
            [fullName, username, email, hashedPassword, null, null]
        );

        const [rows] = await db.execute(
            'SELECT id, fullName, username, email, avatar, cover, created_at FROM users WHERE id=?',
            [result.insertId]
        );

        res.json({ status: 'success', message: 'User registered successfully', user: rows[0] });
    } catch (err) {
        console.error(err);
        const msg = err.code === 'ER_DUP_ENTRY'
            ? 'Username or email already exists'
            : 'Database error';
        res.status(500).json({ status: 'error', message: msg });
    }
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password)
        return res.status(400).json({ status: 'error', message: 'Email and password required' });

    try {
        const [rows] = await db.execute(
            'SELECT id, fullName, username, email, avatar, cover, password, created_at FROM users WHERE email=? LIMIT 1',
            [email]
        );

        if (rows.length === 0)
            return res.status(401).json({ status: 'error', message: 'Invalid credentials' });

        const user  = rows[0];
        const valid = await bcrypt.compare(password, user.password);

        if (!valid)
            return res.status(401).json({ status: 'error', message: 'Invalid credentials' });

        delete user.password;
        res.json({ status: 'success', user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ status: 'error', message: 'Database error' });
    }
});

// ─── UPDATE PROFILE ───────────────────────────────────────────────────────────
// PUT /api/users/:id
// Accepts: fullName, username, email (text fields) + avatar, cover (files)
router.put('/:id', upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'cover',  maxCount: 1 }
]), async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId))
        return res.status(400).json({ status: 'error', message: 'Invalid user ID' });

    try {
        // Get current DB values so we can preserve unchanged images
        const [rows] = await db.execute(
            'SELECT avatar, cover FROM users WHERE id = ?', [userId]
        );
        if (rows.length === 0)
            return res.status(404).json({ status: 'error', message: 'User not found' });

        const current = rows[0];

        const fullName = req.body.fullName || null;
        const username = req.body.username || null;
        const email    = req.body.email    || null;

        let avatarPath = current.avatar; // keep existing by default
        let coverPath  = current.cover;  // keep existing by default

        // If a new avatar was uploaded, save it and delete the old one
        if (req.files?.avatar?.[0]) {
            if (current.avatar && !current.avatar.startsWith('../')) {
                const oldFile = path.join(__dirname, '../', current.avatar);
                if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
            }
            avatarPath = 'uploads/' + req.files.avatar[0].filename;
        }

        // If a new cover was uploaded, save it and delete the old one
        if (req.files?.cover?.[0]) {
            if (current.cover && !current.cover.startsWith('../')) {
                const oldFile = path.join(__dirname, '../', current.cover);
                if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
            }
            coverPath = 'uploads/' + req.files.cover[0].filename;
        }

        // Update the database
        await db.execute(
            `UPDATE users
             SET fullName = COALESCE(?, fullName),
                 username = COALESCE(?, username),
                 email    = COALESCE(?, email),
                 avatar   = ?,
                 cover    = ?
             WHERE id = ?`,
            [fullName, username, email, avatarPath, coverPath, userId]
        );

        // Return the fresh updated user record
        const [updated] = await db.execute(
            'SELECT id, fullName, username, email, avatar, cover, created_at FROM users WHERE id = ?',
            [userId]
        );

        res.json({ status: 'success', message: 'Profile updated', user: updated[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ status: 'error', message: 'Database error' });
    }
});

module.exports = router;