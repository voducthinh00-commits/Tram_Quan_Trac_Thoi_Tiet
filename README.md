# 🌤️ Trạm Quan Trắc Thời Tiết Thông Minh

<div align="center">

![ESP32](https://img.shields.io/badge/ESP32-Microcontroller-red?style=for-the-badge&logo=espressif&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Realtime%20Database-orange?style=for-the-badge&logo=firebase&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Progressive%20Web%20App-blue?style=for-the-badge&logo=pwa&logoColor=white)
![C++](https://img.shields.io/badge/C++-Firmware-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)

**Hệ thống IoT quan trắc thời tiết và môi trường theo thời gian thực, được xây dựng trên nền tảng ESP32 + Firebase + Progressive Web App.**

[🌐 Web Dashboard](#-web-dashboard) · [🔌 Phần Cứng](#-phần-cứng) · [🚀 Cài Đặt](#-cài-đặt) · [👥 Thành Viên](#-thành-viên)

</div>

---

## 📖 Giới Thiệu

**Trạm Quan Trắc Thời Tiết Thông Minh** là một hệ thống IoT hoàn chỉnh cho phép đo lường, hiển thị và giám sát các thông số môi trường theo thời gian thực. Hệ thống bao gồm:

- **Firmware ESP32**: Thu thập dữ liệu từ các cảm biến, cảnh báo qua OLED/LED/Buzzer và đồng bộ lên đám mây Firebase.
- **Web App (PWA)**: Dashboard trực quan cho phép xem dữ liệu thời gian thực, điều khiển thiết bị từ xa và dự báo thời tiết 7 ngày.

Dự án được phát triển tại **Trường Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh (HCMUTE)**.

---

## ✨ Tính Năng Nổi Bật

### 🔬 Quan Trắc Môi Trường
| Thông Số | Cảm Biến | Đơn Vị |
|----------|----------|---------|
| Nhiệt độ | BME280 | °C |
| Độ ẩm | BME280 | % |
| Áp suất khí quyển | BME280 | hPa |
| Cường độ ánh sáng | BH1750 | Lux |
| Chất lượng không khí (CO₂) | MQ135 | PPM |
| Lượng mưa | MKS-12 | % |

### 📊 Web Dashboard
- **Hiển thị dữ liệu thời gian thực** từ Firebase Realtime Database
- **Biểu đồ tương tác** (Chart.js): Lượng mưa (Bar), Ánh sáng (Line), Nhiệt độ (Gauge Doughnut)
- **Dự báo thời tiết 7 ngày** tích hợp API Open-Meteo
- **Nền động theo thời gian thực**: Thay đổi theo giờ trong ngày (bình minh, sáng sớm, buổi sáng, trưa, chiều, hoàng hôn, đêm)
- **Điều khiển thiết bị từ xa**: Bật/tắt OLED, Loa, Reset cảnh báo
- **Hỗ trợ PWA**: Cài đặt như ứng dụng native, hoạt động offline

### 🎯 Tính Năng Bổ Sung
- ⏱️ **Pomodoro Timer**: Đồng hồ học tập với tùy chỉnh thời gian tập trung/nghỉ
- 🎵 **Lofi Radio Player**: Phát nhạc Lofi 24/7 tích hợp sẵn

---

## 🏗️ Kiến Trúc Hệ Thống

```
┌─────────────────────────────────────────────────────────────┐
│                      SENSOR LAYER                           │
│  BME280 │ BH1750 │ MQ135 (Pin 34) │ MKS-12 (Pin 35)         │
└────────────────────────┬────────────────────────────────────┘
                         │ I2C / Analog ADC
┌────────────────────────▼────────────────────────────────────┐
│                   ESP32 FIRMWARE                            │
│  ├─ OLED SSD1306 (I2C 0x3C) ── Hiển thị thông số            │
│  ├─ LED Alarm (GPIO 2)      ── Cảnh báo ngưỡng              │
│  ├─ LED Heartbeat (GPIO 4)  ── Nhịp tim hệ thống            │
│  ├─ Buzzer (GPIO 5)         ── Còi cảnh báo                 │
│  ├─ Button Tắt còi (GPIO 13) ── Ngắt phần cứng              │
│  └─ Button Bật OLED (GPIO 14) ── Ngắt phần cứng             │
└────────────────────────┬────────────────────────────────────┘
                         │ WiFi (JSON, mỗi 5 giây)
┌────────────────────────▼────────────────────────────────────┐
│              FIREBASE REALTIME DATABASE                     │
│  /quan1          ── Telemetry data (đọc)                    │
│  /thietbi3/loa   ── Điều khiển Loa (ghi)                    │
│  /thietbi4/reset ── Reset cảnh báo (ghi)                    │
│  /thietbi5/manhinh ── Điều khiển OLED (ghi)                 │
└────────────────────────┬────────────────────────────────────┘
                         │ Firebase JS SDK
┌────────────────────────▼────────────────────────────────────┐
│              WEB APP / PWA DASHBOARD                        │
│  ├─ Real-time Charts   ── Chart.js                          │
│  ├─ Weather Forecast   ── Open-Meteo API                    │
│  ├─ Remote Control     ── Toggle switches                   │
│  ├─ Dynamic Backgrounds ── Time-based themes                │
│  ├─ Pomodoro Timer     ── Study tool                        │
│  └─ Lofi Radio Player  ── Relaxation tool                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 Cấu Trúc Thư Mục

```
Tram_Quan_Trac_Thoi_Tiet/
├── README.md                   # Tài liệu dự án
├── tonghop_firebase.ino        # Firmware ESP32 (C++)
└── web_app/                    # Progressive Web Application
    ├── index.html              # Giao diện chính Dashboard
    ├── app.js                  # Logic JS & Firebase Integration
    ├── style.css               # CSS - Glassmorphism UI
    ├── manifest.json           # PWA Manifest
    ├── service-worker.js       # PWA Offline Caching
    ├── icon-192.svg            # Icon PWA 192x192
    ├── icon-512.svg            # Icon PWA 512x512
    └── assets/
        ├── alarm.svg           # Icon cảnh báo
        ├── bell.svg            # Icon chuông
        ├── oled.svg            # Icon màn hình
        ├── rain.svg            # Icon mưa
        ├── speaker.svg         # Icon loa
        ├── sun.svg             # Icon mặt trời
        ├── temp.svg            # Icon nhiệt độ
        ├── bg_sunny.png        # Nền trời nắng
        ├── bg_cloudy.png       # Nền trời mây
        ├── bg_rainy.png        # Nền trời mưa
        ├── bg_stormy.png       # Nền bão
        ├── bg_time_dawn.png    # Nền bình minh
        ├── bg_time_early_morning.png  # Nền sáng sớm
        ├── bg_time_morning.png # Nền buổi sáng
        ├── bg_time_noon.png    # Nền buổi trưa
        ├── bg_time_afternoon.png # Nền buổi chiều
        ├── bg_time_sunset.png  # Nền hoàng hôn
        └── bg_time_night.png   # Nền ban đêm
```

---

## 🔌 Phần Cứng

### Linh Kiện Cần Thiết

| Linh Kiện | Model | Kết Nối | Chức Năng |
|-----------|-------|---------|-----------|
| Vi điều khiển | ESP32 | — | Xử lý trung tâm |
| Cảm biến Nhiệt độ/Độ ẩm/Áp suất | BME280 | I2C (0x76) | Đo thông số khí hậu |
| Cảm biến Ánh sáng | BH1750 | I2C | Đo cường độ ánh sáng |
| Cảm biến Chất lượng Không khí | MQ135 | Analog (Pin 34) | Đo CO₂/PPM |
| Cảm biến Mưa | MKS-12 | Analog (Pin 35) | Đo lượng mưa |
| Màn hình OLED | SSD1306 128×64 | I2C (0x3C) | Hiển thị thông số |
| LED Cảnh báo | LED đỏ | GPIO 2 | Báo động ngưỡng |
| LED Heartbeat | LED xanh | GPIO 4 | Nhịp tim hệ thống |
| Còi báo động | Active Buzzer | GPIO 5 | Cảnh báo âm thanh |
| Nút tắt còi | Nút bấm | GPIO 13 | Ngắt còi mưa |
| Nút bật OLED | Nút bấm | GPIO 14 | Bật lại màn hình |

### Sơ Đồ Chân (ESP32 Pinout)

```
ESP32
├── GPIO 2   → LED Alarm (Cảnh báo)
├── GPIO 4   → LED Heartbeat (Nhịp tim)
├── GPIO 5   → Buzzer (Còi)
├── GPIO 13  → Button - Tắt còi mưa (INTERRUPT)
├── GPIO 14  → Button - Bật OLED (INTERRUPT)
├── GPIO 34  → MQ135 (Analog IN)
├── GPIO 35  → MKS-12 Rain Sensor (Analog IN)
├── SDA/SCL  → BME280 + BH1750 + OLED (I2C Bus)
└── WiFi     → Kết nối Internet → Firebase
```

---

## 🌐 Web Dashboard

Web App được xây dựng với công nghệ hiện đại và thiết kế **Glassmorphism**:

- **Framework**: Vanilla HTML/CSS/JavaScript (không dependency nặng)
- **UI Library**: Chart.js (biểu đồ tương tác)
- **Backend**: Firebase Realtime Database
- **APIs**: Open-Meteo (dự báo thời tiết)
- **PWA**: Service Worker + Web App Manifest

---

## 🚀 Cài Đặt

### 1. Cài Đặt Firmware ESP32

#### Yêu cầu
- Arduino IDE (hoặc PlatformIO)
- ESP32 Board Support Package

#### Thư Viện Cần Cài
Cài đặt các thư viện sau trong Arduino IDE (**Tools → Manage Libraries**):

```
- Adafruit BME280 Library
- BH1750
- MQUnifiedsensor
- Adafruit SSD1306
- Adafruit GFX Library
- Firebase ESP32 Client (hoặc FirebaseESP32)
- WiFi (đã có sẵn với ESP32 board)
```

#### Cấu Hình WiFi & Firebase
Mở file `tonghop_firebase.ino` và chỉnh sửa:

```cpp
// WiFi Configuration
#define WIFI_SSID     "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// Firebase Configuration
#define FIREBASE_HOST "tram-quan-trac-thoi-tiet-796e4-default-rtdb.firebaseio.com"
#define FIREBASE_AUTH "YOUR_FIREBASE_DATABASE_SECRET"
```

#### Nạp Code
1. Kết nối ESP32 với máy tính qua USB
2. Chọn Board: **ESP32 Dev Module**
3. Chọn đúng cổng COM
4. Nhấn **Upload** ✓

---

### 2. Triển Khai Web App

#### Cách nhanh nhất: Mở trực tiếp
```bash
# Clone repository
git clone https://github.com/voducthinh00-commits/Tram_Quan_Trac_Thoi_Tiet.git

# Mở file index.html bằng trình duyệt
# (Khuyến nghị dùng Live Server hoặc deploy lên hosting)
```

#### Deploy lên GitHub Pages (Khuyến nghị)
1. Fork repository này
2. Vào **Settings → Pages**
3. Chọn Source: **Deploy from a branch**
4. Chọn Branch: `main` → Folder: `/web_app`
5. Truy cập: `https://[username].github.io/Tram_Quan_Trac_Thoi_Tiet`

#### Cài như PWA (Progressive Web App)
Truy cập web dashboard trên trình duyệt, nhấn vào biểu tượng **"Cài đặt ứng dụng"** (Install) để cài lên thiết bị như ứng dụng native.

---

## ⚠️ Ngưỡng Cảnh Báo

| Thông Số | Ngưỡng | Hành Động |
|----------|--------|-----------|
| Mưa to | ≥ mức "Mưa to" | Còi hú + LED nhấp nháy |
| CO₂ cao | Vượt ngưỡng PPM | Còi hú + LED nhấp nháy |
| Lỗi hệ thống | — | LED sáng liên tục |
| Màn hình idle | Timeout | OLED tự tắt (screensaver) |

---

## 🛠️ Công Nghệ Sử Dụng

| Thành Phần | Công Nghệ |
|------------|-----------|
| Firmware | C++ (Arduino/ESP32) |
| Cloud Backend | Firebase Realtime Database |
| Frontend | HTML5 + CSS3 + JavaScript (ES6+) |
| Biểu đồ | Chart.js |
| Dự báo thời tiết | Open-Meteo API (miễn phí) |
| PWA | Service Worker + Web App Manifest |
| UI Style | Glassmorphism |
| Giao tiếp cảm biến | I2C, Analog ADC |
| Kết nối | WiFi (HTTP REST to Firebase) |

---

## 👥 Thành Viên

<table>
  <tr>
    <td align="center">
      <b>Võ Đức Thịnh</b><br/>
      <sub>MSSV: 23161197</sub><br/>
      <a href="https://github.com/voducthinh00-commits">@voducthinh00-commits</a>
    </td>
  </tr>
</table>

**Trường Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh (HCMUTE)**

---

## 📄 Giấy Phép

Dự án được phát triển cho mục đích học tập tại HCMUTE.

---

<div align="center">

⭐ **Nếu dự án hữu ích, hãy để lại một Star nhé!** ⭐

Made with ❤️ by **Võ Đức Thịnh** & **Ngô Phạm Quốc Anh** @ HCMUTE

</div>
