// js/employee.js
let editingId = null;

function safeUrlForCss(url) {
    if (!url) return '';
    return String(url).replace(/'/g, '%27').replace(/"/g, '%22');
}

function resetPhotoPreview() {
    const preview = document.getElementById('photoPreview');
    if (!preview) return;
    preview.style.width = '120px';
    preview.style.height = '120px';
    preview.style.margin = '0 auto 10px auto';
    preview.style.borderRadius = '12px';
    preview.style.display = 'flex';
    preview.style.alignItems = 'center';
    preview.style.justifyContent = 'center';
    preview.style.backgroundImage = '';
    preview.style.backgroundSize = '';
    preview.style.backgroundPosition = '';
    preview.style.backgroundRepeat = '';
    preview.textContent = '📷';
}

function setPhotoPreview(url) {
    const preview = document.getElementById('photoPreview');
    if (!preview) return;
    if (!url) {
        resetPhotoPreview();
        return;
    }
    preview.style.width = '120px';
    preview.style.height = '120px';
    preview.style.margin = '0 auto 10px auto';
    preview.style.borderRadius = '12px';
    preview.style.display = 'flex';
    preview.style.alignItems = 'center';
    preview.style.justifyContent = 'center';
    const u = safeUrlForCss(url);
    preview.style.backgroundImage = `url('${u}')`;
    preview.style.backgroundSize = 'cover';
    preview.style.backgroundPosition = 'center';
    preview.style.backgroundRepeat = 'no-repeat';
    preview.textContent = '';
}

function setGender(value) {
    const inp = document.getElementById('inpGioiTinh');
    if (inp) inp.value = value || '';
    syncGenderButtons(value || '');
}

function syncGenderButtons(value) {
    const btns = document.querySelectorAll('.seg-btn[data-value]');
    btns.forEach(b => b.classList.toggle('active', (b.getAttribute('data-value') || '') === value));
}

function setEmployeeFormStep(step) {
    const totalSteps = 6;
    const s = Math.max(1, Math.min(totalSteps, Number(step) || 1));
    window.__employeeFormStep = s;

    const titles = {
        1: 'Thông tin cơ bản',
        2: 'Quá trình đào tạo',
        3: 'Kinh nghiệm làm việc',
        4: 'Thông tin công tác',
        5: 'Thông tin tài chính',
        6: 'Tài liệu đính kèm'
    };

    const titleEl = document.getElementById('emp-step-title');
    if (titleEl) titleEl.innerText = titles[s] || 'Thông tin';

    const labelEl = document.getElementById('emp-step-label');
    if (labelEl) labelEl.innerText = `Bước ${s} / ${totalSteps}`;

    for (let i = 1; i <= totalSteps; i++) {
        const panel = document.getElementById(`emp-step-panel-${i}`);
        if (panel) panel.classList.toggle('hidden', i !== s);
        const stepBtn = document.getElementById(`emp-step-${i}`);
        if (stepBtn) stepBtn.classList.toggle('active', i === s);
    }
}

function nextEmployeeFormStep() {
    const s = Number(window.__employeeFormStep || 1);
    setEmployeeFormStep(s + 1);
}

function prevEmployeeFormStep() {
    const s = Number(window.__employeeFormStep || 1);
    setEmployeeFormStep(s - 1);
}

// =====================================
// Helper: upload ảnh nhân viên lên Supabase Storage và lưu public URL vào NhanVien.hinhanh
// =====================================
async function uploadEmployeePhoto(file, nhanVienId) {
    if (!file || !nhanVienId) return null;
    try {
        const ext = (file.name || '').split('.').pop();
        const filename = `profile_${Date.now()}.${ext}`;
        const path = `employees/${nhanVienId}/${filename}`;

        const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('employee-photos')
            .upload(path, file, { upsert: true });

        if (uploadError) {
            console.error('Upload error:', uploadError);
            showToast('Lỗi upload ảnh: ' + uploadError.message, true);
            return null;
        }

        const { data: urlData } = supabaseClient.storage.from('employee-photos').getPublicUrl(path);
        const publicUrl = urlData?.publicUrl || null;

        if (!publicUrl) {
            showToast('Không lấy được URL ảnh.', true);
            return null;
        }

        const { error: updateError } = await supabaseClient
            .from('nhanvien')
            .update({ hinhanh: publicUrl })
            .eq('id', nhanVienId);

        if (updateError) {
            console.error('Error updating hinhanh:', updateError);
            showToast('Không lưu được ảnh vào hồ sơ: ' + updateError.message, true);
            return null;
        }

        return publicUrl;
    } catch (err) {
        console.error('uploadEmployeePhoto exception:', err);
        showToast('Lỗi upload ảnh: ' + (err?.message || 'Unknown'), true);
        return null;
    }
}

// =====================================
// 1. TẢI DỮ LIỆU TỔNG QUAN (DASHBOARD)
// =====================================
async function loadDashboard() {
    const now = new Date();
    const dateEl = document.getElementById('dashboard-date');
    if (dateEl) {
        const formatted = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
        dateEl.innerText = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }

    const [{ data: employees, error: empError }, { data: applicants, error: appError }] = await Promise.all([
        supabaseClient.from('nhanvien').select('*').order('id', { ascending: false }),
        supabaseClient.from('ungvien').select('id,trangthai')
    ]);

    if (empError) return console.error("Lỗi tải Dashboard:", empError);

    const data = employees || [];
    const total = data.length;
    const deptSet = new Set(data.map(v => v.phongban).filter(p => p));
    const depts = deptSet.size;
    const active = data.filter(nv => (nv.trangthai || '') === 'Đang làm việc').length;
    const activePercent = total > 0 ? Math.round((active / total) * 100) : 0;
    const probation = data.filter(nv => (nv.loaihopdong || '') === 'Thử việc').length;

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const createdThisMonth = data.filter(nv => {
        if (!nv.created_at) return false;
        const d = new Date(nv.created_at);
        return d >= monthStart;
    }).length;

    const pendingStatuses = new Set(['Đang xét duyệt', 'Chờ duyệt', 'Cần xử lý']);
    const pendingApplicants = (applicants || []).filter(a => pendingStatuses.has((a.trangthai || '').trim())).length;

    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerText = value;
    };

    setText('stat-total', total);
    setText('stat-depts', depts);
    setText('stat-active', active);
    setText('stat-probation', probation);
    setText('stat-applicants-pending', appError ? '—' : pendingApplicants);
    setText('stat-total-sub', `+${createdThisMonth} tháng này`);
    setText('stat-depts-sub', 'Không đổi');
    setText('stat-active-sub', `${activePercent}% tổng số`);
    setText('stat-probation-sub', `Kết thúc T${now.getMonth() + 1}`);

    const tbody = document.getElementById('table-recent');
    if (tbody) {
        tbody.innerHTML = data.slice(0, 5).map(nv => `
            <tr>
                <td><strong>${nv.hoten}</strong><br><small style="color:#6b7280">Mã NV: ${nv.manv || '---'}</small></td>
                <td>${nv.phongban || '---'}</td>
                <td>${nv.ngayvaolam ? new Date(nv.ngayvaolam).toLocaleDateString('vi-VN') : '---'}</td>
                <td><span class="badge ${nv.trangthai !== 'Đang làm việc' ? 'yellow' : 'green'}">${nv.trangthai || 'Đang làm việc'}</span></td>
            </tr>
        `).join('');
    }

    const deptContainer = document.getElementById('dept-distribution');
    if (deptContainer) {
        const counts = {};
        for (const nv of data) {
            const k = (nv.phongban || 'Khác').trim() || 'Khác';
            counts[k] = (counts[k] || 0) + 1;
        }
        const items = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const max = items.length ? items[0][1] : 0;
        const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#64748b'];

        deptContainer.innerHTML = items.map(([name, count], idx) => {
            const pct = max > 0 ? Math.round((count / max) * 100) : 0;
            const color = colors[idx % colors.length];
            return `
                <div class="dept-item">
                    <div class="dept-item-head">
                        <div>${name}</div>
                        <div class="dept-item-count">${count} người</div>
                    </div>
                    <div class="dept-bar">
                        <div class="dept-bar-fill" style="width:${pct}%; background:${color};"></div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// =====================================
// 2. TẢI DANH SÁCH & BỘ LỌC ĐA NĂNG (MẪU ẢNH 2)
// =====================================
let currentView = 'grid'; // 'grid' hoặc 'list'

async function loadDanhSach() {
    const tuKhoa = document.getElementById('emp-search')?.value || '';
    const phongBan = document.getElementById('filter-dept')?.value || '';
    const trangThai = document.getElementById('filter-status')?.value || '';
    const loaiHD = document.getElementById('filter-contract')?.value || '';

    let query = supabaseClient.from('nhanvien').select('*').order('id', { ascending: false });

    // 1. Tìm kiếm theo từ khóa
    if (tuKhoa) {
        query = query.or(`hoten.ilike.%${tuKhoa}%,email.ilike.%${tuKhoa}%,phongban.ilike.%${tuKhoa}%,manv.ilike.%${tuKhoa}%,sodienthoai.ilike.%${tuKhoa}%`);
    }

    // 2. Lọc theo phòng ban
    if (phongBan) {
        query = query.eq('phongban', phongBan);
    }

    // 3. Lọc theo trạng thái
    if (trangThai) {
        query = query.eq('trangthai', trangThai);
    }

    // 4. Lọc theo loại hợp đồng
    if (loaiHD) {
        query = query.eq('loaihopdong', loaiHD);
    }

    const { data, error } = await query;
    if (error) return console.error(error);

    // Cập nhật thống kê trang nhân sự
    updatePersonnelStats(data || []);

    const container = document.getElementById('employees-display-container');
    if (!container) return;

    if (currentView === 'grid') {
        renderGridView(data || []);
    } else {
        renderListView(data || []);
    }
}

// Cập nhật thẻ thống kê
function updatePersonnelStats(data) {
    const total = data.length;
    const active = data.filter(nv => nv.trangthai === 'Đang làm việc').length;
    const probation = data.filter(nv => nv.loaihopdong === 'Thử việc').length;
    const percent = total > 0 ? Math.round((active / total) * 100) : 0;

    const elTotal = document.getElementById('emp-stat-total');
    const elActive = document.getElementById('emp-stat-active');
    const elActivePercent = document.getElementById('emp-stat-active-percent');
    const elProbation = document.getElementById('emp-stat-probation');

    if (elTotal) elTotal.innerText = total;
    if (elActive) elActive.innerText = active;
    if (elActivePercent) elActivePercent.innerText = `${percent}% tổng số`;
    if (elProbation) elProbation.innerText = probation;
}

// Chuyển đổi chế độ xem
function switchView(view) {
    currentView = view;
    document.getElementById('btn-view-grid').classList.toggle('active', view === 'grid');
    document.getElementById('btn-view-list').classList.toggle('active', view === 'list');

    const container = document.getElementById('employees-display-container');
    container.className = view === 'grid' ? 'grid-view' : 'list-view';

    loadDanhSach();
}

// Hiển thị dạng thẻ (Grid View) - Giống ảnh 2
function renderGridView(data) {
    const container = document.getElementById('employees-display-container');
    container.innerHTML = data.map(nv => {
        const initials = nv.hoten ? nv.hoten.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '??';
        const photoUrl = safeUrlForCss(nv.hinhanh);
        return `
            <div class="employee-card">
                <div class="emp-card-dept-badge">${nv.phongban || 'N/A'}</div>
                <div class="emp-card-header">
                    <div class="emp-card-avatar" style="${nv.hinhanh ? `background-image:url('${photoUrl}');background-size:cover;background-position:center;` : ''}">
                        ${!nv.hinhanh ? initials : ''}
                    </div>
                    <div class="emp-card-info">
                        <h3>${nv.hoten}</h3>
                        <p class="emp-pos">${nv.chucvu || 'Chưa cập nhật'}</p>
                    </div>
                </div>
                <div class="emp-card-body">
                    <div class="emp-detail-item">
                        <span class="icon">📧</span>
                        <span>${nv.email}</span>
                    </div>
                    <div class="emp-detail-item">
                        <span class="icon">📞</span>
                        <span>${nv.sodienthoai || '---'}</span>
                    </div>
                    <div class="emp-detail-item">
                        <span class="icon">🆔</span>
                        <span>${nv.manv || '---'} • ${nv.loaihopdong || '---'}</span>
                    </div>
                </div>
                <div class="emp-card-footer">
                    <div class="emp-status-indicator">
                        <span class="status-dot ${nv.trangthai === 'Đang làm việc' ? 'active' : 'inactive'}"></span>
                        <span style="color: ${nv.trangthai === 'Đang làm việc' ? '#10b981' : '#f59e0b'}">${nv.trangthai || 'Đang làm việc'}</span>
                    </div>
                    <div class="emp-card-actions">
                        <button class="btn-card-action" onclick="viewEmployee(${nv.id})">Xem</button>
                        <button class="btn-card-action" onclick="openEditForm(${nv.id})">Sửa</button>
                        <button class="btn-card-action danger" onclick="deleteNhanVien(${nv.id})" style="color:#dc2626;">Xóa</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Hiển thị dạng danh sách (List View) - Tận dụng bảng cũ
function renderListView(data) {
    const container = document.getElementById('employees-display-container');
    container.innerHTML = `
        <div class="content-panel">
            <table class="modern-table">
                <thead>
                    <tr>
                        <th>HỒ SƠ NHÂN VIÊN</th>
                        <th>PHÒNG BAN</th>
                        <th>LIÊN HỆ</th>
                        <th>TRẠNG THÁI</th>
                        <th class="text-center">HÀNH ĐỘNG</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(nv => `
                        <tr>
                            <td>
                                <div style="display:flex; gap:10px; align-items:center;">
                                    <div style="width:40px;height:40px;border-radius:50%;overflow:hidden;flex-shrink:0;background:#f1f5f9;${nv.hinhanh ? `background-image:url('${safeUrlForCss(nv.hinhanh)}');background-size:cover;background-position:center;` : 'display:flex;align-items:center;justify-content:center;color:#64748b;'}">
                                        ${!nv.hinhanh ? '👤' : ''}
                                    </div>
                                    <div>
                                        <strong>${nv.hoten}</strong><br><small style="color:#64748b">${nv.email}</small>
                                    </div>
                                </div>
                            </td>
                            <td>${nv.phongban || '---'}</td>
                            <td>${nv.sodienthoai || '---'}</td>
                            <td><span class="badge ${nv.trangthai !== 'Đang làm việc' ? 'yellow' : 'green'}">${nv.trangthai || 'Đang làm việc'}</span></td>
                            <td class="text-center">
                                <button class="btn-text" onclick="viewEmployee(${nv.id})">👁️</button>
                                <button class="btn-text" onclick="openEditForm(${nv.id})">✏️</button>
                                <button class="btn-text danger" onclick="deleteNhanVien(${nv.id})">🗑️</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function exportExcel() {
    showToast("Tính năng Xuất Excel đang được phát triển!");
}

// =====================================
// 3. XEM CHI TIẾT NHÂN VIÊN (MẪU ẢNH 2)
// =====================================
function calculateDuration(startDate) {
    if (!startDate) return '---';
    const start = new Date(startDate);
    const now = new Date();
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    if (months < 0) {
        years--;
        months += 12;
    }
    let res = [];
    if (years > 0) res.push(`${years} năm`);
    if (months > 0) res.push(`${months} tháng`);
    return res.length > 0 ? res.join(' ') : 'Mới vào làm';
}

async function viewEmployee(id) {
    const { data, error } = await supabaseClient.from('nhanvien').select('*').eq('id', id).single();
    if (error) return showToast("Không tải được dữ liệu!", true);

    if (data) {
        // Tải dữ liệu đào tạo & kinh nghiệm
        const { data: trainingData } = await supabaseClient.from('daotao').select('*').eq('nhanvienid', id);
        const { data: experienceData } = await supabaseClient.from('kinhnghiemlamviec').select('*').eq('nhanvienid', id).order('ngaybatdau', { ascending: false });

        const initials = data.hoten ? data.hoten.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '??';
        const workingDuration = calculateDuration(data.ngayvaolam);

        const detailPhotoUrl = safeUrlForCss(data.hinhanh);
        const detailHTML = `
            <div class="detail-header-modern">
                <div class="detail-header-left">
                    <div class="detail-avatar-large" style="${data.hinhanh ? `background-image:url('${detailPhotoUrl}');` : ''}">
                        ${!data.hinhanh ? initials : ''}
                    </div>
                    <div class="detail-header-info">
                        <h1>${data.hoten}</h1>
                        <p class="sub-info">${data.chucvu || '---'} • Phòng ${data.phongban || '---'}</p>
                        <div class="detail-badges">
                            <span class="badge-modern badge-green-light">${data.trangthai || 'Đang làm việc'}</span>
                            <span class="badge-modern badge-blue-light">${data.loaihopdong || '---'}</span>
                            <span class="badge-modern badge-gray-light">${workingDuration}</span>
                        </div>
                    </div>
                </div>
                <div class="detail-actions-right">
                    <button class="btn-detail-action" onclick="showToast('Tính năng Đổi mật khẩu đang được phát triển!')">
                        <span>🔑</span> Đổi mật khẩu
                    </button>
                    <button class="btn-detail-action danger" onclick="deleteNhanVien(${data.id})">
                        <span>❌</span> Chấm dứt HĐ
                    </button>
                    <button class="btn-detail-action" onclick="openEditForm(${data.id})">
                        <span>✏️</span> Chỉnh sửa
                    </button>
                </div>
            </div>

            <div class="detail-grid-layout">
                <div class="detail-left-col">
                    <!-- THÔNG TIN CƠ BẢN -->
                    <div class="detail-section-card">
                        <div class="detail-section-title">👤 Thông tin cơ bản</div>
                        <div class="detail-info-list">
                            <div class="info-item">
                                <label>Họ tên</label>
                                <span>${data.hoten}</span>
                            </div>
                            <div class="info-item">
                                <label>Giới tính</label>
                                <span>${data.gioitinh || '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>Ngày sinh</label>
                                <span>${data.ngaysinh ? new Date(data.ngaysinh).toLocaleDateString('vi-VN') : '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>CMND / CCCD</label>
                                <span>${data.cmnd || '---'}</span>
                            </div>
                            <div class="info-item" style="grid-column: span 2;">
                                <label>Email</label>
                                <a href="mailto:${data.email}">${data.email}</a>
                            </div>
                            <div class="info-item">
                                <label>Số điện thoại</label>
                                <span>${data.sodienthoai || '---'}</span>
                            </div>
                            <div class="info-item" style="grid-column: span 2;">
                                <label>Địa chỉ</label>
                                <span>${data.diachi || '---'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- THÔNG TIN CÔNG VIỆC -->
                    <div class="detail-section-card">
                        <div class="detail-section-title">🏢 Thông tin công việc</div>
                        <div class="detail-info-list">
                            <div class="info-item">
                                <label>Phòng ban</label>
                                <span>${data.phongban || '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>Chức vụ</label>
                                <span>${data.chucvu || '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>Loại hợp đồng</label>
                                <span>${data.loaihopdong || '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>Ngày vào làm</label>
                                <span>${data.ngayvaolam ? new Date(data.ngayvaolam).toLocaleDateString('vi-VN') : '---'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- TÀI CHÍNH & THUẾ -->
                    <div class="detail-section-card">
                        <div class="detail-section-title">🏦 Tài chính & Thuế</div>
                        <div class="detail-info-list">
                            <div class="info-item">
                                <label>Ngân hàng</label>
                                <span>${data.tennganhang || '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>Số tài khoản</label>
                                <span>${data.sotaikhoan || '---'}</span>
                            </div>
                            <div class="info-item">
                                <label>Mã số thuế</label>
                                <span>${data.masothue || '---'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="detail-right-col">
                    <!-- LỊCH SỬ CÔNG TÁC -->
                    <div class="detail-section-card">
                        <div class="detail-section-title">📜 Lịch sử công tác</div>
                        <div class="timeline-modern">
                            ${experienceData && experienceData.length > 0 ? experienceData.map((exp, idx) => `
                                <div class="timeline-item">
                                    <div class="timeline-dot ${idx === 0 ? 'active' : ''}"></div>
                                    <div class="timeline-content">
                                        <div class="timeline-date">
                                            ${exp.ngaybatdau ? new Date(exp.ngaybatdau).toLocaleDateString('vi-VN') : '---'} 
                                            - ${exp.ngaykethuc ? new Date(exp.ngaykethuc).toLocaleDateString('vi-VN') : 'Hiện tại'}
                                        </div>
                                        <div class="timeline-title">${exp.chucdanhcu || '---'}</div>
                                        <div class="timeline-sub">Phòng ${data.phongban || '---'} • ${data.loaihopdong || '---'}</div>
                                    </div>
                                </div>
                            `).join('') : '<p style="color:#94a3b8; font-size:13px;">Chưa có dữ liệu lịch sử</p>'}
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('detail-content-modern').innerHTML = detailHTML;
        switchPage('chitiet');
    }
}

// =====================================
// 4. ĐIỀU KHIỂN FORM THÊM / SỬA 
// =====================================
function openAddForm() {
    editingId = null;
    document.getElementById('form-title').innerText = "Thêm nhân viên mới";

    const submitBtn = document.querySelector('#employee-form button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = "💾 Tạo nhân viên";

    document.getElementById('employee-form').reset();
    document.getElementById('inpMaNV').value = "NV" + Math.floor(Math.random() * 10000);
    resetPhotoPreview();
    setGender('');
    setEmployeeFormStep(1);
    const manvChip = document.getElementById('form-manv-chip');
    if (manvChip) manvChip.innerText = document.getElementById('inpMaNV')?.value || '---';

    // THÊM MỚI: Giấu ô Trạng thái đi
    const groupTrangThai = document.getElementById('group-trangthai');
    if (groupTrangThai) groupTrangThai.classList.add('hidden');

    // Xóa các bảng dữ liệu cũ
    document.getElementById('trainingTableBody').innerHTML = '';
    document.getElementById('experienceTableBody').innerHTML = '';

    switchPage('form');
}

async function openEditForm(id) {
    const { data, error } = await supabaseClient.from('nhanvien').select('*').eq('id', id).single();

    if (error) {
        showToast("Lỗi tải dữ liệu: " + error.message, true);
        return;
    }

    if (data) {
        const setValue = (elementId, value) => {
            const el = document.getElementById(elementId);
            if (el) el.value = value || '';
        };

        setValue('inpHoTen', data.hoten);
        setValue('inpMaNV', data.manv);
        setValue('inpEmail', data.email);
        setValue('inpSDT', data.sodienthoai);
        setValue('inpGioiTinh', data.gioitinh);
        setValue('inpNgaySinh', data.ngaysinh);
        setValue('inpCCCD', data.cmnd);
        setValue('inpDiaChi', data.diachi);
        setValue('inpPhong', data.phongban); // Sẽ tự chọn đúng option
        setValue('inpChucVu', data.chucvu);
        setValue('inpLoaiHopDong', data.loaihopdong);
        setValue('inpNgayVaoLam', data.ngayvaolam);
        setValue('inpNganHang', data.tennganhang);
        setValue('inpSTK', data.sotaikhoan);
        setValue('inpMST', data.masothue);
        setPhotoPreview(data.hinhanh);
        syncGenderButtons(data.gioitinh || '');
        setEmployeeFormStep(1);
        const manvChip = document.getElementById('form-manv-chip');
        if (manvChip) manvChip.innerText = data.manv || (document.getElementById('inpMaNV')?.value || '---');

        // SỬA: Bơm dữ liệu Trạng thái và hiện nó ra
        setValue('inpTrangThai', data.trangthai || 'Đang làm việc');
        const groupTrangThai = document.getElementById('group-trangthai');
        if (groupTrangThai) groupTrangThai.classList.remove('hidden');

        editingId = id;

        const formTitle = document.getElementById('form-title');
        if (formTitle) formTitle.innerText = "Cập nhật hồ sơ";

        const submitBtn = document.querySelector('#employee-form button[type="submit"]');
        if (submitBtn) submitBtn.innerHTML = "💾 Lưu thay đổi";

        switchPage('form');
    }
}

// =====================================
// 5. LƯU HỒ SƠ VÀO DATABASE
// =====================================
async function saveEmployee(event) {
    event.preventDefault();

    const getValue = (id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const val = el.value.trim();
        return val === "" ? null : val;
    };

    // Kiểm tra dữ liệu bắt buộc trước
    if (!getValue('inpHoTen') || !getValue('inpEmail')) {
        showToast('Vui lòng nhập Họ tên và Email', true);
        return;
    }

    const payload = {
        hoten: getValue('inpHoTen'),
        manv: getValue('inpMaNV'),
        email: getValue('inpEmail'),
        sodienthoai: getValue('inpSDT'),
        gioitinh: getValue('inpGioiTinh'),
        ngaysinh: getValue('inpNgaySinh'),
        cmnd: getValue('inpCCCD'),
        diachi: getValue('inpDiaChi'),
        phongban: getValue('inpPhong'),
        chucvu: getValue('inpChucVu'),
        loaihopdong: getValue('inpLoaiHopDong'),
        ngayvaolam: getValue('inpNgayVaoLam'),
        tennganhang: getValue('inpNganHang'),
        sotaikhoan: getValue('inpSTK'),
        masothue: getValue('inpMST')
    };

    let res;
    let nhanVienId;

    if (editingId) {
        // LÀ SỬA: Lấy giá trị từ ô chọn Trạng thái
        payload.trangthai = getValue('inpTrangThai') || 'Đang làm việc';
        res = await supabaseClient.from('nhanvien').update(payload).eq('id', editingId);
        nhanVienId = editingId;
    } else {
        // LÀ THÊM MỚI: Ép cứng trạng thái là Đang làm việc, không quan tâm Hợp đồng
        payload.trangthai = 'Đang làm việc';
        res = await supabaseClient.from('nhanvien').insert([payload]).select();
        if (res.data && res.data.length > 0) {
            nhanVienId = res.data[0].id;
        } else if (res.error) {
            showToast('Lỗi tạo nhân viên: ' + res.error.message, true);
            return;
        }
    }

    if (res.error) {
        console.error("Supabase error:", res.error);
        showToast("Lỗi Supabase: " + res.error.message, true);
    } else {
        console.log("Employee saved successfully, ID:", nhanVienId);
        // Nếu có ảnh được chọn trên form, upload lên Storage và cập nhật hinhanh
        try {
            const photoFile = document.getElementById('inpHinhAnh')?.files?.[0];
            if (photoFile && nhanVienId) {
                const uploadedUrl = await uploadEmployeePhoto(photoFile, nhanVienId);
                if (!uploadedUrl) showToast("Không tải được ảnh lên. Kiểm tra bucket/permission Supabase.", true);
            }
        } catch (e) {
            console.error('Lỗi upload ảnh:', e);
            showToast("Không tải được ảnh lên. Kiểm tra bucket/permission Supabase.", true);
        }

        // Lưu dữ liệu đào tạo
        const trainingData = getTrainingData();
        for (const training of trainingData) {
            training.nhanvienid = nhanVienId;
            await supabaseClient.from('daotao').insert([training]);
        }

        // Lưu dữ liệu kinh nghiệm làm việc
        const experienceData = getExperienceData();
        for (const experience of experienceData) {
            experience.nhanvienid = nhanVienId;
            await supabaseClient.from('kinhnghiemlamviec').insert([experience]);
        }

        showToast(editingId ? "Đã cập nhật thay đổi!" : "Đã tạo nhân viên mới!");
        switchPage('nhanvien');
        loadDanhSach();
        loadDashboard();
    }
}

// =====================================
// 6. POPUP XÓA GIỮA MÀN HÌNH BẰNG JS
// =====================================
function deleteNhanVien(id) {
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.backgroundColor = 'rgba(0,0,0,0.6)';
    overlay.style.display = 'flex';
    overlay.style.justifyContent = 'center';
    overlay.style.alignItems = 'center';
    overlay.style.zIndex = '9999';

    overlay.innerHTML = `
        <div style="background: white; padding: 30px 40px; border-radius: 16px; width: 420px; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.2);">
            <div style="font-size: 3.5rem; margin-bottom: 10px;">⚠️</div>
            <h3 style="margin: 0 0 10px 0; color: #111827; font-size: 1.4rem;">Xác nhận xóa hồ sơ</h3>
            <p style="color: #6b7280; font-size: 0.95rem; line-height: 1.5; margin-bottom: 25px;">
                Bạn có chắc chắn muốn xóa vĩnh viễn nhân viên này không? 
                <br><strong style="color: #dc2626;">Hành động này không thể hoàn tác!</strong>
            </p>
            <div style="display: flex; justify-content: center; gap: 15px;">
                <button id="btn-cancel-del" style="background: white; color: #374151; border: 1px solid #d1d5db; padding: 10px 25px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 1rem;">Hủy bỏ</button>
                <button id="btn-confirm-del" style="background: #dc2626; color: white; border: none; padding: 10px 25px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 1rem;">Xóa vĩnh viễn</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById('btn-cancel-del').onclick = () => {
        overlay.remove();
    };

    document.getElementById('btn-confirm-del').onclick = async () => {
        overlay.remove();
        const { error } = await supabaseClient.from('nhanvien').delete().eq('id', id);
        if (error) {
            showToast("Lỗi khi xóa: " + error.message, true);
        } else {
            showToast("Đã xóa nhân viên vĩnh viễn!");
            loadDanhSach();
            loadDashboard();
        }
    };
}

// =====================================
// 7. QUẢN LÝ ẢNH HỒ SƠ (preview)
// =====================================
function previewPhoto(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('photoPreview');
            preview.style.width = '120px';
            preview.style.height = '120px';
            preview.style.margin = '0 auto 10px auto';
            preview.style.borderRadius = '12px';
            preview.style.display = 'flex';
            preview.style.alignItems = 'center';
            preview.style.justifyContent = 'center';
            preview.style.backgroundImage = `url(${e.target.result})`;
            preview.style.backgroundSize = 'cover';
            preview.style.backgroundPosition = 'center';
            preview.style.backgroundRepeat = 'no-repeat';
            preview.textContent = '';
        };
        reader.readAsDataURL(file);
    }
}

// =====================================
// 8. QUẢN LÝ BẢNG ĐÀO TẠO
// =====================================
function addTrainingRow() {
    const tbody = document.getElementById('trainingTableBody');
    const rowId = 'training-' + Date.now();
    const row = document.createElement('tr');
    row.id = rowId;

    row.innerHTML = `
        <td>
            <input type="text" placeholder="VD: Bằng thạc sĩ" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="training-bangcap">
        </td>
        <td>
            <input type="text" placeholder="VD: CNTT" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="training-chude">
        </td>
        <td>
            <input type="date" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="training-startdate">
        </td>
        <td>
            <input type="date" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="training-enddate">
        </td>
        <td>
            <input type="text" placeholder="Tổ chức/Trường" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="training-codangcap">
        </td>
        <td style="text-align: center;">
            <button type="button" onclick="removeTrainingRow('${rowId}')" class="btn-text danger" style="padding: 4px 8px; font-size: 12px;">🗑️ Xóa</button>
        </td>
    `;

    tbody.appendChild(row);
}

function removeTrainingRow(rowId) {
    const row = document.getElementById(rowId);
    if (row) row.remove();
}

function getTrainingData() {
    const tbody = document.getElementById('trainingTableBody');
    const rows = tbody.querySelectorAll('tr');
    const data = [];

    rows.forEach(row => {
        const bangcap = row.querySelector('.training-bangcap')?.value || '';
        const chude = row.querySelector('.training-chude')?.value || '';
        const startdate = row.querySelector('.training-startdate')?.value || '';
        const enddate = row.querySelector('.training-enddate')?.value || '';
        const codangcap = row.querySelector('.training-codangcap')?.value || '';

        if (bangcap || chude || startdate) {
            data.push({
                bangcapchungchi: bangcap,
                chudebangcap: chude,
                ngayhoc: startdate,
                ngaykethuc: enddate,
                codangcap: codangcap
            });
        }
    });

    return data;
}

// =====================================
// 9. QUẢN LÝ BẢNG KINH NGHIỆM LÀM VIỆC
// =====================================
function addExperienceRow() {
    const tbody = document.getElementById('experienceTableBody');
    const rowId = 'experience-' + Date.now();
    const row = document.createElement('tr');
    row.id = rowId;

    row.innerHTML = `
        <td>
            <input type="text" placeholder="Tên công ty" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="exp-company">
        </td>
        <td>
            <input type="text" placeholder="Chức danh" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="exp-position">
        </td>
        <td>
            <input type="date" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="exp-startdate">
        </td>
        <td>
            <input type="date" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="exp-enddate">
        </td>
        <td>
            <input type="text" placeholder="Mô tả công việc" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px;" class="exp-description">
        </td>
        <td style="text-align: center;">
            <button type="button" onclick="removeExperienceRow('${rowId}')" class="btn-text danger" style="padding: 4px 8px; font-size: 12px;">🗑️ Xóa</button>
        </td>
    `;

    tbody.appendChild(row);
}

function removeExperienceRow(rowId) {
    const row = document.getElementById(rowId);
    if (row) row.remove();
}

function getExperienceData() {
    const tbody = document.getElementById('experienceTableBody');
    const rows = tbody.querySelectorAll('tr');
    const data = [];

    rows.forEach(row => {
        const company = row.querySelector('.exp-company')?.value || '';
        const position = row.querySelector('.exp-position')?.value || '';
        const startdate = row.querySelector('.exp-startdate')?.value || '';
        const enddate = row.querySelector('.exp-enddate')?.value || '';
        const description = row.querySelector('.exp-description')?.value || '';

        if (company || position || startdate) {
            data.push({
                congty: company,
                chucdanhcu: position,
                ngaybatdau: startdate,
                ngaykethuc: enddate,
                motacongviec: description
            });
        }
    });

    return data;
}

// =====================================
// EXPORT CHO GLOBAL SCOPE
// =====================================
window.loadDashboard = loadDashboard;
window.loadDanhSach = loadDanhSach;
window.viewEmployee = viewEmployee;
window.openAddForm = openAddForm;
window.openEditForm = openEditForm;
window.saveEmployee = saveEmployee;
window.deleteNhanVien = deleteNhanVien;
window.previewPhoto = previewPhoto;
window.addTrainingRow = addTrainingRow;
window.removeTrainingRow = removeTrainingRow;
window.getTrainingData = getTrainingData;
window.addExperienceRow = addExperienceRow;
window.removeExperienceRow = removeExperienceRow;
window.getExperienceData = getExperienceData;
window.switchView = switchView;
window.exportExcel = exportExcel;
window.setEmployeeFormStep = setEmployeeFormStep;
window.nextEmployeeFormStep = nextEmployeeFormStep;
window.prevEmployeeFormStep = prevEmployeeFormStep;
window.setGender = setGender;
