const mysql = require('mysql2');
const path = require('path');

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function initializeDatabase() {
    const connection = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
    });

    connection.connect((err) => {
        if (err) {
            console.error('Error connecting to MySQL:', err.message);
            process.exit(1);
        }
        console.log('Connected to MySQL');
    });

    // Helper to execute queries
    const executeQuery = (sql, params = []) => {
        return new Promise((resolve, reject) => {
            connection.query(sql, params, (error, results) => {
                if (error) reject(error);
                else resolve(results);
            });
        });
    };

    try {
        // Create database
        console.log('Creating database...');
        await executeQuery('CREATE DATABASE IF NOT EXISTS `storyshelf_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        
        // Select database
        await executeQuery('USE `storyshelf_db`');

        // Create users table
        console.log('Creating users table...');
        await executeQuery(`
            CREATE TABLE IF NOT EXISTS \`users\` (
              \`id\` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              \`fullName\` VARCHAR(100) NOT NULL,
              \`username\` VARCHAR(50) NOT NULL UNIQUE,
              \`email\` VARCHAR(150) NOT NULL UNIQUE,
              \`password\` VARCHAR(255) NOT NULL,
              \`avatar\` VARCHAR(255) DEFAULT '../assets/images/default-avatar.png',
              \`cover\` VARCHAR(255) DEFAULT '../assets/images/default-cover.jpg',
              \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB
        `);

        // Create stories table
        console.log('Creating stories table...');
        await executeQuery(`
            CREATE TABLE IF NOT EXISTS \`stories\` (
              \`id\` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              \`title\` VARCHAR(255) NOT NULL,
              \`genre\` VARCHAR(100) NOT NULL,
              \`description\` TEXT,
              \`image\` VARCHAR(255) DEFAULT NULL,
              \`status\` VARCHAR(50) DEFAULT 'draft',
              \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB
        `);

        // Create chapters table
        console.log('Creating chapters table...');
        await executeQuery(`
            CREATE TABLE IF NOT EXISTS \`chapters\` (
              \`id\` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              \`story_id\` INT UNSIGNED NOT NULL,
              \`chapter_number\` INT UNSIGNED NOT NULL,
              \`content\` LONGTEXT NOT NULL,
              FOREIGN KEY (\`story_id\`) REFERENCES \`stories\`(\`id\`) ON DELETE CASCADE
            ) ENGINE=InnoDB
        `);

        // Create library table
        console.log('Creating library table...');
        await executeQuery(`
            CREATE TABLE IF NOT EXISTS \`library\` (
              \`id\` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              \`user_id\` INT UNSIGNED NOT NULL,
              \`story_id\` INT UNSIGNED NOT NULL,
              FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE,
              FOREIGN KEY (\`story_id\`) REFERENCES \`stories\`(\`id\`) ON DELETE CASCADE,
              UNIQUE KEY \`user_story\` (\`user_id\`,\`story_id\`)
            ) ENGINE=InnoDB
        `);

        // Create admins table
        console.log('Creating admins table...');
        await executeQuery(`
            CREATE TABLE IF NOT EXISTS \`admins\` (
              \`id\` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
              \`username\` VARCHAR(50) NOT NULL UNIQUE,
              \`password\` VARCHAR(255) NOT NULL,
              \`email\` VARCHAR(150) NOT NULL UNIQUE,
              \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB
        `);

        // Insert default admin user
        console.log('Inserting default admin user...');
        try {
            const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            await executeQuery(
                'INSERT INTO `admins` (`username`, `password`, `email`, `created_at`) VALUES (?, ?, ?, ?)',
                ['admin', 'admin123', 'admin@storyshelf.com', now]
            );
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                console.log('  → Admin user already exists');
            } else {
                throw error;
            }
        }

        console.log('\n✓ Database initialized successfully!');
        console.log('\nDefault admin credentials:');
        console.log('  Username: admin');
        console.log('  Password: admin123');
    } catch (error) {
        console.error('Error initializing database:', error.message);
        process.exit(1);
    } finally {
        connection.end();
    }
}

// Run initialization
initializeDatabase();


