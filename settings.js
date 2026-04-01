// =====================================
// SETTINGS MODULE - settings.js
// =====================================
// Quản lý cài đặt hệ thống, upload ảnh, đổi mật khẩu

let selectedAvatarFile = null;

// =====================================
// 1. AVATAR UPLOAD
// =====================================
document.addEventListener('DOMContentLoaded', function () {
    const avatarInput = document.getElementById('avatar-input');
    if (avatarInput) {
        avatarInput.addEventListener('change', handleAvatarSelect);
    }
});

function handleAvatarSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Kiểm tra loại file
    if (!file.type.startsWith('image/')) {
        showToast('Vui lòng chọn file hình ảnh (JPG, PNG, GIF)', true);
        return;
    }

    // Kiểm tra dung lượng (5MB)
    if (file.size > 5 * 1024 * 1024) {
        showToast('Ảnh tải lên không được vượt quá 5MB', true);
        return;
    }

    selectedAvatarFile = file;

    // Hiển thị preview
    const reader = new FileReader();
    reader.onload = function (e) {
        const preview = document.getElementById('avatar-preview');
        if (preview) {
            preview.style.backgroundImage = `url('${e.target.result}')`;
            preview.style.backgroundSize = 'cover';
            preview.style.backgroundPosition = 'center';
            preview.innerHTML = '';
        }

        const mini = document.getElementById('settings-avatar-mini');
        if (mini) {
            mini.style.backgroundImage = `url('${e.target.result}')`;
            mini.style.backgroundSize = 'cover';
            mini.style.backgroundPosition = 'center';
            mini.textContent = '';
        }
    };
    reader.readAsDataURL(file);

    // Hiện nút upload
    const btnUpload = document.getElementById('btn-upload-avatar');
    if (btnUpload) btnUpload.style.display = 'block';
    const btnUploadMini = document.getElementById('btn-upload-avatar-mini');
    if (btnUploadMini) btnUploadMini.classList.remove('hidden');
}

async function uploadAvatar() {
    if (!selectedAvatarFile) {
        showToast('Vui lòng chọn ảnh trước', true);
        return;
    }

    const btnUpload = document.getElementById('btn-upload-avatar');
    const btnUploadMini = document.getElementById('btn-upload-avatar-mini');
    const progressDiv = document.getElementById('upload-progress');
    const progressBar = document.getElementById('progress-bar');

    const btns = [btnUpload, btnUploadMini].filter(Boolean);
    btns.forEach(b => {
        b.disabled = true;
        b.textContent = '⬆️ Đang tải lên...';
    });
    if (progressDiv) progressDiv.style.display = 'block';

    try {
        // Tạo tên file duy nhất
        const userEmail = localStorage.getItem('userEmail') || 'user@company.com';
        const timestamp = new Date().getTime();
        const fileName = `avatars/${userEmail}-${timestamp}.jpg`;

        // Simulate upload progress
        for (let i = 0; i <= 100; i += 10) {
            if (progressBar) progressBar.style.width = i + '%';
            await new Promise(resolve => setTimeout(resolve, 50));
        }

        // Upload to Supabase storage (nếu có configured)
        // Ở đây tôi lưu vào localStorage thay vì upload lên server
        const reader = new FileReader();
        reader.onload = function (e) {
            const base64Data = e.target.result;
            localStorage.setItem('userAvatar', base64Data);
            localStorage.setItem('avatarFileName', selectedAvatarFile.name);
            localStorage.setItem('avatarUploadDate', new Date().toISOString());

            // Reset
            setTimeout(() => {
                if (progressBar) progressBar.style.width = '0%';
                if (progressDiv) progressDiv.style.display = 'none';
                if (btnUpload) {
                    btnUpload.disabled = false;
                    btnUpload.textContent = '⬆️ Tải lên';
                    btnUpload.style.display = 'none';
                }
                if (btnUploadMini) {
                    btnUploadMini.disabled = false;
                    btnUploadMini.textContent = 'Tải lên';
                    btnUploadMini.classList.add('hidden');
                }
                document.getElementById('avatar-input').value = '';
                selectedAvatarFile = null;
                showToast('✅ Tải lên ảnh thành công!');

                // Cập nhật avatar khắp hệ thống
                updateAvatarDisplayEverywhere();
            }, 500);
        };
        reader.readAsDataURL(selectedAvatarFile);

    } catch (error) {
        console.error('Lỗi upload:', error);
        showToast('Lỗi: ' + error.message, true);
        btns.forEach(b => (b.disabled = false));
        if (btnUpload) btnUpload.textContent = '⬆️ Tải lên';
        if (btnUploadMini) btnUploadMini.textContent = 'Tải lên';
    }
}

function updateAvatarDisplayEverywhere() {
    const avatarData = localStorage.getItem('userAvatar');
    const displayName = localStorage.getItem('displayName') || 'Admin';
    const initials = displayName.split(' ').filter(Boolean).map(s => s[0]).join('').substring(0, 2).toUpperCase() || 'A';

    const setAvatar = (el) => {
        if (!el) return;
        if (avatarData) {
            el.style.backgroundImage = `url('${avatarData}')`;
            el.style.backgroundSize = 'cover';
            el.style.backgroundPosition = 'center';
            if (el.classList.contains('avatar-circle')) el.textContent = '';
            if (el.id === 'settings-avatar-mini') el.textContent = '';
            if (el.id === 'avatar-preview') el.innerHTML = '';
        } else {
            el.style.backgroundImage = '';
            if (el.classList.contains('avatar-circle')) el.textContent = initials.slice(0, 1);
            if (el.id === 'settings-avatar-mini') el.textContent = initials;
            if (el.id === 'avatar-preview') el.innerHTML = '📷';
        }
    };

    setAvatar(document.querySelector('.avatar-circle'));
    setAvatar(document.getElementById('settings-avatar-mini'));
    setAvatar(document.getElementById('avatar-preview'));
}

