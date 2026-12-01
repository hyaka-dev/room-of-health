API.guard(['patient']);

const params = new URLSearchParams(window.location.search);
const specialty = params.get('specialty') || 'Chưa xác định';
const specialtyIcon = params.get('specialtyIcon') || 'category';
const condition = params.get('condition') || '';

document.getElementById('s2-specialty-icon').textContent = specialtyIcon;
document.getElementById('s2-specialty-text').textContent = specialty;
document.getElementById('s2-condition-text').textContent = condition || 'Không có mô tả';

// ── Doctor data keyed by day-of-week (0=Sun … 6=Sat) ─────────────
let DOCTORS = {};

// ── Calendar state ────────────────────────────────────────────────
const today = new Date();
let viewYear = today.getFullYear();
let viewMonth = today.getMonth();
let selectedDate = null;
let selectedDoctor = null;
let selectedTime = null;

const MONTHS = ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6','Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'];

function hasDoctors(d) {
    return DOCTORS[d.getDay()] && DOCTORS[d.getDay()].length > 0;
}

function renderCalendar() {
    document.getElementById('cal-month-label').textContent = MONTHS[viewMonth] + ' ' + viewYear;
    const grid = document.getElementById('cal-days');
    grid.innerHTML = '';

    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-day';
        grid.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(viewYear, viewMonth, d);
        const isPast = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const isToday = date.toDateString() === today.toDateString();
        const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
        const hasDocs = hasDoctors(date);

        const el = document.createElement('div');
        el.className = 'cal-day' + (isPast ? ' disabled' : '') + (hasDocs && !isPast ? ' has-slots' : '') + (isSelected ? ' selected' : '') + (isToday && !isSelected ? ' today' : '');
        el.textContent = d;

        if (!isPast) {
            el.addEventListener('click', () => selectDate(date));
        }
        grid.appendChild(el);
    }
}

function selectDate(date) {
    selectedDate = date;
    selectedDoctor = null;
    selectedTime = null;
    renderCalendar();

    const section = document.getElementById('doctor-time-section');
    section.classList.remove('hidden');

    const vi = date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
    document.getElementById('selected-date-label').textContent = vi;

    renderDoctors(date);
    renderTimeSlots(null);
    updateSummary();
}

function renderDoctors(date) {
    const doctors = DOCTORS[date.getDay()] || [];
    const list = document.getElementById('doctor-list');
    list.innerHTML = '';

    if (doctors.length === 0) {
        list.innerHTML = '<p class="text-sm text-on-surface-variant">Không có bác sĩ làm việc ngày này.</p>';
        return;
    }

    doctors.forEach(doc => {
        const card = document.createElement('div');
        card.className = 'doctor-card bg-surface-container-low rounded-xl p-5 flex items-center gap-5';
        card.dataset.id = doc.id;
        card.innerHTML = `
            <div class="w-14 h-14 rounded-full bg-primary-fixed flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-primary text-2xl">person</span>
            </div>
            <div class="flex-1">
                <h4 class="font-headline font-bold text-on-surface text-base">${doc.name}</h4>
                <p class="text-xs text-on-surface-variant mt-0.5">${doc.specialty}</p>
                <div class="flex items-center gap-1 mt-1">
                    <span class="material-symbols-outlined text-yellow-500 text-sm" style="font-variation-settings:'FILL' 1;">star</span>
                    <span class="text-xs font-bold">${doc.rating}</span>
                    <span class="text-xs text-on-surface-variant">(${doc.reviews} đánh giá)</span>
                </div>
            </div>
            <div class="text-xs font-bold text-secondary bg-secondary-container/30 px-3 py-1 rounded-full">${doc.slots.length} khung giờ</div>
        `;
        card.addEventListener('click', () => selectDoctor(doc, card));
        list.appendChild(card);
    });
}

