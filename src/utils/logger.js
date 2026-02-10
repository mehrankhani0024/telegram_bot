const { getDB } = require('../database/db');

async function logAction(userId, action, details = '') {
    const db = getDB();
    try {
        await db.run(
            'INSERT INTO logs (user_id, action, details) VALUES (?, ?, ?)',
            [userId, action, details]
        );
    } catch (err) {
        console.error('Logging failed:', err.message);
    }
}

module.exports = { logAction };
