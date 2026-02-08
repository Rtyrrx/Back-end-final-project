function switchTab(tab) {
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');
    const tabs = document.querySelectorAll('.au-tabs__btn');

    tabs.forEach(t => t.classList.remove('au-tabs__btn--active'));

    if (tab === 'login') {
        loginTab.style.display = 'block';
        registerTab.style.display = 'none';
        tabs[0].classList.add('au-tabs__btn--active');
    } else {
        loginTab.style.display = 'none';
        registerTab.style.display = 'block';
        tabs[1].classList.add('au-tabs__btn--active');
    }
}

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');

    try {
        const data = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        setToken(data.data.token);
        setUser(data.data.user);

        showToast('Welcome back!');
        setTimeout(() => {
            const user = data.data.user;
            if (user.role === 'admin') {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'profile.html';
            }
        }, 500);
    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
    }
});

document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const errorDiv = document.getElementById('registerError');
    const successDiv = document.getElementById('registerSuccess');

    try {
        await apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        });

        successDiv.textContent = 'Account created! You can now sign in.';
        successDiv.style.display = 'block';
        errorDiv.style.display = 'none';

        document.getElementById('registerForm').reset();

        setTimeout(() => {
            switchTab('login');
        }, 1500);
    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
        successDiv.style.display = 'none';
    }
});