function selectDoctor(doc, card) {
    document.querySelectorAll('.doctor-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedDoctor = doc;
    selectedTime = null;
    renderTimeSlots(doc);
    updateSummary();
}

function renderTimeSlots(doc) {
    const container = document.getElementById('time-slots-container');
    const sub = document.getElementById('time-section-sub');

    if (!doc) {
        container.innerHTML = '<p class="text-sm text-on-surface-variant">Vui lòng chọn bác sĩ trước.</p>';
        sub.textContent = 'Chọn bác sĩ trước để xem khung giờ trống.';
        return;
    }

    sub.textContent = `Các khung giờ trống của ${doc.name}`;
    container.innerHTML = '';

    const morning = doc.slots.filter(s => parseInt(s) < 12);
    const afternoon = doc.slots.filter(s => parseInt(s) >= 12);

    if (morning.length) {
        const label = document.createElement('p');
        label.className = 'text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3';
        label.textContent = 'Buổi sáng';
        container.appendChild(label);
        const row = document.createElement('div');
        row.className = 'flex flex-wrap gap-3 mb-4';
        morning.forEach(t => row.appendChild(createSlot(t)));
        container.appendChild(row);
    }
    if (afternoon.length) {
        const label = document.createElement('p');
        label.className = 'text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3';
        label.textContent = 'Buổi chiều';
        container.appendChild(label);
        const row = document.createElement('div');
        row.className = 'flex flex-wrap gap-3';
        afternoon.forEach(t => row.appendChild(createSlot(t)));
        container.appendChild(row);
    }
}

function createSlot(time) {
    const btn = document.createElement('button');
    btn.className = 'time-slot';
    btn.textContent = time;
    btn.addEventListener('click', () => {
        document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
        btn.classList.add('selected');
        selectedTime = time;
        updateSummary();
    });
    return btn;
}

function updateSummary() {
    // Doctor block
    const doctorBlock = document.getElementById('s2-doctor-block');
    const doctorText = document.getElementById('s2-doctor-text');
    if (selectedDoctor) {
        doctorText.textContent = selectedDoctor.name;
        doctorText.style.color = '#003939';
        doctorText.style.fontWeight = '600';
        doctorBlock.style.background = 'rgba(173,238,237,0.15)';
        doctorBlock.style.borderStyle = 'solid';
        doctorBlock.style.borderColor = 'rgba(0,57,57,0.2)';
    } else {
        doctorText.textContent = 'Chưa chọn bác sĩ';
        doctorText.style.color = '';
        doctorText.style.fontWeight = '';
        doctorBlock.style.background = '';
        doctorBlock.style.borderStyle = 'dashed';
        doctorBlock.style.borderColor = '';
    }

    // Time block
    const timeBlock = document.getElementById('s2-time-block');
    const timeText = document.getElementById('s2-time-text');
    if (selectedDate && selectedTime) {
        const dateStr = selectedDate.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'numeric' });
        timeText.textContent = selectedTime + ' • ' + dateStr;
        timeText.style.color = '#003939';
        timeText.style.fontWeight = '600';
        timeBlock.style.background = 'rgba(173,238,237,0.15)';
        timeBlock.style.borderStyle = 'solid';
        timeBlock.style.borderColor = 'rgba(0,57,57,0.2)';
    } else {
        timeText.textContent = 'Chưa chọn thời gian';
        timeText.style.color = '';
        timeText.style.fontWeight = '';
        timeBlock.style.background = '';
        timeBlock.style.borderStyle = 'dashed';
        timeBlock.style.borderColor = '';
    }

    // Next button
    const btn = document.getElementById('next-btn-s2');
    const hint = document.getElementById('next-hint-s2');
    if (selectedDate && selectedDoctor && selectedTime) {
        btn.disabled = false;
        hint.textContent = 'Kiểm tra thông tin và xác nhận lịch hẹn';
    } else {
        btn.disabled = true;
        hint.textContent = 'Chọn ngày, bác sĩ và giờ khám';
    }
}

function prevMonth() {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderCalendar();
}

function nextMonth() {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderCalendar();
}

function goToStep3() {
    if (!selectedDate || !selectedDoctor || !selectedTime) return;
    const p = new URLSearchParams({
        specialty, specialtyIcon, condition,
        doctor: selectedDoctor.name,
        doctorSpecialty: selectedDoctor.specialty,
        date: selectedDate.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
        time: selectedTime,
        doctorId: selectedDoctor.id,
        dateISO: `${selectedDate.getFullYear()}-${String(selectedDate.getMonth()+1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`
    });
    window.location.href = 'booking-final.html?' + p.toString();
}

// Init
API.get('/api/schedule').then(d => { DOCTORS = d; renderCalendar(); updateSummary(); });