const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

// =====================================================
// POST /api/auth/register - Register new user
// =====================================================
router.post('/register', async (req, res) => {
    try {
        const { fullName, mobileNumber, email, password, walletAddress } = req.body;

        // Validation
        if (!fullName || !mobileNumber || !password) {
            return res.status(400).json({
                error: 'Full name, mobile number, and password are required'
            });
        }

        if (!/^\d{10}$/.test(mobileNumber)) {
            return res.status(400).json({ error: 'Mobile number must be 10 digits' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if user exists
        const [existing] = await db.query(
            'SELECT id FROM users WHERE mobile_number = ?',
            [mobileNumber]
        );

        if (existing.length > 0) {
            return res.status(400).json({ error: 'Mobile number already registered' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Insert user
        const [result] = await db.query(
            `INSERT INTO users (full_name, mobile_number, email, password_hash, wallet_address) 
       VALUES (?, ?, ?, ?, ?)`,
            [fullName, mobileNumber, email || null, passwordHash, walletAddress || null]
        );

        // Generate token
        const token = jwt.sign(
            { userId: result.insertId },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: result.insertId,
                fullName,
                mobileNumber,
                email,
                walletAddress
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Server error during registration' });
    }
});

// =====================================================
// POST /api/auth/login - Login user
// =====================================================
router.post('/login', async (req, res) => {
    try {
        const { mobileNumber, password } = req.body;

        if (!mobileNumber || !password) {
            return res.status(400).json({ error: 'Mobile number and password are required' });
        }

        // Find user
        const [users] = await db.query(
            'SELECT * FROM users WHERE mobile_number = ? AND is_active = TRUE',
            [mobileNumber]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid mobile number or password' });
        }

        const user = users[0];

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid mobile number or password' });
        }

        // Generate token
        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                fullName: user.full_name,
                mobileNumber: user.mobile_number,
                email: user.email,
                walletAddress: user.wallet_address
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error during login' });
    }
});

// =====================================================
// GET /api/auth/me - Get current user
// =====================================================
router.get('/me', auth, async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, full_name, mobile_number, email, wallet_address, created_at FROM users WHERE id = ?',
            [req.userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = users[0];
        res.json({
            id: user.id,
            fullName: user.full_name,
            mobileNumber: user.mobile_number,
            email: user.email,
            walletAddress: user.wallet_address,
            createdAt: user.created_at
        });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// =====================================================
// PUT /api/auth/wallet - Update wallet address
// =====================================================
router.put('/wallet', auth, async (req, res) => {
    try {
        const { walletAddress } = req.body;

        if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
            return res.status(400).json({ error: 'Invalid wallet address' });
        }

        await db.query(
            'UPDATE users SET wallet_address = ? WHERE id = ?',
            [walletAddress, req.userId]
        );

        res.json({ message: 'Wallet address updated successfully' });

    } catch (error) {
        console.error('Update wallet error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
