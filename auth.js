// auth.js
document.addEventListener('DOMContentLoaded', () => {
    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) {
        if (localStorage.getItem('loggedIn') === 'true') {
            logoutLink.style.display = 'block';
        }
    }

    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            if (localStorage.getItem(username)) {
                alert('Username already exists!');
            } else {
                localStorage.setItem(username, password);
                alert('Registration successful! Please login.');
                window.location.href = 'login.html';
            }
        });
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const storedPassword = localStorage.getItem(username);
            if (storedPassword && storedPassword === password) {
                localStorage.setItem('loggedIn', 'true');
                localStorage.setItem('username', username);
                alert('Login successful!');
                window.location.href = 'track.html';
            } else {
                alert('Invalid username or password!');
            }
        });
    }
});

function logout() {
    localStorage.removeItem('loggedIn');
    localStorage.removeItem('username');
    alert('Logged out successfully!');
    window.location.href = 'index.html';
}