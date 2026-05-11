const express = require('express');
const router = express.Router();
const { sql, getRequest } = require('../db');

router.get('/', async (req, res) => {
    try {
        const request = getRequest();
        const result = await request.query(`
            SELECT s.id, s.show_date, s.show_time, s.hall_number, s.price,
                   m.title as movie_title, m.duration
            FROM schedules s
            JOIN movies m ON s.movie_id = m.id
            WHERE s.show_date >= CAST(GETDATE() AS DATE)
            ORDER BY s.show_date, s.show_time
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка получения расписания' });
    }
});

router.get('/movie/:movieId', async (req, res) => {
    try {
        const request = getRequest();
        const result = await request
            .input('movie_id', sql.Int, req.params.movieId)
            .query(`
                SELECT s.id, s.show_date, s.show_time, s.hall_number, s.price
                FROM schedules s
                WHERE s.movie_id = @movie_id AND s.show_date >= CAST(GETDATE() AS DATE)
                ORDER BY s.show_date, s.show_time
            `);
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка получения расписания' });
    }
});

module.exports = router;