// =====================================
// MODULE TUYỂN DỤNG - RECRUITMENT.JS
// =====================================
// Quản lý vị trí, ứng viên, phỏng vấn, đánh giá

let recruitmentState = {
    currentTab: 'jobs',
    editingJobId: null,
    editingApplicantId: null,
    editingInterviewId: null,
    editingCampaignId: null
};

// =====================================
// 1. KHỞI TẠO & TẢI DỮ LIỆU DASHBOARD
// =====================================
async function loadRecruitmentDashboard() {
    try {
        const [campaignsData, jobsData, applicantsData, interviewsData] = await Promise.all([
            supabaseClient.from('loaituyendung').select('*'),
            supabaseClient.from('vitrituyendung').select('*'),
            supabaseClient.from('ungvien').select('*'),
            supabaseClient.from('phongvan').select('*')
        ]);

        if (campaignsData.error) throw campaignsData.error;
        if (jobsData.error) throw jobsData.error;
        if (applicantsData.error) throw applicantsData.error;
        if (interviewsData.error) throw interviewsData.error;

        const campaigns = campaignsData.data || [];
        const jobs = jobsData.data || [];
        const applicants = applicantsData.data || [];
        const interviews = interviewsData.data || [];

        // Cập nhật metrics
        if (document.getElementById('stat-jobs-open')) document.getElementById('stat-jobs-open').innerText = jobs.filter(j => j.trangthai === 'Đang tuyển').length;
        if (document.getElementById('stat-applicants-total')) document.getElementById('stat-applicants-total').innerText = applicants.length;
        if (document.getElementById('stat-interviews-scheduled')) document.getElementById('stat-interviews-scheduled').innerText = interviews.filter(i => i.trangthai !== 'Hoàn thành' && i.trangthai !== 'Hủy').length;
        if (document.getElementById('stat-hired')) document.getElementById('stat-hired').innerText = applicants.filter(a => a.trangthai === 'Được nhận').length;

        // Tải danh sách các đợt tuyển dụng
        loadRecruitmentCampaigns();

        // Tải danh sách vị trí
        loadJobListings();

    } catch (error) {
        console.error('Lỗi tải recruitment dashboard:', error);
        showToast('Lỗi tải dữ liệu tuyển dụng', true);
    }
}

// =====================================
// 2. QUẢN LÝ VỊ TRÍ TUYỂN DỤNG
// =====================================
async function loadJobListings() {
    try {
        const { data, error } = await supabaseClient
            .from('vitrituyendung')
            .select('*')
            .order('ngaytao', { ascending: false });

        if (error) throw error;

        const container = document.getElementById('jobs-container');
        if (!container) return;

        container.innerHTML = (data || []).map(job => `
            <div style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: all 0.3s ease;">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
                    <div style="flex: 1;">
                        <h3 style="margin: 0 0 5px 0; font-size: 18px; color: #1e293b; font-weight: 700;">${job.tenvitri}</h3>
                        <p style="margin: 0 0 10px 0; font-size: 12px; color: #64748b;">Mã: ${job.mavitri || 'N/A'} | ${job.phongban}</p>
                    </div>
                                        <span class="badge ${job.trangthai === 'Đang tuyển' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}" 
                                                    style="background: ${job.trangthai === 'Đang tuyển' ? '#dcfce7' : '#f3f4f6'}; color: ${job.trangthai === 'Đang tuyển' ? '#15803d' : '#6b7280'}; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600;">
                                                ${job.trangthai}
                                        </span>
                </div>

                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 12px; padding: 12px 0; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9;">
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">LƯƠNG</p>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 700;">
                            ${job.mucluongtu && job.mucluongden ?
                job.mucluongtu.toLocaleString('vi-VN') + ' - ' + job.mucluongden.toLocaleString('vi-VN') + ' VNĐ' :
                (job.mucluong ? job.mucluong.toLocaleString('vi-VN') + ' VNĐ' : 'Thỏa thuận')
            }
                        </p>
                    </div>
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">CẦN TUYỂN</p>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 700;">${job.soluongcantuyen} vị trí</p>
                    </div>
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">KINH NGHIỆM</p>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 700;">${job.kinhnghiem || 0} năm</p>
                    </div>
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">HẠN TUYỂN</p>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 700;">
                            ${job.hantuyendung ? new Date(job.hantuyendung).toLocaleDateString('vi-VN') : 'Không giới hạn'}
                        </p>
                    </div>
                </div>

                ${job.kynang ? `
                    <div style="margin-bottom: 12px;">
                        <p style="margin: 0 0 6px 0; font-size: 11px; color: #64748b; font-weight: 600;">KỸ NĂNG CẦN</p>
                        <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                            ${job.kynang.split(',').map(skill => `<span style="display: inline-block; background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 4px; font-size: 12px;">${skill.trim()}</span>`).join('')}
                        </div>
                    </div>
                ` : ''}

                <p style="margin: 12px 0; font-size: 13px; color: #475569; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                    ${job.mota || 'Không có mô tả'}
                </p>

                <div style="display: flex; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px solid #f1f5f9;">
                    <button class="btn-text" onclick="viewJobDetail(${job.id})" style="flex: 1; padding: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; font-weight: 500; font-size: 13px;">👁️ Chi tiết</button>
                    <button class="btn-text" onclick="editJob(${job.id})" style="flex: 1; padding: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; font-weight: 500; font-size: 13px;">✏️ Sửa</button>
                    <button class="btn-text danger" onclick="deleteJob(${job.id})" style="flex: 1; padding: 8px; background: #fee2e2; border: 1px solid #fca5a5; border-radius: 6px; cursor: pointer; color: #dc2626; font-weight: 500; font-size: 13px;">🗑️ Xóa</button>
                </div>
            </div>
        `).join('');

        if (container.innerHTML.trim() === '') {
            container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;"><p>Không có vị trí tuyển dụng nào</p></div>';
        }
    } catch (error) {
        console.error('Lỗi tải danh sách vị trí:', error);
        showToast('Lỗi tải danh sách vị trí', true);
    }
}

// Mở form thêm/sửa vị trí
function openJobForm(jobId = null) {
    recruitmentState.editingJobId = jobId;
    const modal = document.getElementById('job-modal');

    if (!modal) {
        showToast('Modal không tìm thấy', true);
        return;
    }

    if (jobId) {
        document.getElementById('job-form-title').innerText = 'Chỉnh sửa vị trí';
        document.getElementById('btn-submit-job').innerText = '💾 Cập nhật';
        loadJobForm(jobId);
    } else {
        document.getElementById('job-form-title').innerText = 'Thêm vị trí tuyển dụng mới';
        document.getElementById('btn-submit-job').innerText = '➕ Tạo vị trí';
        document.getElementById('job-form').reset();
    }

    modal.style.display = 'flex';
}

