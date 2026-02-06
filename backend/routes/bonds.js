const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

// =====================================================
// GET /api/bonds - Get user's bonds
// =====================================================
router.get('/', auth, async (req, res) => {
    try {
        const [bonds] = await db.query(
            `SELECT b.*, 
              l.full_name as lender_name, l.mobile_number as lender_mobile,
              br.full_name as borrower_name, br.mobile_number as borrower_mobile
       FROM bonds b
       JOIN users l ON b.lender_id = l.id
       JOIN users br ON b.borrower_id = br.id
       WHERE b.lender_id = ? OR b.borrower_id = ?
       ORDER BY b.created_at DESC`,
            [req.userId, req.userId]
        );

        res.json(bonds);

    } catch (error) {
        console.error('Get bonds error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// =====================================================
// POST /api/bonds - Create new bond record
// =====================================================
router.post('/', auth, async (req, res) => {
    try {
        const {
            blockchainBondId,
            borrowerMobile,
            principalAmount,
            interestRate,
            interestType,
            compoundFrequency,
            startDate,
            expiryDate,
            termsDescription
        } = req.body;

        // Find borrower by mobile
        const [borrowers] = await db.query(
            'SELECT id FROM users WHERE mobile_number = ?',
            [borrowerMobile]
        );

        if (borrowers.length === 0) {
            return res.status(400).json({ error: 'Borrower not found with this mobile number' });
        }

        const borrowerId = borrowers[0].id;

        // Insert bond
        const [result] = await db.query(
            `INSERT INTO bonds 
       (blockchain_bond_id, lender_id, borrower_id, principal_amount, interest_rate, 
        interest_type, compound_frequency, start_date, expiry_date, terms_description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
            [
                blockchainBondId,
                req.userId,
                borrowerId,
                principalAmount,
                interestRate,
                interestType,
                compoundFrequency || null,
                startDate,
                expiryDate,
                termsDescription || null
            ]
        );

        // Log transaction
        await db.query(
            `INSERT INTO bond_transactions (bond_id, user_id, action) VALUES (?, ?, 'CREATED')`,
            [result.insertId, req.userId]
        );

        res.status(201).json({
            message: 'Bond created successfully',
            bondId: result.insertId
        });

    } catch (error) {
        console.error('Create bond error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// =====================================================
// PUT /api/bonds/:id/status - Update bond status
// =====================================================
router.put('/:id/status', auth, async (req, res) => {
    try {
        const { status, action } = req.body;
        const bondId = req.params.id;

        const validStatuses = [
            'PENDING', 'ACTIVE', 'REPAY_PENDING', 'EXTEND_PENDING',
            'EXTENDED', 'CLOSED', 'CANCELLED', 'EXPIRED'
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        // Update status
        await db.query(
            'UPDATE bonds SET status = ? WHERE id = ?',
            [status, bondId]
        );

        // Log transaction
        if (action) {
            await db.query(
                'INSERT INTO bond_transactions (bond_id, user_id, action) VALUES (?, ?, ?)',
                [bondId, req.userId, action]
            );
        }

        res.json({ message: 'Bond status updated' });

    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// =====================================================
// GET /api/bonds/:id - Get single bond
// =====================================================
router.get('/:id', auth, async (req, res) => {
    try {
        const [bonds] = await db.query(
            `SELECT b.*,
              l.full_name as lender_name, l.mobile_number as lender_mobile,
              br.full_name as borrower_name, br.mobile_number as borrower_mobile
       FROM bonds b
       JOIN users l ON b.lender_id = l.id
       JOIN users br ON b.borrower_id = br.id
       WHERE b.id = ? AND (b.lender_id = ? OR b.borrower_id = ?)`,
            [req.params.id, req.userId, req.userId]
        );

        if (bonds.length === 0) {
            return res.status(404).json({ error: 'Bond not found' });
        }

        res.json(bonds[0]);

    } catch (error) {
        console.error('Get bond error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
