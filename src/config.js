require('dotenv').config();

module.exports = {
    botToken: process.env.BOT_TOKEN,
    adminId: parseInt(process.env.ADMIN_ID),
    dbPath: process.env.DATABASE_URL || 'database.sqlite',
    antiSpamDelay: 2000, // 2 seconds
};
