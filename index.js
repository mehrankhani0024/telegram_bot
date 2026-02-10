const { start } = require('./src/bot/index');

start().catch(err => {
    console.error('Fatal error during startup:', err);
    process.exit(1);
});
