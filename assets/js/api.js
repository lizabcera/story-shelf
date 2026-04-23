const API_URL = "http://localhost:5000/api";

async function getBooks() {
    const res = await fetch(`${API_URL}/books`);
    return await res.json();
}

async function getProfile(token) {
    const res = await fetch(`${API_URL}/users/profile`, {
        headers: {
            "Authorization": "Bearer " + token
        }
    });
    return await res.json();
}