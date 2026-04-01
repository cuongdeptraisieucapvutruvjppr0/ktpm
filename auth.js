supabaseClient.auth.onAuthStateChange((event, session) => {
    const loginScreen = document.getElementById('login-screen');
    const mainApp = document.getElementById('main-app');

    if (session) {
        currentUser = session.user;
        isAdmin = (currentUser.email === ADMIN_EMAIL);

        document.getElementById('display-name').innerText = currentUser.email.split('@')[0];
        document.getElementById('greet-name').innerText = currentUser.email.split('@')[0];
        document.getElementById('user-avatar').innerText = currentUser.email[0].toUpperCase();

        loginScreen.classList.add('hidden');
        mainApp.classList.remove('hidden');

        const persistPages = new Set(['dashboard', 'nhanvien', 'tuyendung', 'caiidat']);
        const lastPage = localStorage.getItem('lastPage');
        const targetPage = persistPages.has(lastPage) ? lastPage : 'dashboard';
        switchPage(targetPage);
    } else {
        currentUser = null;
        isAdmin = false;
        loginScreen.classList.remove('hidden');
        mainApp.classList.add('hidden');
    }
});

async function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPass').value;
    const btn = document.getElementById('btnLogin');

    if (!email || !password) return showToast("Nhập đủ thông tin!", "error");

    btn.innerText = "Đang tải...";
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    btn.innerText = "Đăng nhập";

    if (error) {
        console.error("Lỗi đăng nhập:", error);
        showToast(error.message || "Sai tài khoản hoặc mật khẩu", "error");
    }
    else showToast("Đăng nhập thành công!");
}

async function handleLogout() { await supabaseClient.auth.signOut(); }
