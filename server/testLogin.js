const fetch = require('node-fetch');

async function test() {
  try {
    const res = await fetch('http://localhost:5000/api/users/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email:'testuser@example.com', password:'pass123'})
    });
    const data = await res.json();
    console.log('login response', data);
  } catch (e) {
    console.error('error', e);
  }
}

test();
