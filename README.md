# 🌤️ Trạm Quan Trắc Thời Tiết, Giám Sát Dữ Liệu và Cảnh Báo qua Web/App

<div align="center">

![ESP32](https://img.shields.io/badge/ESP32-NodeMCU%20LuaNode32-red?style=for-the-badge&logo=espressif&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Realtime%20Database-orange?style=for-the-badge&logo=firebase&logoColor=white)
![PWA](https://img.shields.io/badge/Web%20App-HTML%20%7C%20CSS%20%7C%20JS-blue?style=for-the-badge&logo=javascript&logoColor=white)
![C++](https://img.shields.io/badge/C++-Firmware-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)
![OpenSCAD](https://img.shields.io/badge/3D%20Case-OpenSCAD-yellow?style=for-the-badge)

**Đồ án 1 — Hệ thống IoT thu thập thông số môi trường, hiển thị tại chỗ trên OLED, đồng bộ đám mây Firebase Realtime Database và giám sát, điều khiển, cảnh báo từ xa qua Web App.**

[🌐 Web Dashboard](#-web-dashboard) · [🔌 Phần Cứng & Vỏ 3D](#-thiết-kế-phần-cứng--vỏ-hộp-3d) · [⚙️ Thuật Toán Firmware](#️-kiến-trúc-firmware--thuật-toán-xử-lý) · [🚀 Cài Đặt](#-cài-đặt) · [👥 Thông Tin Thực Hiện](#-thông-tin-thực-hiện)

</div>

---

## 📖 Giới Thiệu

**Thiết kế trạm quan trắc thời tiết, giám sát dữ liệu và cảnh báo qua Web/App** là đồ án xây dựng một giải pháp giám sát môi trường nhỏ gọn, chi phí thấp và dễ triển khai trên nền tảng IoT. Hệ thống gồm hai phần chính:

- **Phần cứng & Firmware ESP32**: Sử dụng vi điều khiển **ESP32 NodeMCU (LuaNode32)** làm khối xử lý trung tâm, giao tiếp với 4 mô-đun cảm biến (`BME280`, `BH1750FVI`, `MKE-S12`, `MKE-S08 / MQ-135`), hiển thị 6 thông số môi trường tại chỗ trên màn hình OLED SSD1306, cảnh báo bằng còi/LED và đồng bộ dữ liệu hai chiều với Firebase Realtime Database dưới dạng JSON.
- **Giao diện Web App (PWA)**: Xây dựng bằng HTML, CSS và JavaScript kết nối trực tiếp Firebase để hiển thị số liệu thời gian thực, vẽ biểu đồ biến thiên, nhận cảnh báo vượt ngưỡng, điều khiển thiết bị từ xa và xem dự báo thời tiết 7 ngày.

Đồ án được thực hiện tại **Khoa Điện – Điện tử, Trường Đại học Công nghệ và Kỹ thuật TP.HCM (HCMUTE)**.

---

## ✨ Tính Năng Nổi Bật

### 🔬 Quan Trắc Môi Trường (6 Thông Số / 4 Cảm Biến)
| Thông Số | Cảm Biến | Chuẩn Giao Tiếp | Dải Đo / Ghi Chú | Đơn Vị |
|----------|----------|-----------------|------------------|--------|
| Nhiệt độ | BME280 | I2C (`0x76`) | -40 đến +85 °C (±1 °C; ±0.5 °C ở 25 °C) | °C |
| Độ ẩm | BME280 | I2C (`0x76`) | 0 – 100% RH (±3% RH) | % RH |
| Áp suất khí quyển | BME280 | I2C (`0x76`) | 300 – 1100 hPa (±1 hPa) | hPa |
| Cường độ ánh sáng | BH1750FVI | I2C (`0x23`) | ~0.0004 – 121,557 Lux (tự chỉnh thanh ghi `MTreg`) | Lux |
| Chất lượng không khí (CO₂) | MKE-S08 (MQ-135) | Analog (`ADC1`) | Quy đổi nồng độ CO₂ từ tỷ số `Rs/R0` | ppm |
| Lượng mưa | MKE-S12 | Analog (`ADC1`) | Quy đổi mức ẩm bề mặt đầu dò sang `0 – 100%` | % |

### 📊 Web Dashboard
- **Giám sát thời gian thực** từ Firebase Realtime Database qua listener `on('value')`, cập nhật DOM tức thì không cần tải lại trang.
- **Biểu đồ tương tác (Chart.js)**: Biểu đồ cột lượng mưa, biểu đồ đường cường độ ánh sáng, biểu đồ tròn (gauge) nhiệt độ.
- **Cảnh báo trực quan**: Tự động hiển thị trạng thái mưa / mưa to và cảnh báo ô nhiễm không khí nặng khi vượt ngưỡng.
- **Điều khiển thiết bị từ xa đồng bộ hai chiều**: Bật/tắt màn hình OLED, tắt/reset báo động mưa, bật/tắt loa.
- **Dự báo thời tiết 7 ngày** tích hợp API Open-Meteo.
- **Nền động theo thời gian & trạng thái thời tiết**, hỗ trợ cài đặt dạng **PWA** (Service Worker + Web App Manifest).

### 🎯 Tiện Ích Bổ Sung
- ⏱️ **Pomodoro Timer**: Đồng hồ đếm giờ tập trung tích hợp ngay trên Dashboard.
- 🎵 **Nhạc Lofi 24/7**: Trình phát nhạc Lofi thư giãn tích hợp sẵn.

---

## 🏗️ Kiến Trúc Hệ Thống

Phần cứng được tổ chức theo 5 khối chức năng (Nguồn 5V/3.3V, Xử lý trung tâm ESP32, Cảm biến, Hiển thị OLED, Giao tiếp Firebase & Web):

```
┌────────────────────────────────────────────────────────────────────┐
│                          KHỐI CẢM BIẾN                             │
│  BME280 (I2C 0x76) │ BH1750 (I2C 0x23) │ MQ-135 (34) │ MKE-S12 (35)│
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ I2C (3.3V) / Analog ADC1 (0–3.3V)
┌─────────────────────────────────▼──────────────────────────────────┐
│                 KHỐI XỬ LÝ TRUNG TÂM — ESP32 NodeMCU               │
│  ├─ Nguồn 5V Micro-USB (VIN cấp cảm biến Analog, AMS1117 → 3.3V)   │
│  ├─ OLED SSD1306 128×64 (I2C 0x3C) ── Hiển thị 6 thông số/cảnh báo │
│  ├─ LED Cảnh báo (GPIO 2 - onboard) ── Nhấp nháy 500ms / sáng lỗi  │
│  ├─ LED Trạng thái (GPIO 4)         ── Nhấp nháy 1s (Heartbeat)    │
│  ├─ Còi báo động (GPIO 5)           ── Cảnh báo mưa / CO₂          │
│  ├─ Nút nhấn 2 (GPIO 13 - ngắt)     ── Tắt còi cảnh báo mưa        │
│  └─ Nút nhấn 1 (GPIO 14 - ngắt)     ── Bật sáng màn hình OLED      │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ Wi-Fi 2.4 GHz (JSON, mỗi 5 giây)
┌─────────────────────────────────▼──────────────────────────────────┐
│                    FIREBASE REALTIME DATABASE                      │
│  /quan1            ── Gói JSON 6 thông số cảm biến (ESP32 → Web)   │
│  /thietbi3/Loa     ── Điều khiển Loa thủ công (Web ↔ ESP32)        │
│  /thietbi4/reset   ── Tắt / reset cảnh báo mưa (Web ↔ ESP32)       │
│  /thietbi5/manHinh ── Bật / tắt màn hình OLED (Web ↔ ESP32)        │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ Firebase JS SDK (Realtime listener)
┌─────────────────────────────────▼──────────────────────────────────┐
│                       WEB APP / PWA DASHBOARD                      │
│  ├─ Biểu đồ thời gian thực ── Chart.js (Mưa, Ánh sáng, Nhiệt độ)   │
│  ├─ Dự báo 7 ngày          ── Open-Meteo API                       │
│  ├─ Điều khiển & Cảnh báo  ── Công tắc 2 chiều & thẻ cảnh báo      │
│  └─ Tiện ích               ── Nền động, Pomodoro Timer, Lofi Radio │
└────────────────────────────────────────────────────────────────────┘
```

---

## 🔌 Thiết Kế Phần Cứng & Vỏ Hộp 3D

### Danh Mục Linh Kiện & Phân Bổ Chân
| Linh Kiện | Model | Giao Tiếp / Chân ESP32 | Nguồn Cấp | Chức Năng |
|-----------|-------|------------------------|-----------|-----------|
| Vi điều khiển | ESP32 NodeMCU (LuaNode32, ESP-WROOM-32) | — | 5V (Micro-USB, ≥ 500 mA) | Xử lý trung tâm, kết nối Wi-Fi |
| Cảm biến môi trường | BME280 | I2C (`0x76`) — SDA 21, SCL 22 | 3.3V | Đo nhiệt độ, độ ẩm, áp suất |
| Cảm biến ánh sáng | BH1750FVI | I2C (`0x23`) — SDA 21, SCL 22 | 3.3V | Đo cường độ ánh sáng (Lux) |
| Màn hình hiển thị | OLED SSD1306 (128×64) | I2C (`0x3C`) — SDA 21, SCL 22 | 3.3V | Hiển thị tại chỗ & cảnh báo |
| Cảm biến không khí | MKE-S08 (MQ-135) | Analog — GPIO 34 (`ADC1`) | 5V (`VIN`) | Đo chất lượng không khí (CO₂/ppm) |
| Cảm biến mưa | MKE-S12 (bo mạch + đầu dò) | Analog — GPIO 35 (`ADC1`) | 5V (`VIN`) | Phát hiện và ước lượng mức mưa |
| LED cảnh báo | LED tích hợp trên bo ESP32 | GPIO 2 | 3.3V | Nhấp nháy khi cảnh báo, sáng liên tục khi lỗi |
| LED trạng thái | LED đơn (+ điện trở 220 Ω) | GPIO 4 | 3.3V | Nhấp nháy 1 s xác nhận hệ thống chạy ổn định |
| Còi báo động | Buzzer (+ điện trở 1 kΩ) | GPIO 5 | 3.3V | Phát âm thanh khi có cảnh báo |
| Nút nhấn 1 | Nút bấm (+ điện trở 10 kΩ) | GPIO 14 (Ngắt cạnh xuống) | 3.3V | Đánh thức màn hình OLED |
| Nút nhấn 2 | Nút bấm (+ điện trở 10 kΩ) | GPIO 13 (Ngắt cạnh xuống) | 3.3V | Tắt còi cảnh báo mưa |

> **Lưu ý phần cứng:**
> - Các cảm biến analog (`MKE-S08`, `MKE-S12`) bắt buộc nối vào nhóm chân **ADC1 (GPIO 34, 35)** vì khối **ADC2 bị vô hiệu hóa khi ESP32 bật Wi-Fi**. Đồng thời GPIO 34, 35 là chân Input-Only (không có điện trở kéo lên nội) và chỉ nhận mức áp tối đa `3.3V`.
> - Cảm biến analog được bố trí xa anten Wi-Fi của ESP32 để hạn chế nhiễu điện từ (EMI).

### Sơ Đồ Chân (ESP32 Pinout)
```
ESP32 NodeMCU (LuaNode32)
├── VIN (5V)      → Nguồn cho MKE-S08 (MQ-135), MKE-S12
├── 3V3 (AMS1117) → Nguồn cho BME280, BH1750, OLED SSD1306
├── GPIO 2        → LED Cảnh báo (onboard)
├── GPIO 4        → LED Trạng thái / Heartbeat (qua trở 220 Ω)
├── GPIO 5        → Còi báo động Buzzer (qua trở 1 kΩ)
├── GPIO 13       → Nút nhấn 2: Tắt còi mưa (Interrupt FALLING)
├── GPIO 14       → Nút nhấn 1: Bật OLED (Interrupt FALLING)
├── GPIO 21 (SDA) → Bus I2C chung: BME280 (0x76) + BH1750 (0x23) + OLED (0x3C)
├── GPIO 22 (SCL) → Bus I2C chung: BME280 (0x76) + BH1750 (0x23) + OLED (0x3C)
├── GPIO 34       → MKE-S08 / MQ-135 (Analog IN - ADC1)
└── GPIO 35       → MKE-S12 Rain Sensor (Analog IN - ADC1)
```

### Thiết Kế Mô Hình Vỏ Hộp 3D (OpenSCAD)
Vỏ hộp bảo vệ trạm được thiết kế trên **OpenSCAD** gồm 3 khối tách rời (định hướng in 3D bằng nhựa PLA hoặc PETG):
- **Khối đáy (`day.stl`)**: Bệ đỡ có hốc bắt vít cố định bo ESP32, mặt trước khoét khe vừa khung màn hình OLED 128×64.
- **Khối thân**: Cấu trúc chớp có các khe thông gió xung quanh giúp không khí lưu thông liên tục qua BME280 và MQ-135.
- **Khối mái**: Chống nước mưa từ trên xuống, tích hợp khay giữ đầu dò cảm biến mưa MKE-S12 và lỗ tròn gắn cảm biến ánh sáng BH1750FVI.

*(Trạng thái hiện tại: mạch điện tử đang được lắp ráp và kiểm thử trên Testboard, chưa gia công PCB và chưa in vỏ hộp thực tế).*

---

## ⚙️ Kiến Trúc Firmware & Thuật Toán Xử Lý

### 1. Vòng Lặp Đa Nhiệm Không Chặn (`millis()`)
Firmware loại bỏ hoàn toàn `delay()` để không chặn sự kiện ngắt hay cảnh báo. Các tác vụ chạy theo lịch thời gian:

| Tác Vụ | Chu Kỳ | Mô Tả |
|--------|--------|-------|
| Lấy mẫu ADC MQ-135 | 5 ms | Lấy mẫu bất đồng bộ, tích lũy đủ 20 mẫu rồi tính trung bình |
| Xử lý BH1750, MKE-S12 & OLED | 2 giây | Đọc cảm biến ánh sáng, mưa và cập nhật hiển thị OLED |
| Đọc BME280 | 60 giây | Đánh thức cảm biến ở chế độ Forced mode để đo rồi ngủ |
| Đồng bộ Firebase | 5 giây | Đóng gói JSON gửi lên `/quan1` và đọc lệnh điều khiển từ Web |
| LED cảnh báo (GPIO 2) | 500 ms | Nhấp nháy khi có cảnh báo vượt ngưỡng |
| LED trạng thái (GPIO 4) | 1 giây | Nhấp nháy báo vi điều khiển đang hoạt động bình thường |

### 2. Xử Lý Tín Hiệu Cảm Biến
- **MQ-135 (`MKE-S08`)**: Lấy mẫu mỗi 5 ms, bỏ giá trị lỗi (`0` hoặc `4095`), gom đủ 20 mẫu để tính ADC trung bình rồi chuyển sang nồng độ CO₂ (`ppm`) với `ADC_MAX = 4095`, `V_REF = 3.3V`, `V_C = 5V`, `R_L = 10 kΩ`, `a = 110.47`, `b = -2.862`:
  - `V_RL = (ADC_avg / 4095) × 3.3`
  - `R_s = ((5.0 / V_RL) - 1) × 10`
  - `PPM = 110.47 × (R_s / R_0)^(-2.862)` (`R_0` hiệu chuẩn khi khởi động theo mức ngoài trời ~360–400 ppm)
- **BH1750FVI**: Lọc trung bình trượt cửa sổ `N = 5` và tự động điều chỉnh thanh ghi thời gian đo `MTreg` để mở rộng dải đo lên ~`0.0004 – 121,557 Lux`:
  - `Lux > 40,000` → `MTreg = 31` (giảm thời gian đo, tránh bão hòa)
  - `Lux < 5` → `MTreg = 254` (tăng độ nhạy trong môi trường tối)
  - Bình thường → `MTreg = 138` (mặc định)
- **MKE-S12 (Cảm biến mưa)**: Khi khởi động đo **50 mẫu** lấy mốc tham chiếu khô (ADC khoảng `2600` khi khô, giảm còn khoảng `1300` khi ngập nước). Trong lúc chạy dùng **oversampling 16 mẫu** liên tiếp (tăng độ phân giải hiệu dụng thêm 2 bit từ 12-bit lên 14-bit) kết hợp bộ lọc trung bình trượt **5 phần tử**, rồi quy đổi sang `0 – 100%`.
- **BME280**: Cấu hình ở **Forced mode** (đo mỗi 60 giây rồi tự ngủ) để giảm nhiễu tự sinh nhiệt từ bo mạch và tiết kiệm điện; tận dụng bộ lọc **IIR tích hợp sẵn trong phần cứng**.

### 3. Ngắt Phần Cứng, Màn Hình OLED & Đồng Bộ Firebase
- **Ngắt & chống dội phím**: Hai nút nhấn tại GPIO 13 và GPIO 14 cấu hình ngắt cạnh xuống; hàm ISR chỉ bật cờ trạng thái để thoát nhanh, chống dội phím **200 ms** xử lý ở vòng lặp chính.
- **Máy trạng thái OLED (Screensaver)**: Gồm 3 trạng thái `ACTIVE` (sáng) → sau **10 giây** không tương tác chuyển `DIM` (giảm sáng) → sau thêm **10 giây** chuyển `OFF` (tắt hoàn toàn và đồng bộ trạng thái về Firebase). Khi có cảnh báo khẩn cấp, OLED tự động bật sáng.
- **Đồng bộ Firebase hai chiều**: Đóng gói cả 6 thông số vào một đối tượng `FirebaseJson` duy nhất thay vì gửi 6 request lẻ; sử dụng cờ `justWroteReset` ngăn xung đột đọc phải dữ liệu cũ ngay sau khi phần cứng vừa ghi lệnh reset, và chỉ cập nhật ngoại vi khi giá trị đọc từ Web thay đổi so với trạng thái cũ.

---

## ⚠️ Phân Loại & Ngưỡng Cảnh Báo

| Thông Số / Sự Kiện | Ngưỡng | Trạng Thái / Hành Động |
|--------------------|--------|------------------------|
| Lượng mưa (`MKE-S12`) | `≤ 5%` | **Không mưa** — Tắt cảnh báo mưa, tự xóa trạng thái tắt còi nếu trước đó người dùng đã tắt |
| Lượng mưa (`MKE-S12`) | `5% < mức mưa ≤ 50%` | **Mưa phùn** — Kích hoạt cảnh báo mưa (còi hú, LED GPIO 2 nhấp nháy 500 ms, OLED hiện `CANH BAO!`, Web cập nhật cảnh báo) |
| Lượng mưa (`MKE-S12`) | `> 50%` | **Mưa to** — Gán nhãn Mưa to và kích hoạt đầy đủ cảnh báo như trên |
| Nồng độ CO₂ (`MQ-135`) | `> 5000 ppm` | **Ô nhiễm nặng** — Còi hú, LED GPIO 2 nhấp nháy 500 ms, OLED đảo màu nền cảnh báo, Web hiện cảnh báo ô nhiễm cực kỳ nghiêm trọng |
| Lỗi hệ thống / Mất Wi-Fi | — | LED cảnh báo (GPIO 2) **sáng liên tục** |
| OLED không tương tác | 10 s / +10 s | Sau 10 giây giảm sáng (`DIM`), sau thêm 10 giây tắt hẳn (`OFF`) |

---

## 🗄️ Cấu Trúc Dữ Liệu Firebase

```json
{
  "quan1": {
    "Anhsang": 1.35827,
    "Apsuat": 1007.91772,
    "ChatLuongkhongkhi": 134.99147,
    "Doam": 61.6875,
    "Luongmua": 0,
    "Nhietdo": 31.79
  },
  "thietbi3": {
    "Loa": 0
  },
  "thietbi4": {
    "reset": 0
  },
  "thietbi5": {
    "manHinh": 0
  }
}
```

---

## 📁 Cấu Trúc Thư Mục

```
Tram_Quan_Trac_Thoi_Tiet/
├── README.md                   # Tài liệu dự án
├── tonghop_firebase.ino        # Firmware ESP32 (C++)
└── web_app/                    # Progressive Web Application
    ├── index.html              # Giao diện chính Dashboard
    ├── app.js                  # Logic JS & tích hợp Firebase / Chart.js / Open-Meteo
    ├── style.css               # CSS giao diện Glassmorphism
    ├── manifest.json           # PWA Manifest
    ├── service-worker.js       # PWA Offline Caching
    ├── icon-192.svg            # Icon PWA 192x192
    ├── icon-512.svg            # Icon PWA 512x512
    └── assets/                 # Biểu tượng SVG và hình nền động theo thời gian/thời tiết
```

---

## 🌐 Web Dashboard

Giao diện Web App được thiết kế theo phong cách **Glassmorphism**, không dùng framework nặng:
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Biểu đồ**: Chart.js (cột lượng mưa, đường ánh sáng, vòng đo nhiệt độ)
- **Dữ liệu & Điều khiển**: Firebase Realtime Database JS SDK (`firebase.initializeApp`, `quan1Ref.on('value', ...)`)
- **Dự báo thời tiết**: Open-Meteo API (7 ngày tới)
- **PWA**: Service Worker + Web App Manifest

---

## 🚀 Cài Đặt

### 1. Nạp Firmware cho ESP32

#### Yêu cầu
- Arduino IDE (hoặc PlatformIO)
- ESP32 Board Support Package

#### Thư viện cần cài (Arduino Library Manager)
```text
- Adafruit BME280 Library
- BH1750
- Adafruit SSD1306
- Adafruit GFX Library
- Firebase ESP32 Client (FirebaseESP32)
- WiFi (có sẵn trong gói ESP32)
```

#### Cấu hình Wi-Fi & Firebase
Mở file `tonghop_firebase.ino` và điền thông tin tương ứng:

```cpp
// WiFi Configuration
#define WIFI_SSID     "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// Firebase Configuration
#define FIREBASE_HOST "tram-quan-trac-thoi-tiet-796e4-default-rtdb.firebaseio.com"
#define FIREBASE_AUTH "YOUR_FIREBASE_DATABASE_SECRET"
```

#### Nạp chương trình
1. Cấp nguồn và kết nối ESP32 với máy tính qua cổng Micro-USB.
2. Chọn Board: **ESP32 Dev Module** (hoặc **NodeMCU-32S**) và đúng cổng COM.
3. Nhấn **Upload**.

---

### 2. Triển Khai Web App

#### Chạy cục bộ
```bash
git clone https://github.com/voducthinh00-commits/Tram_Quan_Trac_Thoi_Tiet.git
# Mở thư mục web_app/ bằng Live Server hoặc mở trực tiếp web_app/index.html trên trình duyệt
```

#### Deploy lên GitHub Pages
1. Fork repository này.
2. Vào **Settings → Pages** → chọn **Deploy from a branch**.
3. Chọn Branch `main`, thư mục `/web_app`.
4. Truy cập tại `https://<username>.github.io/Tram_Quan_Trac_Thoi_Tiet`.

---

## 🧪 Kết Quả Thử Nghiệm, Hạn Chế & Hướng Phát Triển

### Kết Quả Kiểm Thử
- **Độ chính xác cảm biến**: Số liệu nhiệt độ, độ ẩm và áp suất từ BME280 (ví dụ: `31 °C`, `65%`, `1008 hPa`) khớp tốt khi đối chiếu với dữ liệu thời tiết thực tế từ MSN Weather (`31 °C`, `72%`, `1008 mb`).
- **Cảnh báo mưa**: Nhỏ nước lên đầu dò MKE-S12 vượt ngưỡng `5%` → kích hoạt còi, nhấp nháy LED GPIO 2, chuyển OLED sang chế độ `CANH BAO!` và cập nhật cảnh báo tức thì lên Web.
- **Cảnh báo CO₂**: Giả lập tăng tham số `R0` để giá trị vượt `5000 ppm` → OLED đảo màu nền cảnh báo, còi hú, LED nhấp nháy và Web hiển thị cảnh báo ô nhiễm không khí nặng.
- **Đồng bộ hai chiều & tiết kiệm điện**: Nhấn nút tắt còi trên mạch cập nhật đồng bộ công tắc trên Web; bật OLED từ Web đánh thức màn hình và tự trở về tắt sau chu kỳ `10s DIM + 10s OFF`.

### Điểm Còn Hạn Chế
- Phần cứng mới lắp thử nghiệm trên Testboard, chưa gia công PCB, chưa in vỏ hộp thực tế và chưa kiểm định chuẩn chống nước/chống bụi.
- Phụ thuộc vùng phủ sóng Wi-Fi 2.4 GHz và nguồn điện 5V DC cố định.
- Cảm biến MQ-135 cần thời gian làm nóng để nhiệt trở ổn định và có sai số lớn hơn thiết bị công nghiệp.

### Hướng Phát Triển
- Chuyển đổi mạch Testboard sang **PCB hoàn chỉnh** và in 3D vỏ hộp bằng nhựa chịu nhiệt (PLA/PETG).
- Tích hợp **pin Lithium-ion và tấm pin năng lượng mặt trời** để vận hành độc lập ngoài trời.
- Mở rộng kết nối tầm xa bằng **LoRa/LoRaWAN** hoặc **4G/LTE**.
- Khai thác dữ liệu lịch sử trên Firebase để huấn luyện mô hình **Machine Learning / Deep Learning** dự báo thời tiết cục bộ.

---

## 🛠️ Công Nghệ Sử Dụng

| Thành Phần | Công Nghệ |
|------------|-----------|
| Phần cứng & Firmware | ESP32 NodeMCU (C++ / Arduino), Ngắt phần cứng, `millis()` non-blocking |
| Cơ khí 3D | OpenSCAD (`.stl`) |
| Cloud Backend | Firebase Realtime Database (JSON) |
| Frontend | HTML5, CSS3 (Glassmorphism), JavaScript (ES6+), Chart.js |
| Dự báo thời tiết | Open-Meteo API |
| PWA | Service Worker, Web App Manifest |
| Giao tiếp | I2C, Analog ADC (12-bit, oversampling 14-bit), Wi-Fi 2.4 GHz |

---

## 👥 Thông Tin Thực Hiện

| Hạng Mục | Chi Tiết |
|----------|----------|
| **Đề tài** | Đồ án 1: Thiết kế trạm quan trắc thời tiết, giám sát dữ liệu và cảnh báo qua Web/App |
| **Sinh viên thực hiện** | **Võ Đức Thịnh** — MSSV: `23161197` ([@voducthinh00-commits](https://github.com/voducthinh00-commits)) |
| **Giảng viên hướng dẫn** | **TS. Vũ Chí Cường** |
| **Đơn vị** | Khoa Điện – Điện tử, **Trường Đại học Công nghệ và Kỹ thuật TP.HCM (HCMUTE)** |
| **Thời gian** | Tháng 7, năm 2026 |

---

## 📄 Giấy Phép

Dự án được phát triển phục vụ mục đích học tập và nghiên cứu tại HCMUTE.
