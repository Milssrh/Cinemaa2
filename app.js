const API_URL = '/api';

async function checkAuth() {
    const response = await fetch('/api/check-auth');
    const data = await response.json();
    return data;
}

async function updateNav() {
    const navLinks = document.getElementById('navLinks');
    if (!navLinks) return;
    
    const auth = await checkAuth();
    
    if (auth.auth) {
        navLinks.innerHTML = `
            <span>Здравствуйте, ${auth.user.full_name}</span>
            <a href="/movies">Фильмы</a>
            <a href="/my-bookings">Мои билеты</a>
            <a href="/tasks">Задачи</a>
            <a href="/bubble">Инфопузырь</a>
            <button class="btn-logout" onclick="logout()">Выход</button>
        `;
    } else {
        navLinks.innerHTML = `
            <a href="/login">Вход</a>
            <a href="/register">Регистрация</a>
            <a href="/movies">Фильмы</a>
            <a href="/tasks">Задачи</a>
            <a href="/bubble">Инфопузырь</a>
        `;
    }
}

async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
}

async function loadMovies() {
    const container = document.getElementById('moviesGrid');
    if (!container) {
        console.log('Контейнер moviesGrid не найден');
        return;
    }
    
    try {
        console.log('Загружаю фильмы...');
        const response = await fetch(`${API_URL}/movies`);
        const movies = await response.json();
        console.log('Получено фильмов:', movies.length);
        
        if (movies.length === 0) {
            container.innerHTML = '<p>Нет фильмов в базе данных</p>';
            return;
        }
        
        container.innerHTML = '';
        
        movies.forEach(movie => {
            const card = document.createElement('div');
            card.className = 'movie-card';
            card.onclick = () => {
                localStorage.setItem('selectedMovie', movie.id);
                window.location.href = '/schedule';
            };
            card.innerHTML = `
                <h3>${movie.title}</h3>
                <div class="genre">${movie.genre} | ${movie.release_year}</div>
                <div>Продолжительность: ${movie.duration} минут</div>
                <div>Рейтинг: ${movie.rating}</div>
                <p>${movie.description ? movie.description.substring(0, 100) : 'Описание отсутствует'}...</p>
                <button class="btn">Выбрать сеанс</button>
            `;
            container.appendChild(card);
        });
    } catch(error) {
        console.error('Ошибка загрузки фильмов:', error);
        container.innerHTML = '<p>Ошибка загрузки фильмов. Проверьте сервер.</p>';
    }
}

async function loadSchedule() {
    const movieId = localStorage.getItem('selectedMovie');
    if (!movieId) {
        alert('Фильм не выбран');
        window.location.href = '/movies';
        return;
    }
    
    try {
        console.log('Загружаю фильм ID:', movieId);
        const movieResponse = await fetch(`${API_URL}/movies/${movieId}`);
        const movie = await movieResponse.json();
        document.getElementById('movieTitle').innerHTML = movie.title;
        
        console.log('Загружаю расписание...');
        const scheduleResponse = await fetch(`${API_URL}/movies/${movieId}/schedule`);
        const schedules = await scheduleResponse.json();
        console.log('Получено сеансов:', schedules.length);
        
        const container = document.getElementById('scheduleList');
        container.innerHTML = '';
        
        if (schedules.length === 0) {
            container.innerHTML = '<p>Нет доступных сеансов</p>';
            return;
        }
        
        schedules.forEach(schedule => {
            const div = document.createElement('div');
            div.className = 'schedule-card';
            div.innerHTML = `
                <div>${new Date(schedule.show_date).toLocaleDateString('ru-RU')}</div>
                <div>${schedule.show_time.substring(0, 5)}</div>
                <div>Зал ${schedule.hall_number}</div>
                <div>${schedule.price} рублей</div>
                <button class="btn" onclick="bookTicket(${schedule.id}, ${schedule.price})">Забронировать</button>
            `;
            container.appendChild(div);
        });
    } catch(error) {
        console.error('Ошибка загрузки расписания:', error);
        document.getElementById('scheduleList').innerHTML = '<p>Ошибка загрузки расписания</p>';
    }
}

