const mysql = require('mysql2/promise');

async function checkStories() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'storyshelf_db',
    });

    try {
        const [stories] = await connection.execute('SELECT id, title, genre FROM stories');
        console.log('Stories in database:', stories.length);
        stories.forEach(story => {
            console.log(`- ID: ${story.id}, Title: ${story.title}, Genre: ${story.genre}`);
        });
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await connection.end();
    }
}

checkStories();