// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDU3EHP3pPYAfe0LGhM8_OVCPHqEwNscJc",
    authDomain: "tram-quan-trac-thoi-tiet-796e4.firebaseapp.com",
    databaseURL: "https://tram-quan-trac-thoi-tiet-796e4-default-rtdb.firebaseio.com",
    projectId: "tram-quan-trac-thoi-tiet-796e4",
    storageBucket: "tram-quan-trac-thoi-tiet-796e4.firebasestorage.app",
    messagingSenderId: "455105841200",
    appId: "1:455105841200:web:5de11e726fa3c0619f85f5"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// DOM Elements
const elRain = document.getElementById('val-rain');
const elLight = document.getElementById('val-light');
const elTemp = document.getElementById('val-temp');

const elHum = document.getElementById('val-hum');
const elPres = document.getElementById('val-pres');
const elAir = document.getElementById('val-air');

const switchScreen = document.getElementById('switch-screen');
const textScreen = document.getElementById('screen-text');
const iconScreen = document.getElementById('icon-screen');

const switchReset = document.getElementById('switch-reset');
const textReset = document.getElementById('reset-text');
const iconReset = document.getElementById('icon-reset');

const switchLoa = document.getElementById('switch-loa');
const textLoa = document.getElementById('loa-text');
const iconLoa = document.getElementById('icon-loa');

// Firebase References
const quan1Ref = db.ref('quan1');
const loaRef = db.ref('thietbi3/loa');
const manHinhRef = db.ref('thietbi5/manhinh');
const resetRef = db.ref('thietbi4/reset');

// --- Real-time Clock ---
function updateClock() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('vi-VN', { hour12: false });
    document.getElementById('clock').textContent = timeString;
}
setInterval(updateClock, 1000);
updateClock();

// --- Chart History Data ---
const maxDataPoints = 10;
let timeLabels = Array(maxDataPoints).fill('');
let rainData = Array(maxDataPoints).fill(0);
let lightData = Array(maxDataPoints).fill(0);

// --- Firebase Listeners ---
quan1Ref.on('value', (snapshot) => {
    const data = snapshot.val();
    if (data) {
        if(elRain) elRain.textContent = data.Luongmua || 0;
        if(elLight) elLight.textContent = Math.round(data.Anhsang || 0);
        if(elTemp) elTemp.textContent = Math.round(data.Nhietdo || 0);
        if(elHum) elHum.textContent = Math.round(data.Doam || 0);
        if(elPres) elPres.textContent = Math.round(data.Apsuat || 0);
        if(elAir) elAir.textContent = Math.round(data.Chatluongkhongkhi || 0);

        // Cập nhật thẻ Hero
        updateWeatherHero(data.Luongmua || 0, data.Nhietdo || 0, data.Chatluongkhongkhi || 0, data.Anhsang || 0);

        // Update Charts History
        const now = new Date();
        const timeStr = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
        
        timeLabels.push(timeStr);
        timeLabels.shift();

        rainData.push(data.Luongmua || 0);
        rainData.shift();

        lightData.push(data.Anhsang || 0);
        lightData.shift();

        // BUG FIX: cập nhật mảng lịch sử cho modal chart (trước đây bị bỏ sót)
        humData.push(Math.round(data.Doam || 0));
        humData.shift();
        presData.push(Math.round(data.Apsuat || 0));
        presData.shift();
        airData.push(Math.round(data.Chatluongkhongkhi || 0));
        airData.shift();

        if (window.rainChartInst) {
            window.rainChartInst.update();
        }
        if (window.lightChartInst) {
            window.lightChartInst.update();
        }
        if (window.tempChartInst) {
            let temp = data.Nhietdo || 0;
            let maxTemp = 50;
            if (temp > maxTemp) temp = maxTemp;
            window.tempChartInst.data.datasets[0].data = [temp, maxTemp - temp];
            window.tempChartInst.update();
        }
        // Cập nhật modal chart nếu đang mở
        updateModalChart();
    }
});

// Update UI based on Firebase state
loaRef.on('value', (snapshot) => {
    const val = snapshot.val();
    if (val === 1) {
        if(switchLoa) switchLoa.checked = true;
        if(textLoa) textLoa.textContent = "BẬT";
        if(iconLoa) iconLoa.classList.add('active-loa');
    } else {
        if(switchLoa) switchLoa.checked = false;
        if(textLoa) textLoa.textContent = "TẮT";
        if(iconLoa) iconLoa.classList.remove('active-loa');
    }
});