// Tải avatar khi page load
function loadUserAvatar() {
    const avatarData = localStorage.getItem('userAvatar');
    if (avatarData) {
        updateAvatarDisplayEverywhere();
    }
}

// =====================================
// 2. SETTINGS TAB SWITCHING
// =====================================
function switchSettingsTab(tabName, btnEl) {
    // Hide all tabs
    document.querySelectorAll('[id^="settings-"][id$="-tab"]').forEach(tab => {
        tab.classList.add('hidden');
    });

    // Show selected tab
    const selectedTab = document.getElementById(`settings-${tabName}-tab`);
    if (selectedTab) {
        selectedTab.classList.remove('hidden');
    }

    const navItems = document.querySelectorAll('.settings-nav-item[data-tab]');
    navItems.forEach(btn => btn.classList.toggle('active', (btn.getAttribute('data-tab') || '') === tabName));
    if (btnEl && btnEl.classList) btnEl.classList.add('active');
}

// =====================================
// 3. USER PROFILE
// =====================================
function loadSettingsPage() {
    // Tải avatar
    loadUserAvatar();

    // Tải thông tin người dùng
    const userEmail = localStorage.getItem('userEmail') || 'admin@company.com';
    const displayName = localStorage.getItem('displayName') || 'Admin';
    const userRole = localStorage.getItem('userRole') || '';
    const userDepartment = localStorage.getItem('userDepartment') || '';

    document.getElementById('settings-email').value = userEmail;
    document.getElementById('settings-display-name').value = displayName;
    document.getElementById('settings-role').value = userRole;
    document.getElementById('settings-department').value = userDepartment;

    const nameEl = document.getElementById('settings-summary-name');
    if (nameEl) nameEl.innerText = displayName;
    const emailEl = document.getElementById('settings-summary-email');
    if (emailEl) emailEl.innerText = userEmail;
    const rolePill = document.getElementById('settings-role-pill');
    if (rolePill) rolePill.innerText = userRole || 'Admin';

    const profileNav = document.querySelector('.settings-nav-item[data-tab="profile"]');
    switchSettingsTab('profile', profileNav);
}

function saveUserProfile() {
    const displayName = document.getElementById('settings-display-name').value;
    const role = document.getElementById('settings-role').value;
    const department = document.getElementById('settings-department').value;

    if (!displayName.trim()) {
        showToast('Vui lòng nhập tên hiển thị', true);
        return;
    }

    localStorage.setItem('displayName', displayName);
    localStorage.setItem('userRole', role);
    localStorage.setItem('userDepartment', department);

    // Cập nhật tên hiển thị ở navbar
    const displayNameElement = document.getElementById('display-name');
    if (displayNameElement) {
        displayNameElement.textContent = displayName;
    }

    const greetName = document.getElementById('greet-name');
    if (greetName) greetName.textContent = displayName;

    const nameEl = document.getElementById('settings-summary-name');
    if (nameEl) nameEl.innerText = displayName;
    const rolePill = document.getElementById('settings-role-pill');
    if (rolePill) rolePill.innerText = role || 'Admin';

    showToast('✅ Lưu thông tin thành công!');
}

function clearAvatar() {
    localStorage.removeItem('userAvatar');
    localStorage.removeItem('avatarFileName');
    localStorage.removeItem('avatarUploadDate');
    selectedAvatarFile = null;
    const input = document.getElementById('avatar-input');
    if (input) input.value = '';
    const btnUpload = document.getElementById('btn-upload-avatar');
    if (btnUpload) btnUpload.style.display = 'none';
    const btnUploadMini = document.getElementById('btn-upload-avatar-mini');
    if (btnUploadMini) btnUploadMini.classList.add('hidden');
    updateAvatarDisplayEverywhere();
    showToast('✅ Đã xóa ảnh đại diện!');
}

// =====================================
// 4. PASSWORD CHANGING
// =====================================
function changePassword() {
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('Vui lòng điền đầy đủ thông tin', true);
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('Mật khẩu xác nhận không trùng khớp', true);
        return;
    }

    if (newPassword.length < 6) {
        showToast('Mật khẩu mới phải ít nhất 6 ký tự', true);
        return;
    }

    if (newPassword === currentPassword) {
        showToast('Mật khẩu mới phải khác mật khẩu hiện tại', true);
        return;
    }

    // Ở đây bạn có thể gọi API để đổi mật khẩu trên server
    // Hiện tại chỉ hiển thị thông báo thành công
    localStorage.setItem('lastPasswordChange', new Date().toISOString());

    showToast('✅ Đổi mật khẩu thành công!');
    document.getElementById('current-password').value = '';
    document.getElementById('new-password').value = '';
    document.getElementById('confirm-password').value = '';
}

// =====================================
// 5. EXPORT FUNCTIONS
// =====================================
window.switchSettingsTab = switchSettingsTab;
window.loadSettingsPage = loadSettingsPage;
window.saveUserProfile = saveUserProfile;
window.changePassword = changePassword;
window.uploadAvatar = uploadAvatar;
window.handleAvatarSelect = handleAvatarSelect;
window.clearAvatar = clearAvatar;

// Tải avatar khi script load
loadUserAvatar();