async function bookTicket(scheduleId, price) {
    const auth = await checkAuth();
    if (!auth.auth) {
        if (confirm('Для бронирования нужно войти. Перейти на страницу входа?')) {
            window.location.href = '/login';
        }
        return;
    }
    
    const seats = prompt('Введите номера мест через запятую (например: 5,6,7):');
    if (!seats) return;
    
    const seatCount = seats.split(',').length;
    const totalPrice = seatCount * price;
    
    if (!confirm(`Забронировать ${seatCount} мест(а) на сумму ${totalPrice} рублей?`)) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/bookings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                schedule_id: scheduleId,
                seat_numbers: seats,
                total_price: totalPrice
            })
        });
        
        if (response.ok) {
            alert('Билеты успешно забронированы!');
            window.location.href = '/my-bookings';
        } else {
            const error = await response.json();
            alert('Ошибка: ' + error.error);
        }
    } catch(error) {
        alert('Ошибка при бронировании');
    }
}

async function loadMyBookings() {
    const container = document.getElementById('bookingsList');
    if (!container) return;
    
    try {
        console.log('Загружаю бронирования...');
        const response = await fetch(`${API_URL}/bookings/my`);
        
        if (response.status === 401) {
            window.location.href = '/login';
            return;
        }
        
        const bookings = await response.json();
        console.log('Получено бронирований:', bookings.length);
        
        if (bookings.length === 0) {
            container.innerHTML = '<p>У вас пока нет бронирований</p>';
            return;
        }
        
        container.innerHTML = '';
        
        bookings.forEach(booking => {
            const div = document.createElement('div');
            div.className = 'booking-card';
            div.innerHTML = `
                <h3>${booking.title}</h3>
                <p>Дата: ${new Date(booking.show_date).toLocaleDateString('ru-RU')}</p>
                <p>Время: ${booking.show_time.substring(0, 5)}</p>
                <p>Зал: ${booking.hall_number}</p>
                <p>Места: ${booking.seat_numbers}</p>
                <p>Сумма: ${booking.total_price} рублей</p>
                <p>Забронировано: ${new Date(booking.booking_date).toLocaleString('ru-RU')}</p>
                <button class="btn btn-cancel" onclick="cancelBooking(${booking.id})">Отменить</button>
            `;
            container.appendChild(div);
        });
    } catch(error) {
        console.error('Ошибка загрузки бронирований:', error);
        container.innerHTML = '<p>Ошибка загрузки бронирований</p>';
    }
}