manHinhRef.on('value', (snapshot) => {
    const val = snapshot.val();
    if (val === 1) {
        if(switchScreen) switchScreen.checked = true;
        if(textScreen) textScreen.textContent = "BẬT";
        if(iconScreen) iconScreen.classList.add('active-screen');
    } else {
        if(switchScreen) switchScreen.checked = false;
        if(textScreen) textScreen.textContent = "TẮT";
        if(iconScreen) iconScreen.classList.remove('active-screen');
    }
});

resetRef.on('value', (snapshot) => {
    const val = snapshot.val();
    // reset=0: báo động bình thường (chưa tắt tiếng) → switch BẬT
    // reset=1: người dùng đã tắt tiếng báo động mưa    → switch TẮT
    if (val === 0 || val === null) {
        if(switchReset) switchReset.checked = true;
        if(textReset) textReset.textContent = "BẬT";
        if(iconReset) iconReset.classList.add('active-reset');
    } else {
        if(switchReset) switchReset.checked = false;
        if(textReset) textReset.textContent = "TẮT TIẾNG";
        if(iconReset) iconReset.classList.remove('active-reset');
    }
});

// --- Toast Notification System ---
function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${message}</span>`;
    container.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Remove after 3s
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- Debounce Utility ---
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

// --- Control Event Listeners (with Debounce & Toast) ---
const handleWakeScreen = debounce((isChecked) => {
    manHinhRef.set(isChecked ? 1 : 0).then(() => showToast(isChecked ? 'Đã bật màn hình OLED.' : 'Đã tắt màn hình OLED.'));
}, 300);

const handleResetAlarm = debounce((isChecked) => {
    // Switch BẬT (checked=true)  → reset=0: báo động hoạt động bình thường
    // Switch TẮT (checked=false) → reset=1: tắt tiếng chuông báo mưa
    resetRef.set(isChecked ? 0 : 1).then(() => showToast(isChecked ? 'Đã bật lại báo động mưa.' : 'Đã tắt tiếng báo động mưa.'));
}, 300);

const handleLoaToggle = debounce((isChecked) => {
    loaRef.set(isChecked ? 1 : 0)
        .then(() => showToast(isChecked ? 'Đã bật loa cảnh báo.' : 'Đã tắt loa cảnh báo.'));
}, 300);

if(switchScreen) switchScreen.addEventListener('change', (e) => {
    handleWakeScreen(e.target.checked);
});

if(switchReset) switchReset.addEventListener('change', (e) => {
    handleResetAlarm(e.target.checked);
});

if(switchLoa) switchLoa.addEventListener('change', (e) => {
    handleLoaToggle(e.target.checked);
});

// --- Chart.js Initialization ---
Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = "'Outfit', sans-serif";

// 1. Rain Bar Chart
const ctxRain = document.getElementById('rainChart').getContext('2d');
let gradientRain = ctxRain.createLinearGradient(0, 0, 0, 400);
gradientRain.addColorStop(0, 'rgba(0, 240, 255, 0.8)');
gradientRain.addColorStop(1, 'rgba(0, 240, 255, 0.1)');

window.rainChartInst = new Chart(ctxRain, {
    type: 'bar',
    data: {
        labels: timeLabels,
        datasets: [{
            label: 'Lượng Mưa (mm)',
            data: rainData,
            backgroundColor: gradientRain,
            borderRadius: 6,
            borderWidth: 0
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            y: { 
                beginAtZero: true, 
                max: 100,
                grid: { color: 'rgba(255,255,255,0.05)' }
            },
            x: {
                grid: { display: false }
            }
        },
        animation: { duration: 400 }
    }
});

// 2. Light Line Chart
const ctxLight = document.getElementById('lightChart').getContext('2d');
let gradientLight = ctxLight.createLinearGradient(0, 0, 0, 400);
gradientLight.addColorStop(0, 'rgba(245, 158, 11, 0.4)');
gradientLight.addColorStop(1, 'rgba(245, 158, 11, 0)');

window.lightChartInst = new Chart(ctxLight, {
    type: 'line',
    data: {
        labels: timeLabels,
        datasets: [{
            label: 'Ánh Sáng (Lux)',
            data: lightData,
            borderColor: '#f59e0b',
            backgroundColor: gradientLight,
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#0b1121',
            pointBorderColor: '#f59e0b',
            pointBorderWidth: 2
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            y: { 
                beginAtZero: true, 
                grid: { color: 'rgba(255,255,255,0.05)' }
            },
            x: {
                grid: { display: false }
            }
        },
        animation: { duration: 400 }
    }
});

// 3. Temp Gauge Chart (Doughnut)
const ctxTemp = document.getElementById('tempChart').getContext('2d');
window.tempChartInst = new Chart(ctxTemp, {
    type: 'doughnut',
    data: {
        labels: ['Nhiệt Độ', 'Trống'],
        datasets: [{
            data: [0, 50],
            backgroundColor: ['#8b5cf6', 'rgba(255,255,255,0.05)'],
            borderWidth: 0,
            hoverOffset: 0
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        circumference: 180,
        rotation: 270,
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: function(context) {
                        if (context.dataIndex === 1) return '';
                        return context.raw + ' °C';
                    }
                }
            }
        },
        cutout: '80%',
        animation: { duration: 400 }
    }
});

// --- Secondary Sensors Modal & History ---
let humData = Array(maxDataPoints).fill(0);
let presData = Array(maxDataPoints).fill(0);
let airData = Array(maxDataPoints).fill(0);

const modal = document.getElementById('sensor-modal');
const modalClose = document.getElementById('modal-close');
const modalTitle = document.getElementById('modal-title');
const ctxModal = document.getElementById('modalChart').getContext('2d');
let currentModalSensor = ''; // 'hum', 'pres', 'air'

// DOM Events for Modal
document.getElementById('btn-hum-modal').addEventListener('click', () => openModal('hum', 'Độ ẩm (%)', '#00f0ff'));
document.getElementById('btn-pres-modal').addEventListener('click', () => openModal('pres', 'Áp suất (hPa)', '#8b5cf6'));
document.getElementById('btn-air-modal').addEventListener('click', () => openModal('air', 'Khí CO2 (ppm)', '#f59e0b'));

modalClose.addEventListener('click', () => modal.style.display = 'none');
window.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
});

function openModal(sensorType, title, color) {
    currentModalSensor = sensorType;
    modalTitle.textContent = 'Biểu đồ ' + title;
    modal.style.display = 'flex';
    updateModalChart();
}

function updateModalChart() {
    // BUG FIX: display ban đầu là '' (empty string), không phải 'none'
    if (!modal || modal.style.display === 'none' || modal.style.display === '') return;

    let dataToUse = [];
    let colorToUse = '#fff';

    if (currentModalSensor === 'hum') { dataToUse = humData; colorToUse = '#00f0ff'; }
    if (currentModalSensor === 'pres') { dataToUse = presData; colorToUse = '#8b5cf6'; }
    if (currentModalSensor === 'air') { dataToUse = airData; colorToUse = '#f59e0b'; }

    if (window.modalChartInst) {
        window.modalChartInst.data.datasets[0].data = dataToUse;
        window.modalChartInst.data.datasets[0].borderColor = colorToUse;
        window.modalChartInst.update();
    } else {
        window.modalChartInst = new Chart(ctxModal, {
            type: 'line',
            data: {
                labels: timeLabels,
                datasets: [{
                    label: modalTitle.textContent,
                    data: dataToUse,
                    borderColor: colorToUse,
                    tension: 0.4,
                    fill: false,
                    pointBackgroundColor: '#0b1121',
                    pointBorderColor: colorToUse
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { grid: { display: false } }
                },
                animation: { duration: 400 }
            }
        });
    }
}


// =============================================
// OPEN-METEO API & THỜI TIẾT DỰ BÁO
// =============================================
const DAYS_SHORT = ['CN','T2','T3','T4','T5','T6','T7'];
const TIME_BG_IMAGES = {
    dawn: 'assets/bg_time_dawn.png',
    early_morning: 'assets/bg_time_early_morning.png',
    morning: 'assets/bg_time_morning.png',
    noon: 'assets/bg_time_noon.png',
    afternoon: 'assets/bg_time_afternoon.png',
    sunset: 'assets/bg_time_sunset.png',
    night: 'assets/bg_time_night.png'
};

function getTimeOfDay(hour) {
    if (hour >= 5 && hour < 7) return 'dawn';
    if (hour >= 7 && hour < 9) return 'early_morning';
    if (hour >= 9 && hour < 11) return 'morning';
    if (hour >= 11 && hour < 14) return 'noon';
    if (hour >= 14 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 19) return 'sunset';
    return 'night';
}

function wmoToEmoji(code) {
    if ([0,1].includes(code)) return '☀️';
    if ([2,3].includes(code)) return '⛅';
    if ([45,48].includes(code)) return '🌫️';
    if ([51,53,55].includes(code)) return '🌦️';
    if ([61,63,80,81].includes(code)) return '🌧️';
    if ([65,66,67,82].includes(code)) return '🌊';
    if ([71,73,75,77,85,86].includes(code)) return '❄️';
    if ([95,96,99].includes(code)) return '⛈️';
    return '🌡️';
}

let currentTimeOfDay = '';
function updateTimeBasedBackground() {
    const now = new Date();
    const hour = now.getHours();
    const timeOfDay = getTimeOfDay(hour);

    if (timeOfDay === currentTimeOfDay) return;
    currentTimeOfDay = timeOfDay;

    const bgImg = document.getElementById('bgImg');
    if (!bgImg) return;
    bgImg.style.opacity = '0';
    setTimeout(() => {
        bgImg.src = TIME_BG_IMAGES[timeOfDay];
        bgImg.onload = () => { bgImg.style.opacity = '1'; };
    }, 600);
}

// Gọi định kỳ để check nền
setInterval(updateTimeBasedBackground, 60000);
updateTimeBasedBackground(); // Gọi ngay lần đầu

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast?latitude=10.82&longitude=106.63&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=Asia%2FHo_Chi_Minh&forecast_days=7';

async function fetchOpenMeteo() {
    try {
        const res = await fetch(OPEN_METEO_URL);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        
        // Cập nhật thẻ nguồn dữ liệu
        const badge = document.getElementById('data-source-badge');
        if (badge) {
            badge.textContent = 'Open-Meteo ✓';
            badge.style.color = '#10b981';
        }

        buildForecastFromAPI(data.daily);
        
        // Chỉ cập nhật nhiệt độ dự báo vào Hero nếu Firebase chưa có dữ liệu thật (đã xử lý trong Firebase listener)
    } catch (err) {
        console.warn('Lỗi kết nối Open-Meteo:', err);
    }
}

function buildForecastFromAPI(daily) {
    const container = document.getElementById('forecastDays');
    if (!container) return;

    const today = new Date();
    let html = '';

    for (let i = 0; i < 7; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        const dayLabel = i === 0 ? 'Hôm nay' : DAYS_SHORT[d.getDay()];
        const tMax = Math.round(daily.temperature_2m_max[i]);
        const tMin = Math.round(daily.temperature_2m_min[i]);
        const code = daily.weather_code[i];
        const emoji = wmoToEmoji(code);
        const isActive = i === 0 ? 'active' : '';

        html += `
        <div class="forecast-day ${isActive}">
            <span class="day-name">${dayLabel}</span>
            <span class="day-icon">${emoji}</span>
            <span class="day-temp">${tMax}°</span>
            <span class="day-temp-low">${tMin}°</span>
        </div>`;
    }
    container.innerHTML = html;
    buildWaveChart(daily.temperature_2m_max.slice(0, 7));
}

function buildWaveChart(temps) {
    const path = document.getElementById('wavePath');
    if (!path || temps.length < 2) return;
    const W = 700, H = 60;
    const min = Math.min(...temps) - 2;
    const max = Math.max(...temps) + 2;
    const toY = t => H - ((t - min) / (max - min)) * (H - 10) - 5;
    const toX = (i, n) => (i / (n - 1)) * W;
    
    let d = `M ${toX(0, temps.length)},${toY(temps[0])}`;
    for (let i = 1; i < temps.length; i++) {
        const x0 = toX(i-1, temps.length), y0 = toY(temps[i-1]);
        const x1 = toX(i, temps.length), y1 = toY(temps[i]);
        const cx = (x0 + x1) / 2;
        d += ` C ${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    path.setAttribute('d', d);
}

