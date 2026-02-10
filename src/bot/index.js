const { Bot, InlineKeyboard, GrammyError, HttpError } = require('grammy');
const config = require('../config');
const { initDB } = require('../database/db');
const userService = require('../services/userService');
const channelService = require('../services/channelService');
const contentService = require('../services/contentService');
const antiSpam = require('./middlewares/antiSpam');

const bot = new Bot(config.botToken);

// Apply middlewares
bot.use(antiSpam);

// Error handler
bot.catch((err) => {
    const ctx = err.ctx;
    console.error(`Error while handling update ${ctx.update.update_id}:`);
    const e = err.error;
    if (e instanceof GrammyError) {
        console.error("Error in request:", e.description);
    } else if (e instanceof HttpError) {
        console.error("Could not contact Telegram:", e);
    } else {
        console.error("Unknown error:", e);
    }
});

// Start Command
bot.command('start', async (ctx) => {
    const userId = ctx.from.id;
    
    // Ensure user exists and check admin status from env
    if (userId === config.adminId) {
        await userService.createUser(userId, true);
    } else {
        await userService.createUser(userId, false);
    }

    await ctx.reply('سلام! برای دریافت محتوا ابتدا باید در کانال‌های زیر عضو شوید.', {
        reply_markup: await getMembershipKeyboard(userId)
    });
});

// Check Membership Callback
bot.callbackQuery('check_membership', async (ctx) => {
    const userId = ctx.from.id;
    const activeChannels = await channelService.getActiveChannels();
    const membershipStatus = await channelService.checkMembership(bot, userId, activeChannels);
    
    const allJoined = membershipStatus.every(c => c.isMember);

    if (allJoined) {
        await ctx.answerCallbackQuery('تایید شد! در حال ارسال محتوا...');
        await sendContent(ctx);
    } else {
// @ts-ignore
await ctx.answerCallbackQuery('شما هنوز در تمام کانال‌ها عضو نشده‌اید!', undefined, { show_alert: true });
        await ctx.editMessageReplyMarkup({
            reply_markup: await getMembershipKeyboard(userId)
        });
    }
});

async function getMembershipKeyboard(userId) {
    const activeChannels = await channelService.getActiveChannels();
    const keyboard = new InlineKeyboard();

    for (const channel of activeChannels) {
        keyboard.url(channel.title, channel.invite_link).row();
    }

    keyboard.text('عضو شدم ✅', 'check_membership');
    return keyboard;
}

async function sendContent(ctx) {
    const userId = ctx.from.id;
    
    // Check limit
    const { canRequest, remaining } = await userService.checkLimit(userId);
    if (!canRequest) {
        return ctx.reply('❌ متاسفانه حد مجاز روزانه شما به پایان رسیده است. فردا دوباره امتحان کنید.');
    }

    const content = await contentService.getRandomContent();
    if (!content) {
        return ctx.reply('محتوایی یافت نشد. لطفا بعدا تلاش کنید.');
    }

    const settings = await userService.getSettings();
    const deleteTimer = parseInt(settings.delete_timer) || 30;
    const sponsoredMsg = settings.sponsored_msg;

    try {
        if (sponsoredMsg) {
            await ctx.reply(sponsoredMsg);
            await new Promise(resolve => setTimeout(resolve, 1000)); // Short delay after sponsored msg
        }

        const message = await ctx.replyWithVideo(content.file_id, {
            caption: `🎬 ${content.description || ''}\n\n⏱ این ویدیو پس از ${deleteTimer} ثانیه پاک خواهد شد.`
        });

        await userService.incrementUsage(userId);

        // Set timer to delete
        setTimeout(async () => {
            try {
                await ctx.api.deleteMessage(ctx.chat.id, message.message_id);
                await ctx.reply('⏱ زمان مشاهده به پایان رسید');
            } catch (err) {
                console.error('Failed to delete message:', err.message);
            }
        }, deleteTimer * 1000);

    } catch (err) {
        console.error('Error sending video:', err.message);
        ctx.reply('خطا در ارسال ویدیو. لطفا با مدیر تماس بگیرید.');
    }
}

// Admin Commands
bot.command('addchannel', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const parts = ctx.message.text.split(' ');
    if (parts.length < 4) {
        return ctx.reply('Usage: /addchannel <tg_id> <title> <invite_link>');
    }

    const [, tgId, title, inviteLink] = parts;
    try {
        await channelService.addChannel(tgId, title, inviteLink);
        ctx.reply('✅ کانال با موفقیت اضافه شد.');
    } catch (err) {
        ctx.reply('خطا در افزودن کانال: ' + err.message);
    }
});

bot.command('removechannel', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const parts = ctx.message.text.split(' ');
    if (parts.length < 2) {
        return ctx.reply('Usage: /removechannel <id>');
    }

    const id = parseInt(parts[1]);
    await channelService.removeChannel(id);
    ctx.reply('✅ کانال حذف شد.');
});

bot.command('listchannels', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const channels = await channelService.getActiveChannels();
    if (channels.length === 0) return ctx.reply('هیچ کانالی ثبت نشده است.');

    let text = '📋 لیست کانال‌های فعال:\n\n';
    channels.forEach(c => {
        text += `ID: ${c.id} | ${c.title} (${c.tg_id})\n`;
    });
    ctx.reply(text);
});

bot.command('setlimit', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const parts = ctx.message.text.split(' ');
    if (parts.length < 2) {
        return ctx.reply('Usage: /setlimit <number>');
    }

    const limit = parseInt(parts[1]);
    await userService.setLimit(limit);
    ctx.reply(`✅ حد مجاز روزانه به ${limit} تغییر یافت.`);
});

bot.command('settimer', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const parts = ctx.message.text.split(' ');
    if (parts.length < 2) {
        return ctx.reply('Usage: /settimer <seconds>');
    }

    const timer = parseInt(parts[1]);
    const db = require('../database/db').getDB();
    await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', ['delete_timer', timer.toString()]);
    ctx.reply(`✅ تایمر حذف ویدیو به ${timer} ثانیه تغییر یافت.`);
});

bot.command('setsponsor', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const message = ctx.message.text.replace('/setsponsor', '').trim();
    const db = require('../database/db').getDB();
    
    if (!message) {
        await db.run('DELETE FROM settings WHERE key = ?', 'sponsored_msg');
        return ctx.reply('✅ پیام تبلیغاتی حذف شد.');
    }

    await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', ['sponsored_msg', message]);
    ctx.reply(`✅ پیام تبلیغاتی تنظیم شد:\n\n${message}`);
});

// Admin command to add content (for testing)
bot.command('addcontent', async (ctx) => {
    if (!(await userService.isAdmin(ctx.from.id))) return;
    
    const parts = ctx.message.text.split(' ');
    if (parts.length < 2) {
        return ctx.reply('Usage: /addcontent <file_id> [description]');
    }

    const fileId = parts[1];
    const description = parts.slice(2).join(' ');
    await contentService.addContent(fileId, description);
    ctx.reply('✅ محتوا اضافه شد.');
});

// Export start function
async function start() {
    await initDB();
    bot.start();
    console.log('Bot is running...');
}

module.exports = { start };
