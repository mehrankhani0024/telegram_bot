# Telegram Content Delivery Bot

A Telegram bot built with Node.js and grammY for mandatory channel join verification, content delivery with auto-delete timers, and rate limiting.

## Features
- **Mandatory Join**: Users must join specified channels before accessing content.
- **Content Delivery**: Sends videos using `file_id` and deletes them after a configurable time.
- **Rate Limiting**: Daily limit on how many videos a user can receive.
- **Admin Panel**: Manage channels, limits, and content directly from Telegram.
- **Anti-Spam**: Prevents rapid clicks and spamming.

## Tech Stack
- Node.js
- [grammY](https://grammy.dev/) (Telegram Bot API)
- SQLite (using `sqlite3` and `sqlite` wrapper)
- dotenv

## Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file based on the example below:
   ```env
   BOT_TOKEN=your_bot_token
   ADMIN_ID=your_telegram_id
   ```
4. Run the bot:
   ```bash
   npm start
   ```

## Admin Commands
- `/addchannel <tg_id> <title> <invite_link>`: Add a required channel.
- `/removechannel <id>`: Remove a channel by its database ID.
- `/listchannels`: List all active channels.
- `/setlimit <number>`: Set the daily video limit for users.
- `/settimer <seconds>`: Set the video auto-deletion timer.
- `/setsponsor <message>`: Set an optional sponsored message before video delivery.
- `/addcontent <file_id> [description]`: Add a video to the delivery pool.

## Database Schema
The bot uses SQLite with the following tables:
- `users`: Stores user info, daily counts, and admin status.
- `channels`: Stores required channels for membership check.
- `contents`: Stores `file_id`s for videos.
- `logs`: Tracks user actions.
- `settings`: Global configuration (daily limit, delete timer).

## Project Structure
- `src/bot/`: Bot handlers, middlewares, and main bot logic.
- `src/database/`: Database connection and schema.
- `src/services/`: Business logic for users, channels, and content.
- `src/utils/`: Utility functions like logging.