fetchOpenMeteo();
setInterval(fetchOpenMeteo, 30 * 60 * 1000);

// =============================================
// WEATHER HERO & ALARM LOGIC (Liên kết với dữ liệu Firebase)
// =============================================
function updateWeatherHero(rain, temp, air, light) {
    const heroCondition = document.getElementById('heroCondition');
    const heroDesc = document.getElementById('heroDesc');
    const heroTemp = document.getElementById('heroTemp');
    
    if (heroTemp) heroTemp.textContent = Math.round(temp);

    let condition = "Nắng đẹp";
    let desc = "với bầu trời trong xanh";
    let isAlarming = false;

    if (rain > 15 || air > 3000) {
        condition = "Cảnh báo!";
        desc = rain > 15 ? "Mưa rất lớn, nguy cơ ngập" : "Không khí cực kỳ ô nhiễm";
        isAlarming = true;
    } else if (rain > 5) {
        condition = "Trời mưa";
        desc = "lượng mưa vừa, đường trơn trượt";
    } else if (air > 1500) {
        condition = "Ô nhiễm";
        desc = "khí CO2 cao, hạn chế ra ngoài";
    } else if (light < 200) {
        condition = "Trời u ám";
        desc = "ánh sáng yếu, mây che phủ";
    } else if (temp > 35) {
        condition = "Nắng nóng";
        desc = "nhiệt độ ngoài trời rất cao";
    }

    if (heroCondition) heroCondition.textContent = condition;
    if (heroDesc) heroDesc.textContent = desc;

    // Alarm flash toggle
    document.body.classList.toggle('alarm-active', isAlarming);
}

