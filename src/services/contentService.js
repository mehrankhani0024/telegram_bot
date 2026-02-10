const { getDB } = require('../database/db');

class ContentService {
    async getRandomContent() {
        const db = getDB();
        // Just return one active content for now. 
        // In a real app, you might have specific IDs or categories.
        return await db.get('SELECT * FROM contents WHERE is_active = 1 ORDER BY RANDOM() LIMIT 1');
    }

    async addContent(fileId, description) {
        const db = getDB();
        await db.run(
            'INSERT INTO contents (file_id, description) VALUES (?, ?)',
            [fileId, description]
        );
    }

    async getAllContent() {
        const db = getDB();
        return await db.all('SELECT * FROM contents');
    }
}

module.exports = new ContentService();
