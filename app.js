function switchPage(pageId) {
    document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
    document.getElementById(`page-${pageId}`).classList.remove('hidden');

    const persistPages = new Set(['dashboard', 'nhanvien', 'tuyendung', 'caiidat']);
    if (persistPages.has(pageId)) {
        localStorage.setItem('lastPage', pageId);
    }

    if (pageId === 'dashboard' || pageId === 'nhanvien' || pageId === 'tuyendung' || pageId === 'caiidat') {
        document.querySelectorAll('#menu-list li').forEach(l => l.classList.remove('active'));
        const menuElement = document.getElementById(`menu-${pageId}`);
        if (menuElement) menuElement.classList.add('active');
    }

    if (pageId === 'dashboard') loadDashboard();
    if (pageId === 'nhanvien') loadDanhSach();
    if (pageId === 'tuyendung') loadRecruitmentDashboard();
    if (pageId === 'caiidat') loadSettingsPage();
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    toast.className = isError ? "error show" : "show";
    setTimeout(() => { toast.className = toast.className.replace("show", ""); }, 3000);
}
