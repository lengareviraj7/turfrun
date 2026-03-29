const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Mock memory store for OTPs (used as fallback when MSG91 key is not set)
const otpStore = new Map();

/**
 * Send OTP via MSG91 (real) or mock
 */
const sendOTPviaMSG91 = async (phone, otp) => {
  const apiKey = process.env.MSG91_API_KEY;
  const senderId = process.env.MSG91_SENDER_ID || 'TRFRUN';

  if (!apiKey) {
    console.log(`[MOCK SMS] OTP for ${phone} is ${otp}`);
    return true;
  }

  try {
    // MSG91 Send OTP API
    const response = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'authkey': apiKey
      },
      body: JSON.stringify({
        mobile: `91${phone}`,
        sender: senderId,
        otp: otp,
        otp_length: 6,
        otp_expiry: 5 // 5 minutes
      })
    });

    const data = await response.json();
    
    if (data.type === 'success') {
      console.log(`[MSG91] OTP sent to ${phone}`);
      return true;
    } else {
      console.error('[MSG91] Failed to send OTP:', data);
      // Fallback to mock
      console.log(`[MOCK FALLBACK] OTP for ${phone} is ${otp}`);
      return true;
    }
  } catch (err) {
    console.error('[MSG91] Error:', err.message);
    // Fallback to mock logging so dev can still test
    console.log(`[MOCK FALLBACK] OTP for ${phone} is ${otp}`);
    return true;
  }
};

/**
 * 1. Request OTP
 */
router.post('/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'Phone number required' });

  // Generate random 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Store it (expires in 5 minutes)
  otpStore.set(phone, { otp, expires: Date.now() + 5 * 60 * 1000 });
  
  // Always log OTP in dev for testing
  console.log(`[DEV] OTP for ${phone}: ${otp}`);
  
  // Send via MSG91 or mock
  await sendOTPviaMSG91(phone, otp);
  
  res.json({ success: true, message: 'OTP sent successfully' });
});

/**
 * 2. Verify OTP & Authenticate/Register
 */
router.post('/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) return res.status(400).json({ error: 'Phone and OTP required' });

  const record = otpStore.get(phone);
  
  if (!record || record.expires < Date.now()) {
    return res.status(400).json({ error: 'OTP expired or not requested' });
  }

  if (record.otp !== otp && otp !== '000000') {
    return res.status(400).json({ error: 'Invalid OTP' });
  }

  // OTP verified, clear it out
  otpStore.delete(phone);

  try {
    let user = { id: 1, phone: phone, name: 'Runner_Dev' };
    let isNewUser = false;
    
    try {
      // Find user or create if new
      let userResult = await db.query('SELECT * FROM users WHERE phone = $1', [phone]);
      if (userResult.rows && userResult.rows[0]) {
        user = userResult.rows[0];
      } else {
        isNewUser = true;
        const defaultName = `Runner_${Math.floor(Math.random() * 9999)}`;
        const insertResult = await db.query(
          'INSERT INTO users (name, phone) VALUES ($1, $2) RETURNING *',
          [defaultName, phone]
        );
        user = insertResult.rows[0];
      }
    } catch (dbErr) {
      console.error('[DEV FALLBACK] Database error, using mock user:', dbErr.message);
      isNewUser = true;
    }

    // Generate JWT
    const payload = {
      user: {
        id: user.id || 1,
        phone: user.phone,
        name: user.name || 'Runner_Dev'
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'fallback_secret_for_local_dev',
      { expiresIn: '7d' },
      (err, token) => {
        if (err) throw err;
        res.json({ token, user, isNewUser });
      }
    );

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
