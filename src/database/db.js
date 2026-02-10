const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const fs = require('fs');

let db;

async function initDB() {
    db = await open({
        filename: path.join(__dirname, '../../database.sqlite'),
        driver: sqlite3.Database
    });

    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute multiple statements
    // sqlite3 doesn't support multiple statements in one call easily, 
    // so we split by semicolon or use a loop.
    // For schema.sql, we can use db.exec
    await db.exec(schema);

    console.log('Database initialized successfully.');
    return db;
}

function getDB() {
    if (!db) {
        throw new Error('Database not initialized. Call initDB first.');
    }
    return db;
}

module.exports = {
    initDB,
    getDB
};