// =============================================
// CUSTOM LOFI AUDIO PLAYER LOGIC
// =============================================
const playPauseBtn = document.getElementById('play-pause-btn');
const lofiAudio = document.getElementById('lofi-audio');
const playIcon = document.getElementById('play-icon');
const pauseIcon = document.getElementById('pause-icon');

if (playPauseBtn && lofiAudio) {
    playPauseBtn.addEventListener('click', () => {
        if (lofiAudio.paused) {
            lofiAudio.play();
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
            playPauseBtn.style.transform = 'scale(0.95)';
            setTimeout(() => playPauseBtn.style.transform = 'scale(1)', 150);
        } else {
            lofiAudio.pause();
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
        }
    });
}

// =============================================
// POMODORO TIMER LOGIC
// =============================================
let pomodoroTimer;
let pomoConfig = JSON.parse(localStorage.getItem('pomoConfig')) || { focus: 25, short: 5, long: 15 };
let pomoMode = 'focus'; // 'focus', 'short', 'long'
let pomoCycle = 1; // 1 to 4
let timeLeft = pomoConfig.focus * 60;
let isRunning = false;

const timeDisplay = document.getElementById('pomodoro-time');
const startBtn = document.getElementById('pomodoro-toggle');
const resetBtn = document.getElementById('pomodoro-reset-btn');
const modeDisplay = document.getElementById('pomo-mode');
const cycleDisplay = document.getElementById('pomo-cycle');

