const { getDB } = require('../database/db');

class ChannelService {
    async getActiveChannels() {
        const db = getDB();
        return await db.all('SELECT * FROM channels WHERE is_active = 1');
    }

    async addChannel(tgId, title, inviteLink) {
        const db = getDB();
        await db.run(
            'INSERT INTO channels (tg_id, title, invite_link) VALUES (?, ?, ?)',
            [tgId, title, inviteLink]
        );
    }

    async removeChannel(id) {
        const db = getDB();
        await db.run('DELETE FROM channels WHERE id = ?', id);
    }

    async toggleChannel(id, isActive) {
        const db = getDB();
        await db.run('UPDATE channels SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
    }

    async checkMembership(bot, userId, channels) {
        const results = [];
        for (const channel of channels) {
            try {
                const member = await bot.api.getChatMember(channel.tg_id, userId);
                const isMember = ['creator', 'administrator', 'member'].includes(member.status);
                results.push({ ...channel, isMember });
            } catch (error) {
                console.error(`Error checking membership for ${channel.tg_id}:`, error.message);
                // If bot is not admin in the channel, we might get an error. 
                // In a real scenario, we'd handle this more gracefully.
                results.push({ ...channel, isMember: false });
            }
        }
        return results;
    }
}

module.exports = new ChannelService();
