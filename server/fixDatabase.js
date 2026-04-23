const mysql = require('mysql2');

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'storyshelf_db',
});

connection.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err.message);
        process.exit(1);
    }
    console.log('Connected to MySQL');
});

const query = 'ALTER TABLE stories MODIFY COLUMN image LONGTEXT;';

connection.query(query, (error, results) => {
    if (error) {
        console.error('Error modifying table:', error);
    } else {
        console.log('✓ Image column successfully expanded to LONGTEXT');
    }
    connection.end();
});
