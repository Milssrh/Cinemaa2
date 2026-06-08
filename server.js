const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../frontend')));

app.use(session({
    secret: 'secretkey2026',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 3600000 }
}));

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

const authRoutes = require('./routes/auth');
const moviesRoutes = require('./routes/movies');
const bookingsRoutes = require('./routes/bookings');

app.use('/api/auth', authRoutes);
app.use('/api/movies', moviesRoutes);
app.use('/api/bookings', bookingsRoutes);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/register.html'));
});

app.get('/movies', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/movies.html'));
});

app.get('/schedule', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/schedule.html'));
});

app.get('/my-bookings', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/my-bookings.html'));
});

app.get('/tasks', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/tasks.html'));
});

app.get('/bubble', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/bubble.html'));
});

app.get('/api/check-auth', (req, res) => {
    if (req.session.user) {
        res.json({ auth: true, user: req.session.user });
    } else {
        res.json({ auth: false });
    }
});

app.listen(PORT, () => {
    console.log(`\nСервер запущен на http://localhost:${PORT}`);
    console.log('Тестовые аккаунты:');
    console.log('   admin / admin123');
    console.log('   samma / 123456');
    console.log('\nСтраницы:');
    console.log(`   Главная: http://localhost:${PORT}`);
    console.log(`   Пузырь: http://localhost:${PORT}/bubble`);
});