const settingsBtn = document.getElementById('pomo-settings-btn');
const mainView = document.getElementById('pomo-main-view');
const settingsView = document.getElementById('pomo-settings-view');
const saveBtn = document.getElementById('pomo-save-btn');
const inputFocus = document.getElementById('set-focus');
const inputShort = document.getElementById('set-short');
const inputLong = document.getElementById('set-long');

function playPomoAlarm() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playBeep = (time, freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.5);
    };
    // Play a gentle 3-beep chime
    playBeep(ctx.currentTime, 523.25); // C5
    playBeep(ctx.currentTime + 0.3, 659.25); // E5
    playBeep(ctx.currentTime + 0.6, 783.99); // G5
}

function updatePomoDisplay() {
    if (!timeDisplay) return;
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    if (modeDisplay) {
        modeDisplay.textContent = pomoMode === 'focus' ? 'Tập Trung' : (pomoMode === 'short' ? 'Nghỉ Ngắn' : 'Nghỉ Dài');
    }
    if (cycleDisplay) {
        cycleDisplay.textContent = pomoCycle;
    }
    
    // Color theme
    if (pomoMode === 'focus') {
        timeDisplay.style.textShadow = '0 0 15px rgba(0, 240, 255, 0.4)';
        timeDisplay.style.color = 'var(--text-primary)';
    } else {
        timeDisplay.style.textShadow = '0 0 15px rgba(16, 185, 129, 0.4)';
        timeDisplay.style.color = '#10b981';
    }
}

