const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM movies ORDER BY release_year DESC');
        console.log(`Найдено фильмов: ${result.rows.length}`);
        res.json(result.rows);
    } catch(err) {
        console.error('Ошибка загрузки фильмов:', err);
        res.status(500).json({ error: 'Ошибка загрузки фильмов' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM movies WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Фильм не найден' });
        }
        res.json(result.rows[0]);
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка загрузки фильма' });
    }
});

router.get('/:id/schedule', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT s.*, m.title 
             FROM schedules s 
             JOIN movies m ON s.movie_id = m.id 
             WHERE s.movie_id = $1 AND s.show_date >= CURRENT_DATE 
             ORDER BY s.show_date, s.show_time`,
            [req.params.id]
        );
        console.log(`Сеансов для фильма ${req.params.id}: ${result.rows.length}`);
        res.json(result.rows);
    } catch(err) {
        console.error('Ошибка загрузки расписания:', err);
        res.status(500).json({ error: 'Ошибка загрузки расписания' });
    }
});

module.exports = router;