async function cancelBooking(bookingId) {
    if (!confirm('Вы уверены, что хотите отменить бронирование?')) return;
    
    try {
        const response = await fetch(`${API_URL}/bookings/${bookingId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Бронирование отменено');
            loadMyBookings();
        } else {
            alert('Ошибка при отмене');
        }
    } catch(error) {
        alert('Ошибка при отмене');
    }
}

if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const data = {
            full_name: document.getElementById('fullName').value,
            email: document.getElementById('email').value,
            login: document.getElementById('login').value,
            password: document.getElementById('password').value
        };
        
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                alert('Регистрация прошла успешно! Теперь войдите в систему.');
                window.location.href = '/login';
            } else {
                const error = await response.json();
                const errorDiv = document.getElementById('errorMsg');
                errorDiv.style.display = 'block';
                errorDiv.innerHTML = error.error;
            }
        } catch(error) {
            alert('Ошибка регистрации');
        }
    });
}

if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const data = {
            login: document.getElementById('login').value,
            password: document.getElementById('password').value
        };
        
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                window.location.href = '/';
            } else {
                const error = await response.json();
                const errorDiv = document.getElementById('errorMsg');
                errorDiv.style.display = 'block';
                errorDiv.innerHTML = error.error;
            }
        } catch(error) {
            alert('Ошибка входа');
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    await updateNav();
});

let tasks = [];
let draggedTask = null;

const statuses = ['queue', 'in-progress', 'review', 'done'];
const statusNames = {
    'queue': 'Ожидает',
    'in-progress': 'В работе',
    'review': 'На проверке',
    'done': 'Готово'
};

function loadTasksFromStorage() {
    const saved = localStorage.getItem('taskBoardTasks');
    if (saved) {
        tasks = JSON.parse(saved);
    } else {
        tasks = [
            {
                id: Date.now(),
                title: 'Выучить JavaScript',
                description: 'Пройди курс по JavaScript, выполни все домашние задания',
                priority: 'high',
                status: 'queue',
                createdAt: new Date().toISOString()
            },
            {
                id: Date.now() + 1,
                title: 'Сделать дизайн проекта',
                description: 'Нарисовать макеты в Figma',
                priority: 'medium',
                status: 'in-progress',
                createdAt: new Date().toISOString()
            },
            {
                id: Date.now() + 2,
                title: 'Написать документацию',
                description: 'Оформить README и описание API',
                priority: 'low',
                status: 'review',
                createdAt: new Date().toISOString()
            },
            {
                id: Date.now() + 3,
                title: 'Защитить курсовую работу',
                description: 'Подготовить презентацию и защитить проект',
                priority: 'high',
                status: 'done',
                createdAt: new Date().toISOString()
            }
        ];
    }
}

function saveTasksToStorage() {
    localStorage.setItem('taskBoardTasks', JSON.stringify(tasks));
}

function showNotification(message, isError = false) {
    const notificationArea = document.getElementById('notificationArea');
    if (notificationArea) {
        notificationArea.textContent = message;
        notificationArea.style.backgroundColor = isError ? '#8B4513' : '#2C1810';
        notificationArea.style.color = '#D4A056';
        setTimeout(() => {
            if (notificationArea.textContent === message) {
                notificationArea.textContent = 'Готово';
                setTimeout(() => {
                    notificationArea.textContent = '';
                }, 1500);
            }
        }, 3000);
    }
}

function getListByStatus(status) {
    switch(status) {
        case 'queue': return document.getElementById('queueList');
        case 'in-progress': return document.getElementById('inProgressList');
        case 'review': return document.getElementById('reviewList');
        case 'done': return document.getElementById('doneList');
        default: return null;
    }
}

function renderTasks() {
    const filterPriority = document.getElementById('filterPriority')?.value || 'all';
    const sortBy = document.getElementById('sortBy')?.value || 'date';
    
    let filteredTasks = [...tasks];
    
    if (filterPriority !== 'all') {
        filteredTasks = filteredTasks.filter(task => task.priority === filterPriority);
    }
    
    switch(sortBy) {
        case 'priority':
            const priorityOrder = { 'high': 0, 'medium': 1, 'low': 2 };
            filteredTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
            break;
        case 'title':
            filteredTasks.sort((a, b) => a.title.localeCompare(b.title));
            break;
        case 'date':
        default:
            filteredTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
    }
    
    statuses.forEach(status => {
        const list = getListByStatus(status);
        if (list) list.innerHTML = '';
    });
    
    filteredTasks.forEach(task => {
        const list = getListByStatus(task.status);
        if (list) {
            const taskCard = createTaskCard(task);
            list.appendChild(taskCard);
        }
    });
    
    updateCounters();
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = `task-card priority-${task.priority}`;
    card.setAttribute('data-id', task.id);
    card.setAttribute('draggable', 'true');
    
    const priorityText = {
        'low': 'Низкий',
        'medium': 'Средний',
        'high': 'Высокий'
    };
    
    card.innerHTML = `
        <h4>${escapeHtml(task.title)}</h4>
        <p>${escapeHtml(task.description || 'Нет описания')}</p>
        <div class="task-meta">
            <span class="task-priority ${task.priority}">${priorityText[task.priority]}</span>
            <span>${new Date(task.createdAt).toLocaleDateString()}</span>
        </div>
        <div class="task-actions">
            <button class="btn-edit" onclick="editTask(${task.id})" title="Редактировать">Редактировать</button>
            <button class="btn-delete" onclick="deleteTask(${task.id})" title="Удалить">Удалить</button>
        </div>
    `;
    
    card.addEventListener('dragstart', handleDragStart);
    card.addEventListener('dragend', handleDragEnd);
    
    return card;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function handleDragStart(e) {
    draggedTask = this;
    this.classList.add('dragging');
    e.dataTransfer.setData('text/plain', this.getAttribute('data-id'));
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    draggedTask = null;
    document.querySelectorAll('.column').forEach(col => {
        col.classList.remove('drag-over');
    });
}

function setupDropZones() {
    document.querySelectorAll('.column').forEach(column => {
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            column.classList.add('drag-over');
        });
        
        column.addEventListener('dragleave', () => {
            column.classList.remove('drag-over');
        });
        
        column.addEventListener('drop', (e) => {
            e.preventDefault();
            column.classList.remove('drag-over');
            
            if (!draggedTask) return;
            
            const taskId = parseInt(draggedTask.getAttribute('data-id'));
            const newStatus = column.getAttribute('data-status');
            const task = tasks.find(t => t.id === taskId);
            
            if (task && task.status !== newStatus) {
                const oldStatus = task.status;
                task.status = newStatus;
                saveTasksToStorage();
                renderTasks();
                showNotification(`Задача "${task.title}" перемещена в "${statusNames[newStatus]}"`);
            }
        });
    });
}

function updateCounters() {
    statuses.forEach(status => {
        const count = tasks.filter(t => t.status === status).length;
        let counterId = '';
        switch(status) {
            case 'queue': counterId = 'queueCount'; break;
            case 'in-progress': counterId = 'inProgressCount'; break;
            case 'review': counterId = 'reviewCount'; break;
            case 'done': counterId = 'doneCount'; break;
        }
        const counterEl = document.getElementById(counterId);
        if (counterEl) counterEl.textContent = count;
    });
    
    const totalEl = document.getElementById('totalCount');
    if (totalEl) totalEl.textContent = tasks.length;
}

function addTask(title, description, priority) {
    if (!title.trim()) {
        showNotification('Введите название задачи', true);
        return false;
    }
    
    const newTask = {
        id: Date.now(),
        title: title.trim(),
        description: description.trim() || '',
        priority: priority,
        status: 'queue',
        createdAt: new Date().toISOString()
    };
    
    tasks.unshift(newTask);
    saveTasksToStorage();
    renderTasks();
    showNotification(`Задача "${title}" добавлена!`);
    return true;
}

function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const newTitle = prompt('Введите новое название:', task.title);
    if (newTitle === null) return;
    
    const newDesc = prompt('Введите новое описание:', task.description);
    if (newDesc === null) return;
    
    const newPriority = prompt('Введите приоритет (low/medium/high):', task.priority);
    if (newPriority === null) return;
    
    if (newTitle.trim()) task.title = newTitle.trim();
    task.description = newDesc.trim() || '';
    if (['low', 'medium', 'high'].includes(newPriority)) task.priority = newPriority;
    
    saveTasksToStorage();
    renderTasks();
    showNotification(`Задача "${task.title}" обновлена!`);
}

function deleteTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task && confirm(`Удалить задачу "${task.title}"?`)) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasksToStorage();
        renderTasks();
        showNotification(`Задача "${task.title}" удалена`);
    }
}

function applyFilters() {
    renderTasks();
}

function resetFilters() {
    const filterSelect = document.getElementById('filterPriority');
    const sortSelect = document.getElementById('sortBy');
    if (filterSelect) filterSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'date';
    renderTasks();
    showNotification('Фильтры сброшены');
}

function initTaskBoard() {
    if (!document.getElementById('taskBoard')) return;
    
    loadTasksFromStorage();
    renderTasks();
    setupDropZones();
    
    const taskForm = document.getElementById('taskForm');
    if (taskForm) {
        taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('taskTitle').value;
            const desc = document.getElementById('taskDesc').value;
            const priority = document.getElementById('taskPriority').value;
            if (addTask(title, desc, priority)) {
                taskForm.reset();
            }
        });
    }
    
    const filterPriority = document.getElementById('filterPriority');
    const sortBy = document.getElementById('sortBy');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    
    if (filterPriority) filterPriority.addEventListener('change', applyFilters);
    if (sortBy) sortBy.addEventListener('change', applyFilters);
    if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', resetFilters);
}