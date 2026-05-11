const express = require('express');
const router = express.Router();
const pool = require('../db');

router.post('/register', async (req, res) => {
    const { full_name, email, login, password } = req.body;
    
    try {
        const result = await pool.query(
            'INSERT INTO users (full_name, email, login, password, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, full_name, login, role',
            [full_name, email, login, password, 'user']
        );
        res.json({ success: true, user: result.rows[0] });
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка регистрации' });
    }
});

router.post('/login', async (req, res) => {
    const { login, password } = req.body;
    
    try {
        const result = await pool.query(
            'SELECT * FROM users WHERE login = $1 AND password = $2',
            [login, password]
        );
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }
        
        req.session.user = result.rows[0];
        res.json({ success: true, user: result.rows[0] });
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка входа' });
    }
});

router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

module.exports = router;