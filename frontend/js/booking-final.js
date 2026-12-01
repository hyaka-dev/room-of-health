API.guard(['patient']);

const DB = {
    getBookingData() {
        // Read from URL params (passed from step 2)
        const p = new URLSearchParams(window.location.search);
        return {
            specialty:       p.get('specialty')       || '',
            specialtyIcon:   p.get('specialtyIcon')   || 'category',
            condition:       p.get('condition')       || '',
            doctor:          p.get('doctor')          || '',
            doctorSpecialty: p.get('doctorSpecialty') || '',
            date:            p.get('date')            || '',
            time:            p.get('time')            || '',
            doctorId:        p.get('doctorId')        || '',
            dateISO:         p.get('dateISO')         || '',
        };
    },

    saveAppointment(appt) {
        // ── Replace this block with: await fetch('/api/appointments', { method:'POST', body: JSON.stringify(appt) })
        const existing = JSON.parse(localStorage.getItem('roh_appointments') || '[]');
        appt.id = 'appt_' + Date.now();
        appt.status = 'upcoming'; // upcoming | past | cancelled
        appt.createdAt = new Date().toISOString();
        existing.unshift(appt);
        localStorage.setItem('roh_appointments', JSON.stringify(existing));
        return appt;
    }
};

// ── Render page ──────────────────────────────────────────────────
const data = DB.getBookingData();

const ROWS = [
    { icon: data.specialtyIcon, label: 'Chuyên khoa',     value: data.specialty },
    { icon: 'clinical_notes',   label: 'Tình trạng',      value: data.condition || 'Không có mô tả' },
    { icon: 'stethoscope',      label: 'Bác sĩ phụ trách',value: data.doctor + (data.doctorSpecialty ? ` • ${data.doctorSpecialty}` : '') },
    { icon: 'calendar_month',   label: 'Ngày khám',       value: data.date },
    { icon: 'schedule',         label: 'Giờ khám',        value: data.time },
];

const detailsEl = document.getElementById('confirm-details');
const quickEl   = document.getElementById('summary-quick');

ROWS.forEach(r => {
    detailsEl.insertAdjacentHTML('beforeend', `
        <div class="confirm-row">
            <div class="icon-wrap">
                <span class="material-symbols-outlined text-primary">${r.icon}</span>
            </div>
            <div>
                <p class="text-xs font-bold text-on-surface-variant uppercase tracking-widest">${r.label}</p>
                <p class="text-sm font-semibold text-on-surface mt-0.5">${r.value || '—'}</p>
            </div>
        </div>
    `);
    quickEl.insertAdjacentHTML('beforeend', `
        <div class="flex justify-between items-start gap-3 py-2 border-b border-outline-variant/30 last:border-0">
            <span class="text-on-surface-variant shrink-0">${r.label}</span>
            <span class="font-semibold text-on-surface text-right">${r.value || '—'}</span>
        </div>
    `);
});

// ── Confirm action ───────────────────────────────────────────────
async function confirmBooking() {
    try {
        await API.post('/api/appointments', { specialty: data.specialty, specialtyIcon: data.specialtyIcon, condition: data.condition, doctorId: data.doctorId, date: data.dateISO, time: data.time });
        document.getElementById('toast').classList.add('show');
        setTimeout(() => { window.location.href = 'lich-kham.html'; }, 1800);
    } catch (e) { alert(e.message); if (e.status === 409) history.back(); }
}