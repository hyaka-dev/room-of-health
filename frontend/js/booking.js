API.guard(['patient']);

let selectedSpecialty = null;
    let selectedSpecialtyIcon = null;
    let conditionText = '';

    function selectSpecialty(btn, name, icon) {
        // Deselect all
        document.querySelectorAll('.specialty-card').forEach(c => {
            c.classList.remove('selected');
            c.querySelector('.specialty-icon').style.backgroundColor = '';
            c.querySelector('.specialty-icon').style.color = '';
            const sym = c.querySelector('.material-symbols-outlined');
            sym.style.color = '';
        });

        // Select this one
        btn.classList.add('selected');
        const iconDiv = btn.querySelector('.specialty-icon');
        iconDiv.style.backgroundColor = '#003939';
        iconDiv.style.color = '#ffffff';
        btn.querySelector('.material-symbols-outlined').style.color = '#ffffff';

        selectedSpecialty = name;
        selectedSpecialtyIcon = icon;

        // Update summary
        const block = document.getElementById('summary-specialty-block');
        block.classList.remove('border-dashed');
        block.classList.add('border-solid', 'border-primary/30', 'bg-primary-fixed/20');
        block.style.borderColor = 'rgba(0,57,57,0.25)';
        block.style.background = 'rgba(173,238,237,0.15)';

        document.getElementById('summary-specialty-icon').textContent = icon;
        document.getElementById('summary-specialty-icon').style.color = '#003939';
        document.getElementById('summary-specialty-text').textContent = name;
        document.getElementById('summary-specialty-text').style.color = '#003939';
        document.getElementById('summary-specialty-text').style.fontWeight = '600';

        checkEnableNext();
    }

    function updateCondition(val) {
        conditionText = val.trim();
        const el = document.getElementById('summary-condition-text');
        if (conditionText) {
            el.textContent = conditionText.length > 60 ? conditionText.substring(0, 60) + '...' : conditionText;
            el.style.color = '#181c1d';
        } else {
            el.textContent = 'Chưa nhập mô tả';
            el.style.color = '';
        }
        checkEnableNext();
    }

    function checkEnableNext() {
        const btn = document.getElementById('next-btn');
        const hint = document.getElementById('next-hint');
        if (selectedSpecialty) {
            btn.disabled = false;
            hint.textContent = 'Nhấn "Tiếp theo" để chọn bác sĩ và thời gian';
        } else {
            btn.disabled = true;
            hint.textContent = 'Chọn chuyên khoa để tiếp tục';
        }
    }

    function goToStep2() {
        if (!selectedSpecialty) return;
        const params = new URLSearchParams({
            specialty: selectedSpecialty,
            specialtyIcon: selectedSpecialtyIcon,
            condition: conditionText
        });
        window.location.href = 'booking-step2.html?' + params.toString();
    }