const express = require('express');
const router = express.Router();
const pool = require('../db');

function checkAuth(req, res, next) {
    if (req.session && req.session.user) {
        next();
    } else {
        res.status(401).json({ error: 'Пожалуйста, войдите в систему' });
    }
}

router.post('/', checkAuth, async (req, res) => {
    const { schedule_id, seat_numbers, total_price } = req.body;
    const user_id = req.session.user.id;
    
    try {
        const result = await pool.query(
            `INSERT INTO bookings (user_id, schedule_id, seat_numbers, total_price, status) 
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [user_id, schedule_id, seat_numbers, total_price, 'active']
        );
        res.json({ success: true, booking: result.rows[0] });
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка бронирования' });
    }
});

router.get('/my', checkAuth, async (req, res) => {
    const user_id = req.session.user.id;
    
    try {
        const result = await pool.query(
            `SELECT b.*, m.title, s.show_date, s.show_time, s.price, s.hall_number 
             FROM bookings b
             JOIN schedules s ON b.schedule_id = s.id
             JOIN movies m ON s.movie_id = m.id
             WHERE b.user_id = $1 AND b.status = 'active'
             ORDER BY b.booking_date DESC`,
            [user_id]
        );
        console.log(`Бронирований для user ${user_id}: ${result.rows.length}`);
        res.json(result.rows);
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка загрузки бронирований' });
    }
});

router.delete('/:id', checkAuth, async (req, res) => {
    try {
        await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', ['cancelled', req.params.id]);
        res.json({ success: true });
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка отмены' });
    }
});

module.exports = router;