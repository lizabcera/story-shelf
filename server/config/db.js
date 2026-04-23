const mysql = require('mysql2/promise');
// adjust credentials as needed
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'storyshelf_db',
    waitForConnections: true,
    connectionLimit: 10,
});

module.exports = pool;
