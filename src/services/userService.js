const { getDB } = require('../database/db');

class UserService {
    async getUser(userId) {
        const db = getDB();
        return await db.get('SELECT * FROM users WHERE id = ?', userId);
    }

    async createUser(userId, isAdmin = false) {
        const db = getDB();
        await db.run(
            'INSERT OR IGNORE INTO users (id, is_admin) VALUES (?, ?)',
            [userId, isAdmin ? 1 : 0]
        );
    }

    async checkLimit(userId) {
        const db = getDB();
        const user = await this.getUser(userId);
        const limitSetting = await db.get('SELECT value FROM settings WHERE key = ?', 'daily_limit');
        const limit = parseInt(limitSetting.value);

        if (!user) {
            await this.createUser(userId);
            return { canRequest: true, remaining: limit };
        }

        // Check if it's a new day (UTC)
        const lastRequest = new Date(user.last_request_at);
        const now = new Date();
        
        if (lastRequest.getUTCDate() !== now.getUTCDate() || 
            lastRequest.getUTCMonth() !== now.getUTCMonth() || 
            lastRequest.getUTCFullYear() !== now.getUTCFullYear()) {
            
            // Reset daily count
            await db.run('UPDATE users SET daily_count = 0, last_request_at = CURRENT_TIMESTAMP WHERE id = ?', userId);
            return { canRequest: true, remaining: limit };
        }

        if (user.daily_count >= limit) {
            return { canRequest: false, remaining: 0 };
        }

        return { canRequest: true, remaining: limit - user.daily_count };
    }

    async incrementUsage(userId) {
        const db = getDB();
        await db.run(
            'UPDATE users SET daily_count = daily_count + 1, last_request_at = CURRENT_TIMESTAMP WHERE id = ?',
            userId
        );
    }

    async isAdmin(userId) {
        const user = await this.getUser(userId);
        return user && user.is_admin === 1;
    }

    async setLimit(newLimit) {
        const db = getDB();
        await db.run('UPDATE settings SET value = ? WHERE key = ?', [newLimit.toString(), 'daily_limit']);
    }
    
    async getSettings() {
        const db = getDB();
        const settings = await db.all('SELECT * FROM settings');
        return settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value;
            return acc;
        }, {});
    }
}

module.exports = new UserService();
