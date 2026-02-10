const config = require('../../config');

const userLastRequest = new Map();

async function antiSpam(ctx, next) {
    if (!ctx.from) return await next();

    const userId = ctx.from.id;
    const now = Date.now();
    const lastRequest = userLastRequest.get(userId) || 0;

    if (now - lastRequest < config.antiSpamDelay) {
        // Silently ignore or send a warning
        // return ctx.reply('Please wait a moment...');
        return;
    }

    userLastRequest.set(userId, now);
    await next();
}

module.exports = antiSpam;