function switchPomoMode() {
    if (pomoMode === 'focus') {
        if (pomoCycle >= 4) {
            pomoMode = 'long';
            timeLeft = pomoConfig.long * 60;
            pomoCycle = 1;
        } else {
            // BUG FIX: tăng cycle TRƯỚC khi đổi mode, không phải sau
            pomoCycle++;
            pomoMode = 'short';
            timeLeft = pomoConfig.short * 60;
        }
    } else {
        // BUG FIX: trước đây kiểm tra pomoMode === 'short' SAU khi đã đổi thành 'focus'
        // → điều kiện luôn false → cycle không bao giờ tăng
        pomoMode = 'focus';
        timeLeft = pomoConfig.focus * 60;
    }
    updatePomoDisplay();
    playPomoAlarm();
    showToast(`Chuyển sang chế độ: ${pomoMode === 'focus' ? 'Tập trung.' : 'Nghỉ ngơi.'}`);
}

if (startBtn && resetBtn && timeDisplay) {
    // Initialize display with loaded config
    inputFocus.value = pomoConfig.focus;
    inputShort.value = pomoConfig.short;
    inputLong.value = pomoConfig.long;
    updatePomoDisplay();

    // Toggle Settings
    settingsBtn.addEventListener('click', () => {
        const isHidden = settingsView.style.display === 'none';
        settingsView.style.display = isHidden ? 'flex' : 'none';
        mainView.style.display = isHidden ? 'none' : 'flex';
    });

    // Save Settings
    saveBtn.addEventListener('click', () => {
        pomoConfig = {
            focus: parseInt(inputFocus.value) || 25,
            short: parseInt(inputShort.value) || 5,
            long: parseInt(inputLong.value) || 15
        };
        localStorage.setItem('pomoConfig', JSON.stringify(pomoConfig));
        
        // Reset timer with new config
        clearInterval(pomodoroTimer);
        isRunning = false;
        pomoMode = 'focus';
        pomoCycle = 1;
        timeLeft = pomoConfig.focus * 60;
        updatePomoDisplay();
        
        startBtn.textContent = 'Bắt Đầu';
        startBtn.style.background = 'rgba(16, 185, 129, 0.2)';
        startBtn.style.borderColor = 'rgba(16, 185, 129, 0.5)';
        startBtn.style.color = '#10b981';

        settingsView.style.display = 'none';
        mainView.style.display = 'flex';
        showToast('Đã lưu cấu hình Pomodoro.');
    });

    startBtn.addEventListener('click', () => {
        if (isRunning) {
            clearInterval(pomodoroTimer);
            startBtn.textContent = 'Bắt Đầu';
            startBtn.style.background = 'rgba(16, 185, 129, 0.2)';
            startBtn.style.borderColor = 'rgba(16, 185, 129, 0.5)';
            startBtn.style.color = '#10b981';
        } else {
            pomodoroTimer = setInterval(() => {
                if (timeLeft > 0) {
                    timeLeft--;
                    updatePomoDisplay();
                } else {
                    switchPomoMode();
                }
            }, 1000);
            startBtn.textContent = 'Tạm Dừng';
            startBtn.style.background = 'rgba(245, 158, 11, 0.2)';
            startBtn.style.borderColor = 'rgba(245, 158, 11, 0.5)';
            startBtn.style.color = '#f59e0b';
        }
        isRunning = !isRunning;
    });

    resetBtn.addEventListener('click', () => {
        clearInterval(pomodoroTimer);
        isRunning = false;
        pomoMode = 'focus';
        pomoCycle = 1;
        timeLeft = pomoConfig.focus * 60;
        updatePomoDisplay();
        startBtn.textContent = 'Bắt Đầu';
        startBtn.style.background = 'rgba(16, 185, 129, 0.2)';
        startBtn.style.borderColor = 'rgba(16, 185, 129, 0.5)';
        startBtn.style.color = '#10b981';
    });
}