async function loadJobForm(jobId) {
    const { data, error } = await supabaseClient
        .from('vitrituyendung')
        .select('*')
        .eq('id', jobId)
        .single();

    if (error) {
        showToast('Lỗi tải dữ liệu vị trí', true);
        return;
    }

    if (data) {
        document.getElementById('inp-job-name').value = data.tenvitri || '';
        document.getElementById('inp-job-code').value = data.mavitri || '';
        document.getElementById('inp-job-dept').value = data.phongban || '';
        document.getElementById('inp-job-quantity').value = data.soluongcantuyen || '';
        document.getElementById('inp-job-salary-from').value = data.mucluongtu || '';
        document.getElementById('inp-job-salary-to').value = data.mucluongden || '';
        document.getElementById('inp-job-experience').value = data.kinhnghiem || '';
        document.getElementById('inp-job-deadline').value = data.hantuyendung || '';
        document.getElementById('inp-job-skills').value = data.kynang || '';
        document.getElementById('inp-job-desc').value = data.mota || '';
        document.getElementById('inp-job-requirement').value = data.yeucau || '';
        document.getElementById('inp-job-status').value = data.trangthai || 'Đang tuyển';
    }
}

async function saveJob(event) {
    event.preventDefault();

    const payload = {
        tenvitri: document.getElementById('inp-job-name').value?.trim(),
        mavitri: document.getElementById('inp-job-code').value?.trim() || null,
        phongban: document.getElementById('inp-job-dept').value?.trim(),
        soluongcantuyen: parseInt(document.getElementById('inp-job-quantity').value) || 0,
        mucluongtu: parseInt(document.getElementById('inp-job-salary-from').value) || 0,
        mucluongden: parseInt(document.getElementById('inp-job-salary-to').value) || 0,
        kinhnghiem: parseInt(document.getElementById('inp-job-experience').value) || 0,
        hantuyendung: document.getElementById('inp-job-deadline').value || null,
        kynang: document.getElementById('inp-job-skills').value?.trim() || null,
        mota: document.getElementById('inp-job-desc').value?.trim() || null,
        yeucau: document.getElementById('inp-job-requirement').value?.trim() || null,
        trangthai: document.getElementById('inp-job-status').value,
        ngaycapnhat: new Date().toISOString()
    };

    // Keep MucLuong for backward compatibility if salary range not provided
    if (!payload.mucluongtu && !payload.mucluongden) {
        payload.mucluong = parseInt(document.getElementById('inp-job-salary-from').value) || 0;
    }

    if (!payload.tenvitri) {
        showToast('Vui lòng nhập tên vị trí', true);
        return;
    }

    try {
        let res;
        if (recruitmentState.editingJobId) {
            res = await supabaseClient
                .from('vitrituyendung')
                .update(payload)
                .eq('id', recruitmentState.editingJobId);
        } else {
            payload.ngaytao = new Date().toISOString();
            res = await supabaseClient
                .from('vitrituyendung')
                .insert([payload]);
        }

        if (res.error) throw res.error;

        showToast(recruitmentState.editingJobId ? '✅ Cập nhật vị trí thành công!' : '✅ Tạo vị trí thành công!');
        closeJobModal();
        loadJobListings();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

async function deleteJob(jobId) {
    if (!confirm('Xác nhận xóa vị trí tuyển dụng này?')) return;

    try {
        const { error } = await supabaseClient
            .from('vitrituyendung')
            .delete()
            .eq('id', jobId);

        if (error) throw error;
        showToast('✅ Xóa vị trí thành công!');
        loadJobListings();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

// =====================================
// 3. QUẢN LÝ ỨNG VIÊN
// =====================================
async function loadApplicants(filterStatus = '', searchTerm = '') {
    try {
        const { data, error } = await supabaseClient
            .from('ungvien')
            .select('*')
            .order('ngayungtuyen', { ascending: false });

        if (error) throw error;

        let all = data || [];

        // Cập nhật số liệu thống kê thực tế
        const total = all.length;
        const newlyAdded = all.filter(a => a.trangthai === 'Đang xét duyệt' || a.trangthai === 'Mới').length;
        const considering = all.filter(a => a.trangthai === 'Đang xem xét' || a.trangthai === 'Đang xem xét').length;

        const summaryEl = document.getElementById('applicants-summary');
        if (summaryEl) {
            summaryEl.innerText = `Tổng số: ${total} | Mới: ${newlyAdded} | Đang xem xét: ${considering}`;
        }

        if (filterStatus) all = all.filter(a => (a.trangthai || '') === filterStatus);
        if (searchTerm) {
            const t = searchTerm.toLowerCase();
            all = all.filter(a => ((a.hoten || '') + ' ' + (a.email || '') + ' ' + (a.vitriungtuyen || '')).toLowerCase().includes(t));
        }

        const container = document.getElementById('applicant-list');
        if (!container) return;

        const iconSvg = {
            eye: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/></svg>`,
            star: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M11.48 3.5a.6.6 0 0 1 1.04 0l2.4 4.86 5.36.78a.6.6 0 0 1 .33 1.02l-3.88 3.78.92 5.34a.6.6 0 0 1-.87.64L12 17.4l-4.8 2.52a.6.6 0 0 1-.87-.64l.92-5.34-3.88-3.78a.6.6 0 0 1 .33-1.02l5.36-.78 2.4-4.86Z"/></svg>`,
            calendar: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M8 2v3M16 2v3"/><path d="M3 9h18"/><path d="M5 5h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>`,
            chart: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M4 19V5"/><path d="M8 19v-6"/><path d="M12 19V9"/><path d="M16 19V7"/><path d="M20 19V11"/></svg>`,
            pencil: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>`,
            trash: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 16h10l1-16"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`
        };

        const rows = all.map(applicant => {
            const id = applicant.id;
            const skills = applicant.skills || (applicant.kynang ? (typeof applicant.kynang === 'string' ? applicant.kynang.split(',').map(s => s.trim()) : []) : []);
            const skillsHtml = (skills || []).map(s => {
                const cls = s.toLowerCase().includes('react') ? 'skill-react' : s.toLowerCase().includes('node') ? 'skill-node' : s.toLowerCase().includes('figma') ? 'skill-figma' : 'skill-ts';
                return `<span class="skill-tag ${cls}">${s}</span>`;
            }).join('');

            const cvExists = applicant.cv || applicant.cv_link || applicant.linkcv || applicant.cvurl || applicant.filecv;
            const isFav = !!applicant.dathich;

            return `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#0f5132,#2563eb);color:white;display:flex;align-items:center;justify-content:center;font-weight:700;">${(applicant.hoten || '').split(' ').map(x => x[0]).slice(-2).join('')}</div>
                            <div>
                                <strong>${applicant.hoten || '---'}</strong>
                                <br><small style="color:#6b7280">${applicant.email || ''}</small>
                            </div>
                        </div>
                    </td>
                    <td>${applicant.vitriungtuyen || ''}</td>
                    <td>${applicant.ngayungtuyen ? new Date(applicant.ngayungtuyen).toLocaleDateString('vi-VN') : ''}</td>
                    <td>${cvExists ? `<button class="cv-btn" data-id="${id}" onclick="viewApplicantCV(${id})">📄 View CV</button>` : '---'}</td>
                    <td>${skillsHtml}</td>
                    <td>${applicant.nguon || ''}</td>
                    <td><span class="badge ${getStatusColor(applicant.trangthai)}">${applicant.trangthai || ''}</span></td>
                    <td>
                        <div style="display:flex; gap:6px;">
                            <button class="icon-btn" type="button" onclick="viewApplicantDetail(${id})" title="Xem chi tiết">${iconSvg.eye}</button>
                            <button class="icon-btn fav" type="button" onclick="toggleFavorite(${id}, ${isFav})" title="${isFav ? 'Bỏ yêu thích' : 'Thêm yêu thích'}">${iconSvg.star}</button>
                            <button class="icon-btn purple" type="button" onclick="scheduleInterview(${id})" title="Lên lịch phỏng vấn">${iconSvg.calendar}</button>
                            <button class="icon-btn blue" type="button" onclick="openUpdateStatusModal(${id})" title="Cập nhật trạng thái">${iconSvg.chart}</button>
                            <button class="icon-btn primary" type="button" onclick="editApplicant(${id})" title="Sửa">${iconSvg.pencil}</button>
                            <button class="icon-btn danger" type="button" onclick="deleteApplicant(${id})" title="Xóa">${iconSvg.trash}</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        container.innerHTML = `
            <div style="padding:18px;">
            <table class="modern-table">
                <thead>
                    <tr>
                        <th>ỨNG VIÊN</th>
                        <th>VỊ TRÍ</th>
                        <th>NGÀY NỘP</th>
                        <th>CV</th>
                        <th>KỸ NĂNG</th>
                        <th>NGUỒN</th>
                        <th>TRẠNG THÁI</th>
                        <th>THAO TÁC</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
            </div>
        `;

        attachCVPreviewHandlers();

    } catch (error) {
        console.error('Lỗi tải ứng viên:', error);
        showToast('Lỗi tải danh sách ứng viên', true);
    }
}

function attachCVPreviewHandlers() {
    document.querySelectorAll('.cv-btn').forEach(btn => {
        btn.addEventListener('mouseenter', (e) => {
            const id = btn.dataset.id;
            // create preview element
            let preview = document.getElementById('cv-preview');
            if (!preview) {
                preview = document.createElement('div');
                preview.id = 'cv-preview';
                preview.className = 'cv-preview';
                preview.innerHTML = `<div class="pdf-icon">📄</div><div style="font-weight:700;">CV - ${id}</div><div style="font-size:12px;color:#64748b;margin-top:6px;">Bản xem trước CV (mô phỏng)</div>`;
                document.body.appendChild(preview);
            }
            const rect = btn.getBoundingClientRect();
            preview.style.left = (rect.left + window.scrollX + 10) + 'px';
            preview.style.top = (rect.top + window.scrollY - 10) + 'px';
            preview.style.display = 'block';
        });
        btn.addEventListener('mouseleave', (e) => {
            const preview = document.getElementById('cv-preview');
            if (preview) preview.style.display = 'none';
        });
    });
}

// Hiển thị hoặc mở CV (nếu có). Nếu không có CV, fallback sang xem chi tiết.
async function viewApplicantCV(applicantId) {
    try {
        const { data, error } = await supabaseClient.from('ungvien').select('*').eq('id', applicantId).single();
        if (error) throw error;

        const rec = data || {};
        const cvUrl = rec.cv || rec.cv_link || rec.linkcv || rec.cvurl || rec.filecv || null;
        if (cvUrl) {
            window.open(cvUrl, '_blank');
            return;
        }

        showToast('Chưa có CV cho ứng viên này — mở chi tiết thay thế');
        viewApplicantDetail(applicantId);
    } catch (err) {
        console.error('Lỗi mở CV:', err);
        showToast('Lỗi tải CV ứng viên', true);
    }
}

async function viewApplicantDetail(applicantId) {
    try {
        const { data, error } = await supabaseClient
            .from('ungvien')
            .select('*')
            .eq('id', applicantId)
            .single();

        if (error) throw error;

        const { data: interviewData } = await supabaseClient
            .from('phongvan')
            .select('id,trangthai')
            .eq('ungvienid', applicantId)
            .order('ngayphongvan', { ascending: false })
            .limit(1);

        const hasCompletedInterview = (interviewData || []).some(i => (i.trangthai || '') === 'Hoàn thành');

        const modal = document.getElementById('applicant-detail-modal');
        if (!modal) return;

        const detailContent = document.getElementById('applicant-detail-content');
        const canConvertToEmployee = data.trangthai === 'Được nhận';
        const isFav = !!data.dathich;

        detailContent.innerHTML = `
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
                <div>
                    <h4 style="border-bottom: 1px solid #e5e7eb; padding-bottom: 10px; color: #0284c7;">Thông tin cá nhân</h4>
                    <p><strong>Họ tên:</strong> ${data.hoten}</p>
                    <p><strong>Email:</strong> ${data.email}</p>
                    <p><strong>Số ĐT:</strong> ${data.sodienthoai || '---'}</p>
                    <p><strong>Chuyên ngành:</strong> ${data.chuyennganh || '---'}</p>
                    <p><strong>Kinh nghiệm:</strong> ${data.kinhnghiem || '---'} năm</p>
                </div>
                <div>
                    <h4 style="border-bottom: 1px solid #e5e7eb; padding-bottom: 10px; color: #0284c7;">Thông tin ứng tuyển</h4>
                    <p><strong>Vị trí:</strong> ${data.vitriungtuyen}</p>
                    <p><strong>Ngày ứng tuyển:</strong> ${new Date(data.ngayungtuyen).toLocaleDateString('vi-VN')}</p>
                    <p><strong>Trạng thái:</strong> <span class="badge ${getStatusColor(data.trangthai)}">${data.trangthai}</span></p>
                    <p><strong>Điểm đánh giá:</strong> ${hasCompletedInterview ? `⭐ ${(data.diemdanhgia || 0)}/10` : 'Chưa đánh giá'}</p>
                    <p><strong>Lương mong muốn:</strong> ${data.mucluongmongmuon ? data.mucluongmongmuon.toLocaleString('vi-VN') + ' VNĐ' : 'Không khai báo'}</p>
                </div>
            </div>
            ${data.ghichu ? `
                <div style="padding: 12px; background: #fef3c7; border-left: 4px solid #fbbf24; margin-bottom: 20px; border-radius: 4px;">
                    <p style="margin: 0; font-size: 12px; color: #92400e;"><strong>Ghi chú:</strong> ${data.ghichu}</p>
                </div>
            ` : ''}
            <div style="display: flex; gap: 10px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <button class="btn-outline-slate" onclick="toggleFavorite(${applicantId}, ${isFav})" style="flex: 1;">⭐ ${isFav ? 'Bỏ yêu thích' : 'Thêm yêu thích'}</button>
                <button class="btn-outline-slate" onclick="scheduleInterview(${applicantId})" style="flex: 1;">📅 Lên lịch phỏng vấn</button>
                ${canConvertToEmployee ? `<button class="btn-darkgreen" onclick="convertToEmployee(${applicantId})" style="flex: 1; background: #10b981; border: none; color: white;">✅ Chuyển thành nhân viên</button>` : ''}
            </div>
        `;

        modal.style.display = 'flex';
    } catch (error) {
        showToast('Lỗi tải chi tiết ứng viên', true);
    }
}

function openApplicantForm(applicantId = null) {
    recruitmentState.editingApplicantId = applicantId;
    const modal = document.getElementById('applicant-modal');

    if (!modal) return;

    if (applicantId) {
        document.getElementById('applicant-form-title').innerText = 'Chỉnh sửa ứng viên';
        document.getElementById('btn-submit-applicant').innerText = '💾 Cập nhật';
        loadApplicantForm(applicantId);
    } else {
        document.getElementById('applicant-form-title').innerText = 'Thêm ứng viên mới';
        document.getElementById('btn-submit-applicant').innerText = '➕ Tạo ứng viên';
        document.getElementById('applicant-form').reset();
    }

    modal.style.display = 'flex';
}

async function loadApplicantForm(applicantId) {
    const { data, error } = await supabaseClient
        .from('ungvien')
        .select('*')
        .eq('id', applicantId)
        .single();

    if (error) return;

    document.getElementById('inp-applicant-name').value = data.hoten || '';
    document.getElementById('inp-applicant-email').value = data.email || '';
    document.getElementById('inp-applicant-phone').value = data.sodienthoai || '';
    document.getElementById('inp-applicant-position').value = data.vitriungtuyen || '';
    document.getElementById('inp-applicant-major').value = data.chuyennganh || '';
    document.getElementById('inp-applicant-experience').value = data.kinhnghiem || '';
    document.getElementById('inp-applicant-score').value = data.diemdanhgia || '';
    document.getElementById('inp-applicant-salary-expectation').value = data.mucluongmongmuon || '';
    document.getElementById('inp-applicant-status').value = data.trangthai || 'Đang xét duyệt';
    document.getElementById('inp-applicant-note').value = data.ghichu || '';
}

async function saveApplicant(event) {
    event.preventDefault();

    const oldStatus = recruitmentState.editingApplicantId ? await getApplicantStatus(recruitmentState.editingApplicantId) : null;
    const newStatus = document.getElementById('inp-applicant-status').value;

    const payload = {
        hoten: document.getElementById('inp-applicant-name').value?.trim(),
        email: document.getElementById('inp-applicant-email').value?.trim(),
        sodienthoai: document.getElementById('inp-applicant-phone').value?.trim() || null,
        vitriungtuyen: document.getElementById('inp-applicant-position').value?.trim(),
        chuyennganh: document.getElementById('inp-applicant-major').value?.trim() || null,
        kinhnghiem: parseInt(document.getElementById('inp-applicant-experience').value) || 0,
        mucluongmongmuon: parseInt(document.getElementById('inp-applicant-salary-expectation').value) || null,
        diemdanhgia: parseFloat(document.getElementById('inp-applicant-score').value) || 0,
        trangthai: newStatus,
        ghichu: document.getElementById('inp-applicant-note').value?.trim() || null,
        ngaycapnhat: new Date().toISOString()
    };

    if (!payload.hoten || !payload.email || !payload.vitriungtuyen) {
        showToast('Vui lòng điền đầy đủ thông tin bắt buộc', true);
        return;
    }

    try {
        let res;
        if (recruitmentState.editingApplicantId) {
            res = await supabaseClient
                .from('ungvien')
                .update(payload)
                .eq('id', recruitmentState.editingApplicantId);

            // Nếu chuyển sang "Phỏng vấn", tự động tạo record phỏng vấn
            if (oldStatus !== 'Chờ phỏng vấn' && newStatus === 'Chờ phỏng vấn') {
                await autoCreateInterviewRecord(recruitmentState.editingApplicantId);
            }
        } else {
            payload.ngayungtuyen = new Date().toISOString();
            res = await supabaseClient
                .from('ungvien')
                .insert([payload]);
        }

        if (res.error) throw res.error;

        showToast(recruitmentState.editingApplicantId ? '✅ Cập nhật ứng viên thành công!' : '✅ Tạo ứng viên thành công!');
        closeApplicantModal();
        loadApplicants();
        loadRecruitmentDashboard();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

async function getApplicantStatus(applicantId) {
    const { data } = await supabaseClient
        .from('ungvien')
        .select('trangthai')
        .eq('id', applicantId)
        .single();
    return data?.trangthai || null;
}

// =====================================
// 4.5. TẢI ỨNG VIÊN YÊU THÍCH (FAVORITES)
// =====================================
async function loadFavoriteCandidates() {
    try {
        const { data, error } = await supabaseClient
            .from('ungvien')
            .select('*')
            .eq('dathich', true)
            .order('ngayungtuyen', { ascending: false });

        if (error) throw error;

        const container = document.getElementById('favorites-container');
        if (!container) return;

        if (!data || data.length === 0) {
            container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;"><p>Chưa có ứng viên yêu thích nào</p></div>';
            return;
        }

        container.innerHTML = data.map(candidate => `
            <div style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; flex-direction: column; gap: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <div>
                        <h3 style="margin: 0 0 5px 0; font-size: 16px; color: #1e293b; font-weight: 700;">${candidate.hoten}</h3>
                        <p style="margin: 0; font-size: 12px; color: #64748b;">${candidate.email}</p>
                    </div>
                    <button onclick="toggleFavorite(${candidate.id}, false)" style="background: #fff7ed; border: none; color: #f97316; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 600; transition: all 0.2s;">
                        ⭐ Yêu thích
                    </button>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 12px 0; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9;">
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">KINH NGHIỆM</p>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 700;">${candidate.kinhnghiem || 0} năm</p>
                    </div>
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">MỨC LƯƠNG MONG MUỐN</p>
                        <p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; font-weight: 700;">
                            ${candidate.mucluongmongmuon ? candidate.mucluongmongmuon.toLocaleString('vi-VN') + ' VNĐ' : 'Không khai báo'}
                        </p>
                    </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 600;">ĐÁNH GIÁ</p>
                        <p style="margin: 4px 0 0 0; font-size: 16px; color: #f59e0b;">${(['Được nhận', 'Từ chối'].includes(candidate.trangthai) ? `⭐ ${candidate.diemdanhgia || 0}/10` : 'Chưa đánh giá')}</p>
                    </div>
                    <div>
                        <span style="display: inline-block; background: #dcfce7; color: #15803d; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600;">
                            ${candidate.trangthai}
                        </span>
                    </div>
                </div>
                <div style="display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid #f1f5f9;">
                    <button class="btn-text" onclick="viewApplicantDetail(${candidate.id})" style="flex: 1; padding: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; font-weight: 500; font-size: 13px;">👁️ Chi tiết</button>
                    <button class="btn-text" onclick="scheduleInterview(${candidate.id})" style="flex: 1; padding: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; font-weight: 500; font-size: 13px;">📅 Lên lịch</button>
                    <button class="btn-text" onclick="editApplicant(${candidate.id})" style="flex: 1; padding: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; font-weight: 500; font-size: 13px;">✏️ Sửa</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Lỗi tải ứng viên yêu thích:', error);
        showToast('Lỗi tải danh sách ứng viên yêu thích', true);
    }
}

// =====================================
// 4.6. TOGGLE FAVORITE CANDIDATE
// =====================================
async function toggleFavorite(applicantId, currentState) {
    try {
        const { error } = await supabaseClient
            .from('ungvien')
            .update({ dathich: !currentState, ngaycapnhat: new Date().toISOString() })
            .eq('id', applicantId);

        if (error) throw error;

        showToast(!currentState ? '✅ Đã thêm vào yêu thích!' : '✅ Đã xóa khỏi yêu thích!');
        loadApplicants();
        if (recruitmentState.currentTab === 'favorites') loadFavoriteCandidates();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

// =====================================
// 5. QUẢN LÝ PHỎNG VẤN
// =====================================
async function scheduleInterview(applicantId) {
    const { data, error } = await supabaseClient
        .from('ungvien')
        .select('hoten, email, vitriungtuyen')
        .eq('id', applicantId)
        .single();

    if (error) {
        showToast('Lỗi tải thông tin ứng viên', true);
        return;
    }

    document.getElementById('interview-applicant-id').value = applicantId;
    document.getElementById('interview-applicant-name').innerText = data.hoten;
    document.getElementById('interview-applicant-position').innerText = data.vitriungtuyen;

    const interviewModal = document.getElementById('interview-modal');
    if (interviewModal) interviewModal.style.display = 'flex';
}

async function saveInterview(event) {
    event.preventDefault();

    const applicantId = parseInt(document.getElementById('interview-applicant-id').value);
    const payload = {
        ungvienid: applicantId,
        ngayphongvan: document.getElementById('inp-interview-date').value,
        giophongvan: document.getElementById('inp-interview-time').value,
        viadiem: document.getElementById('inp-interview-location').value?.trim() || 'Online',
        nguoiphongvan: document.getElementById('inp-interview-interviewer').value?.trim() || 'Admin',
        trangthai: 'Chờ phỏng vấn',
        ngaytao: new Date().toISOString()
    };

    try {
        const { error } = await supabaseClient
            .from('phongvan')
            .insert([payload]);

        if (error) throw error;

        const currentStatus = await getApplicantStatus(applicantId);
        if (currentStatus && currentStatus !== 'Được nhận' && currentStatus !== 'Từ chối' && currentStatus !== 'Chờ phỏng vấn') {
            await supabaseClient
                .from('ungvien')
                .update({ trangthai: 'Chờ phỏng vấn', ngaycapnhat: new Date().toISOString() })
                .eq('id', applicantId);
        }

        showToast('✅ Lên lịch phỏng vấn thành công!');
        document.getElementById('interview-form').reset();
        closeInterviewModal();
        loadInterviews();
        switchRecruitmentTab('interviews');
        loadApplicants();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

async function loadInterviews() {
    try {
        const { data, error } = await supabaseClient
            .from('phongvan')
            .select(`
                *,
                ungvien:ungvienid(hoten, email, vitriungtuyen)
            `)
            .order('ngayphongvan', { ascending: true });

        if (error) throw error;

        // Phân loại phỏng vấn theo trạng thái và ngày
        const today = new Date().toISOString().split('T')[0];
        const todayInterviews = [];
        const completedInterviews = [];
        const upcomingInterviews = [];

        (data || []).forEach(interview => {
            const cardHTML = createInterviewCard(interview);

            if (interview.trangthai === 'Hoàn thành' || interview.trangthai === 'Hủy') {
                completedInterviews.push(cardHTML);
            } else if (interview.ngayphongvan === today) {
                todayInterviews.push(cardHTML);
            } else {
                upcomingInterviews.push(cardHTML);
            }
        });

        // Cập nhật kanban columns
        document.getElementById('interview-today').innerHTML = todayInterviews.length > 0
            ? todayInterviews.join('')
            : '<div style="text-align: center; color: #94a3b8; padding: 20px;">Không có phỏng vấn hôm nay</div>';

        document.getElementById('interview-completed').innerHTML = completedInterviews.length > 0
            ? completedInterviews.join('')
            : '<div style="text-align: center; color: #94a3b8; padding: 20px;">Chưa có phỏng vấn hoàn thành</div>';

        document.getElementById('interview-upcoming').innerHTML = upcomingInterviews.length > 0
            ? upcomingInterviews.join('')
            : '<div style="text-align: center; color: #94a3b8; padding: 20px;">Không có phỏng vấn sắp diễn ra</div>';
    } catch (error) {
        console.error('Lỗi tải danh sách phỏng vấn:', error);
        showToast('Lỗi tải lịch phỏng vấn', true);
    }
}

function createInterviewCard(interview) {
    const interviewDate = interview.ngayphongvan ? new Date(interview.ngayphongvan).toLocaleDateString('vi-VN') : '---';
    const isCompleted = interview.trangthai === 'Hoàn thành' || interview.trangthai === 'Hủy';

    return `
        <div style="background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); transition: all 0.2s ease;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                <div>
                    <p style="margin: 0 0 4px 0; font-size: 12px; color: #64748b; font-weight: 600;">ỨNG VIÊN</p>
                    <p style="margin: 0; font-size: 14px; color: #1e293b; font-weight: 600;">${interview.ungvien?.hoten || '---'}</p>
                    <p style="margin: 2px 0 0 0; font-size: 11px; color: #94a3b8;">${interview.ungvien?.email || '---'}</p>
                </div>
                <span style="display: inline-block; background: ${isCompleted ? '#e5e7eb' : '#dbeafe'}; color: ${isCompleted ? '#374151' : '#1e40af'}; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">
                    ${interview.trangthai}
                </span>
            </div>
            <div style="padding: 8px 0 10px 0; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9; font-size: 12px;">
                <p style="margin: 3px 0; color: #475569;"><strong>Vị trí:</strong> ${interview.ungvien?.vitriungtuyen || '---'}</p>
                <p style="margin: 3px 0; color: #475569;"><strong>Ngày:</strong> ${interviewDate} ${interview.giophongvan ? `lúc ${interview.giophongvan}` : ''}</p>
                <p style="margin: 3px 0; color: #475569;"><strong>Địa điểm:</strong> ${interview.viadiem || 'Online'}</p>
            </div>
            <div style="display: flex; gap: 6px; margin-top: 10px;">
                ${interview.trangthai !== 'Hoàn thành' && interview.trangthai !== 'Hủy' ? `
                    <button class="btn-text" onclick="viewApplicantDetail(${interview.ungvienid})" style="flex: 1; padding: 6px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; cursor: pointer; color: #475569; font-weight: 500; font-size: 12px;">👁️ Ứng viên</button>
                    <button class="btn-text" onclick="updateInterviewStatus(${interview.id})" style="flex: 1; padding: 6px; background: #d1fae5; border: 1px solid #86efac; border-radius: 4px; cursor: pointer; color: #047857; font-weight: 500; font-size: 12px;">✅ Hoàn thành</button>
                    <button class="btn-text" onclick="cancelInterview(${interview.id})" style="flex: 1; padding: 6px; background: #fee2e2; border: 1px solid #fca5a5; border-radius: 4px; cursor: pointer; color: #dc2626; font-weight: 500; font-size: 12px;">❌ Hủy</button>
                ` : `
                    <button class="btn-text" onclick="viewApplicantDetail(${interview.ungvienid})" style="flex: 1; padding: 6px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; cursor: pointer; color: #475569; font-weight: 500; font-size: 12px;">👁️ Ứng viên</button>
                `}
            </div>
        </div>
    `;
}

async function updateInterviewStatus(interviewId) {
    try {
        const { error } = await supabaseClient
            .from('phongvan')
            .update({ trangthai: 'Hoàn thành', ngaycapnhat: new Date().toISOString() })
            .eq('id', interviewId);

        if (error) throw error;
        showToast('✅ Cập nhật trạng thái phỏng vấn thành công!');
        loadInterviews();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

async function cancelInterview(interviewId) {
    if (!confirm('Xác nhận hủy phỏng vấn?')) return;

    try {
        const { error } = await supabaseClient
            .from('phongvan')
            .update({ trangthai: 'Hủy', ngaycapnhat: new Date().toISOString() })
            .eq('id', interviewId);

        if (error) throw error;
        showToast('✅ Hủy phỏng vấn thành công!');
        loadInterviews();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

// =====================================
// 5. CHUYỂN ĐỔI THÀNH NHÂN VIÊN
// =====================================
async function convertToEmployee(applicantId) {
    if (!confirm('Xác nhận chuyển ứng viên thành nhân viên chính thức?\n\nThông tin sẽ được sao chép từ hồ sơ ứng tuyển.')) return;

    try {
        // Lấy thông tin ứng viên
        const { data: applicant, error: appError } = await supabaseClient
            .from('ungvien')
            .select('*')
            .eq('id', applicantId)
            .single();

        if (appError) throw appError;

        // Tìm kiếm vị trí công việc để lấy PhongBan
        const { data: jobData } = await supabaseClient
            .from('vitrituyendung')
            .select('phongban')
            .eq('tenvitri', applicant.vitriungtuyen)
            .single();

        // Tạo nhân viên mới với đầy đủ thông tin
        const employeePayload = {
            hoten: applicant.hoten,
            email: applicant.email,
            sodienthoai: applicant.sodienthoai,
            manv: 'NV' + Date.now(),
            chucvu: applicant.vitriungtuyen,
            phongban: jobData?.phongban || 'Chưa xác định',
            ngayvaolam: new Date().toISOString().split('T')[0],
            trangthai: 'Đang làm việc',
            loaihopdong: 'Chính thức',
            gioitinh: applicant.gioitinh || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        // Tạo nhân viên
        const { data: newEmployee, error: empError } = await supabaseClient
            .from('nhanvien')
            .insert([employeePayload])
            .select();

        if (empError) throw empError;

        // Cập nhật trạng thái ứng viên thành "Được nhận"
        const { error: updateError } = await supabaseClient
            .from('ungvien')
            .update({
                trangthai: 'Được nhận',
                ngaycapnhat: new Date().toISOString()
            })
            .eq('id', applicantId);

        if (updateError) throw updateError;

        showToast(`✅ Chuyển đổi thành công! Nhân viên: ${applicant.hoten} (${employeePayload.manv})`);

        // Reload dữ liệu
        loadRecruitmentDashboard();
        loadApplicants();
        closeApplicantDetailModal();
    } catch (error) {
        console.error('Lỗi chuyển đổi thành nhân viên:', error);
        showToast('Lỗi: ' + error.message, true);
    }
}

// =====================================
// 5.5. QUẢN LÝ CẬP NHẬT TRẠNG THÁI & TỰ ĐỘNG TẠO PHỎNG VẤN
// =====================================
async function openUpdateStatusModal(applicantId) {
    try {
        const { data, error } = await supabaseClient
            .from('ungvien')
            .select('id,hoten,trangthai')
            .eq('id', applicantId)
            .single();

        if (error) throw error;

        const modal = document.getElementById('status-modal');
        const idEl = document.getElementById('status-applicant-id');
        const nameEl = document.getElementById('status-applicant-name');
        const selectEl = document.getElementById('status-select');
        if (!modal || !idEl || !nameEl || !selectEl) return;

        idEl.value = data.id;
        nameEl.innerText = `Cập nhật trạng thái cho ${data.hoten}`;
        selectEl.value = data.trangthai || 'Đang xét duyệt';
        window.__statusModalPrevStatus = data.trangthai || null;

        modal.classList.remove('hidden');
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

function closeStatusModal() {
    const modal = document.getElementById('status-modal');
    if (modal) modal.classList.add('hidden');
}

async function submitStatusUpdate(event) {
    event.preventDefault();
    const applicantId = parseInt(document.getElementById('status-applicant-id')?.value || '0');
    const newStatus = document.getElementById('status-select')?.value || '';
    const prevStatus = window.__statusModalPrevStatus || null;
    if (!applicantId || !newStatus) return;

    try {
        const { error: updateError } = await supabaseClient
            .from('ungvien')
            .update({ trangthai: newStatus, ngaycapnhat: new Date().toISOString() })
            .eq('id', applicantId);

        if (updateError) throw updateError;

        if (prevStatus !== 'Chờ phỏng vấn' && newStatus === 'Chờ phỏng vấn') {
            await autoCreateInterviewRecord(applicantId);
        }

        closeStatusModal();
        showToast(`✅ Cập nhật trạng thái thành "${newStatus}" thành công!`);
        loadApplicants();
        loadRecruitmentDashboard();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

function openConfirmModal(title, message, onOk) {
    const modal = document.getElementById('confirm-modal');
    const t = document.getElementById('confirm-title');
    const m = document.getElementById('confirm-message');
    if (!modal || !t || !m) return;
    t.innerText = title || 'Xác nhận';
    m.innerText = message || '';
    window.__confirmModalOk = typeof onOk === 'function' ? onOk : null;
    modal.classList.remove('hidden');
}

function closeConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    if (modal) modal.classList.add('hidden');
    window.__confirmModalOk = null;
}

function confirmModalOk() {
    const fn = window.__confirmModalOk;
    closeConfirmModal();
    if (typeof fn === 'function') fn();
}

async function autoCreateInterviewRecord(applicantId) {
    try {
        const { data: applicant, error: appError } = await supabaseClient
            .from('ungvien')
            .select('hoten, email, vitriungtuyen')
            .eq('id', applicantId)
            .single();

        if (appError) throw appError;

        // Tạo phỏng vấn mặc định cho 3 ngày tới
        const interviewDate = new Date();
        interviewDate.setDate(interviewDate.getDate() + 3);

        const interviewPayload = {
            ungvienid: applicantId,
            ngayphongvan: interviewDate.toISOString().split('T')[0],
            giophongvan: '14:00',
            viadiem: 'Cần xác nhận',
            nguoiphongvan: 'Admin',
            trangthai: 'Chờ phỏng vấn',
            ngaytao: new Date().toISOString()
        };

        const { error } = await supabaseClient
            .from('phongvan')
            .insert([interviewPayload]);

        if (error) throw error;

        showToast('📅 Đã tạo lịch phỏng vấn tự động!');
        loadInterviews();
    } catch (error) {
        console.error('Lỗi tạo phỏng vấn tự động:', error);
    }
}

async function editInterview(interviewId) {
    try {
        const { data, error } = await supabaseClient
            .from('phongvan')
            .select('*')
            .eq('id', interviewId)
            .single();

        if (error) throw error;

        // Mở form sửa phỏng vấn (có thể dùng modal hoặc form trực tiếp)
        recruitmentState.editingInterviewId = interviewId;

        // Có thể dùng prompt để cập nhật thông tin phỏng vấn
        const newLocation = prompt('Cập nhật địa điểm phỏng vấn:', data.viadiem || 'Online');
        if (newLocation === null) return;

        const { error: updateError } = await supabaseClient
            .from('phongvan')
            .update({ viadiem: newLocation, ngaycapnhat: new Date().toISOString() })
            .eq('id', interviewId);

        if (updateError) throw updateError;

        showToast('✅ Cập nhật địa điểm phỏng vấn thành công!');
        loadInterviews();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

// =====================================
// 6. TIỆN ÍCH & HỖ TRỢ
// =====================================
function getStatusColor(status) {
    const colors = {
        'Đang xét duyệt': 'yellow',
        'Được gọi phỏng vấn': 'blue',
        'Chờ phỏng vấn': 'purple',
        'Hoàn thành': 'green',
        'Được nhận': 'green',
        'Từ chối': 'red',
        'Hủy': 'gray',
        // additional labels used in sample
        'Mới': 'green',
        'Đang xem xét': 'blue',
        'Phù hợp': 'green',
        'Không phù hợp': 'gray'
    };
    return colors[status] || 'gray';
}

function displayTopApplicants(applicants) {
    const container = document.getElementById('recent-applicants-container');
    if (!container) return;

    container.innerHTML = applicants.map(app => `
        <div style="padding: 15px; border: 1px solid #e5e7eb; border-radius: 8px; background: #fafafa;">
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                    <strong>${app.hoten}</strong>
                    <p style="margin: 5px 0; font-size: 0.9rem; color: #6b7280;">${app.vitriungtuyen}</p>
                    <p style="margin: 5px 0; font-size: 0.85rem; color: #94a3b8;">${app.email}</p>
                </div>
                <span class="badge badge-${getStatusColor(app.trangthai)}">${app.trangthai}</span>
            </div>
        </div>
    `).join('');
}

async function editApplicant(applicantId) {
    recruitmentState.editingApplicantId = applicantId;
    openApplicantForm(applicantId);
}

async function editJob(jobId) {
    recruitmentState.editingJobId = jobId;
    openJobForm(jobId);
}

async function viewJobDetail(jobId) {
    const { data, error } = await supabaseClient
        .from('vitrituyendung')
        .select('*')
        .eq('id', jobId)
        .single();

    if (error) {
        showToast('Lỗi tải chi tiết vị trí', true);
        return;
    }

    // Hiển thị modal chi tiết
    const detailModal = document.getElementById('job-detail-modal');
    if (detailModal) {
        const salaryDisplay = data.mucluongtu && data.mucluongden ?
            `${data.mucluongtu.toLocaleString('vi-VN')} - ${data.mucluongden.toLocaleString('vi-VN')} VNĐ` :
            (data.mucluong ? `${data.mucluong.toLocaleString('vi-VN')} VNĐ` : 'Thỏa thuận');

        const skillsDisplay = data.kynang ?
            data.kynang.split(',').map(skill => `<span style="display: inline-block; background: #f1f5f9; padding: 4px 10px; border-radius: 4px; margin-right: 8px; margin-bottom: 8px;">${skill.trim()}</span>`).join('') :
            'Không có';

        document.getElementById('job-detail-content').innerHTML = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                <div>
                    <h3 style="margin: 0 0 15px 0; font-size: 22px; color: #1e293b; font-weight: 700;">${data.tenvitri}</h3>
                    <p style="margin: 0 0 10px 0;"><strong>Mã vị trí:</strong> <span style="color: #64748b;">${data.mavitri || 'N/A'}</span></p>
                    <p style="margin: 0 0 10px 0;"><strong>Phòng ban:</strong> <span style="color: #64748b;">${data.phongban}</span></p>
                    <p style="margin: 0 0 10px 0;"><strong>Số cần tuyển:</strong> <span style="color: #64748b;">${data.soluongcantuyen} vị trí</span></p>
                    <p style="margin: 0 0 10px 0;"><strong>Trạng thái:</strong> <span class="badge" style="background: ${data.trangthai === 'Đang tuyển' ? '#dcfce7' : '#f3f4f6'}; color: ${data.trangthai === 'Đang tuyển' ? '#15803d' : '#6b7280'}; padding: 4px 10px; border-radius: 4px;">${data.trangthai}</span></p>
                </div>
                <div>
                    <p style="margin: 0 0 10px 0;"><strong>Mức lương:</strong> <span style="color: #64748b; font-weight: 700;">${salaryDisplay}</span></p>
                    <p style="margin: 0 0 10px 0;"><strong>Kinh nghiệm:</strong> <span style="color: #64748b;">${data.kinhnghiem || 0} năm</span></p>
                    <p style="margin: 0 0 10px 0;"><strong>Hạn tuyển dụng:</strong> <span style="color: #64748b;">${data.hantuyendung ? new Date(data.hantuyendung).toLocaleDateString('vi-VN') : 'Không giới hạn'}</span></p>
                </div>
            </div>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
                <div>
                    <strong style="font-size: 14px;">Kỹ năng cần:</strong>
                    <div style="margin-top: 8px;">${skillsDisplay}</div>
                </div>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
            <div>
                <strong style="font-size: 14px;">Mô tả công việc:</strong>
                <p style="margin-top: 8px; color: #475569; line-height: 1.6;">${data.mota || 'Không có'}</p>
            </div>
            <div>
                <strong style="font-size: 14px;">Yêu cầu ứng viên:</strong>
                <p style="margin-top: 8px; color: #475569; line-height: 1.6;">${data.yeucau || 'Không có'}</p>
            </div>
        `;
        detailModal.style.display = 'flex';
    }
}

// =====================================
// 7. MODAL CONTROL
// =====================================
function closeJobModal() {
    const modal = document.getElementById('job-modal');
    if (modal) modal.style.display = 'none';
    recruitmentState.editingJobId = null;
}

function closeApplicantModal() {
    const modal = document.getElementById('applicant-modal');
    if (modal) modal.style.display = 'none';
    recruitmentState.editingApplicantId = null;
}

function closeInterviewModal() {
    const modal = document.getElementById('interview-modal');
    if (modal) modal.style.display = 'none';
}

function closeApplicantDetailModal() {
    const modal = document.getElementById('applicant-detail-modal');
    if (modal) modal.style.display = 'none';
}

function switchRecruitmentTab(tabName) {
    recruitmentState.currentTab = tabName;

    // Ẩn/hiện các tab khi chuyển
    document.getElementById('tab-campaigns')?.classList.toggle('hidden', tabName !== 'campaigns');
    document.getElementById('tab-jobs')?.classList.toggle('hidden', tabName !== 'jobs');
    document.getElementById('tab-applicants')?.classList.toggle('hidden', tabName !== 'applicants');
    document.getElementById('tab-favorites')?.classList.toggle('hidden', tabName !== 'favorites');
    document.getElementById('tab-interviews')?.classList.toggle('hidden', tabName !== 'interviews');

    // Cập nhật active button
    document.querySelectorAll('.btn-tab-recruitment').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');

    // Tải dữ liệu khi cần
    if (tabName === 'campaigns') loadRecruitmentCampaigns();
    if (tabName === 'jobs') loadJobListings();
    if (tabName === 'applicants') loadApplicants();
    if (tabName === 'favorites') loadFavoriteCandidates();
    if (tabName === 'interviews') loadInterviews();
}

// =====================================
// 8. QUẢN LÝ ĐỢT TUYỂN DỤNG (RECRUITMENT CAMPAIGN)
// =====================================
async function loadRecruitmentCampaigns() {
    try {
        const { data, error } = await supabaseClient
            .from('loaituyendung')
            .select('*')
            .order('ngaytao', { ascending: false });

        if (error) throw error;

        const tbody = document.getElementById('table-campaigns');
        if (!tbody) return;

        tbody.innerHTML = (data || []).map(campaign => {
            const startDate = campaign.ngaybatdau ? new Date(campaign.ngaybatdau).toLocaleDateString('vi-VN') : '---';
            const endDate = campaign.ngayketthuc ? new Date(campaign.ngayketthuc).toLocaleDateString('vi-VN') : '---';

            return `
                <tr>
                    <td>
                        <strong>${campaign.tenloaituyen}</strong>
                        <br><small style="color:#6b7280">${campaign.mota || '---'}</small>
                    </td>
                    <td>${startDate} → ${endDate}</td>
                    <td><strong>${campaign.tongsovitri}</strong> vị trí</td>
                    <td>
                        <span class="badge ${campaign.trangthai === 'Đang tuyển' ? 'green' : campaign.trangthai === 'Tạm dừng' ? 'yellow' : 'gray'}">
                            ${campaign.trangthai}
                        </span>
                    </td>
                    <td class="text-center">
                        <button class="btn-text" onclick="editRecruitmentCampaign(${campaign.id})">✏️ Sửa</button>
                        <button class="btn-text danger" onclick="deleteRecruitmentCampaign(${campaign.id})">🗑️ Xóa</button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('Lỗi tải đợt tuyển dụng:', error);
        showToast('Lỗi tải danh sách đợt tuyển dụng', true);
    }
}

function openRecruitmentCampaignForm(campaignId = null) {
    const modal = document.getElementById('campaign-modal');
    if (!modal) {
        showToast('Modal không tìm thấy', true);
        return;
    }

    if (campaignId) {
        document.getElementById('campaign-form-title').innerText = 'Chỉnh sửa đợt tuyển dụng';
        document.getElementById('btn-submit-campaign').innerText = '💾 Cập nhật';
        loadCampaignForm(campaignId);
    } else {
        document.getElementById('campaign-form-title').innerText = 'Thêm đợt tuyển dụng mới';
        document.getElementById('btn-submit-campaign').innerText = '➕ Tạo đợt tuyển';
        document.getElementById('campaign-form').reset();
    }

    modal.style.display = 'flex';
}

async function loadCampaignForm(campaignId) {
    const { data, error } = await supabaseClient
        .from('loaituyendung')
        .select('*')
        .eq('id', campaignId)
        .single();

    if (error) {
        showToast('Lỗi tải dữ liệu đợt tuyển dụng', true);
        return;
    }

    if (data) {
        document.getElementById('inp-campaign-name').value = data.tenloaituyen || '';
        document.getElementById('inp-campaign-start-date').value = data.ngaybatdau || '';
        document.getElementById('inp-campaign-end-date').value = data.ngayketthuc || '';
        document.getElementById('inp-campaign-total-positions').value = data.tongsovitri || '';
        document.getElementById('inp-campaign-status').value = data.trangthai || 'Đang tuyển';
        document.getElementById('inp-campaign-desc').value = data.mota || '';
    }
}

async function saveCampaign(event) {
    event.preventDefault();

    const campaignId = document.getElementById('inp-campaign-name')?.dataset?.campaignId || null;

    const payload = {
        tenloaituyen: document.getElementById('inp-campaign-name').value?.trim(),
        ngaybatdau: document.getElementById('inp-campaign-start-date').value || null,
        ngayketthuc: document.getElementById('inp-campaign-end-date').value || null,
        tongsovitri: parseInt(document.getElementById('inp-campaign-total-positions').value) || 0,
        trangthai: document.getElementById('inp-campaign-status').value,
        mota: document.getElementById('inp-campaign-desc').value?.trim() || null,
        ngaycapnhat: new Date().toISOString()
    };

    if (!payload.tenloaituyen) {
        showToast('Vui lòng nhập tên đợt tuyển dụng', true);
        return;
    }

    try {
        let res;
        const editingId = recruitmentState.editingCampaignId;

        if (editingId) {
            res = await supabaseClient
                .from('loaituyendung')
                .update(payload)
                .eq('id', editingId);
        } else {
            payload.ngaytao = new Date().toISOString();
            res = await supabaseClient
                .from('loaituyendung')
                .insert([payload]);
        }

        if (res.error) throw res.error;

        showToast(editingId ? '✅ Cập nhật đợt tuyển dụng thành công!' : '✅ Tạo đợt tuyển dụng thành công!');
        closeCampaignModal();
        loadRecruitmentCampaigns();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

async function deleteRecruitmentCampaign(campaignId) {
    if (!confirm('Xác nhận xóa đợt tuyển dụng này? Hành động này không thể hoàn tác!')) return;

    try {
        const { error } = await supabaseClient
            .from('loaituyendung')
            .delete()
            .eq('id', campaignId);

        if (error) throw error;
        showToast('✅ Xóa đợt tuyển dụng thành công!');
        loadRecruitmentCampaigns();
    } catch (error) {
        showToast('Lỗi: ' + error.message, true);
    }
}

function editRecruitmentCampaign(campaignId) {
    recruitmentState.editingCampaignId = campaignId;
    openRecruitmentCampaignForm(campaignId);
}

function closeCampaignModal() {
    const modal = document.getElementById('campaign-modal');
    if (modal) modal.style.display = 'none';
    recruitmentState.editingCampaignId = null;
}

async function deleteApplicant(applicantId) {
    openConfirmModal(
        'Xóa ứng viên',
        'Xác nhận xóa ứng viên này? Hành động này không thể hoàn tác.',
        async () => {
            try {
                const { error } = await supabaseClient
                    .from('ungvien')
                    .delete()
                    .eq('id', applicantId);

                if (error) throw error;
                showToast('✅ Xóa ứng viên thành công!');
                loadApplicants();
                loadRecruitmentDashboard();
            } catch (error) {
                showToast('Lỗi: ' + error.message, true);
            }
        }
    );
}

// Export cho global scope
window.loadRecruitmentDashboard = loadRecruitmentDashboard;
window.loadJobListings = loadJobListings;
window.loadApplicants = loadApplicants;
window.loadInterviews = loadInterviews;
window.openJobForm = openJobForm;
window.openApplicantForm = openApplicantForm;
window.saveJob = saveJob;
window.saveApplicant = saveApplicant;
window.saveInterview = saveInterview;
window.closeJobModal = closeJobModal;
window.closeApplicantModal = closeApplicantModal;
window.closeInterviewModal = closeInterviewModal;
window.switchRecruitmentTab = switchRecruitmentTab;
window.viewApplicantDetail = viewApplicantDetail;
window.scheduleInterview = scheduleInterview;
window.convertToEmployee = convertToEmployee;
window.deleteJob = deleteJob;
window.editJob = editJob;
window.editApplicant = editApplicant;
window.deleteApplicant = deleteApplicant;
window.viewJobDetail = viewJobDetail;
window.updateInterviewStatus = updateInterviewStatus;
window.cancelInterview = cancelInterview;
window.openRecruitmentCampaignForm = openRecruitmentCampaignForm;
window.saveCampaign = saveCampaign;
window.deleterecruitmentCampaign = deleteRecruitmentCampaign;
window.closeCampaignModal = closeCampaignModal;
window.editRecruitmentCampaign = editRecruitmentCampaign;
window.loadRecruitmentCampaigns = loadRecruitmentCampaigns;
window.loadFavoriteCandidates = loadFavoriteCandidates;
window.toggleFavorite = toggleFavorite;
window.openUpdateStatusModal = openUpdateStatusModal;
window.closeStatusModal = closeStatusModal;
window.submitStatusUpdate = submitStatusUpdate;
window.closeConfirmModal = closeConfirmModal;
window.confirmModalOk = confirmModalOk;
window.autoCreateInterviewRecord = autoCreateInterviewRecord;
window.editInterview = editInterview;
window.createInterviewCard = createInterviewCard;
window.closeApplicantDetailModal = closeApplicantDetailModal;
window.getStatusColor = getStatusColor;
window.displayTopApplicants = displayTopApplicants;
