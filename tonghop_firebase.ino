// ==========================================
// OPTIMIZED FIRMWARE: TRẠM QUAN TRẮC THỜI TIẾT
// Features: Non-blocking ADC, Firebase JSON Payload, Debounced Interrupts
// ==========================================

#include <Adafruit_BME280.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_Sensor.h>
#include <BH1750.h>
#include <FirebaseESP32.h>
#include <WiFi.h>
#include <Wire.h>
#include <math.h>

// --- System Credentials ---
#define WIFI_SSID "Thinh"
#define WIFI_PASSWORD "darkside"
#define FIREBASE_HOST "tram-quan-trac-thoi-tiet-796e4-default-rtdb.firebaseio.com"
#define FIREBASE_AUTH "NLFuFG4xNiLz5UXc25NXsncqGQ6VCLuIRYFjcAx5D"

FirebaseData firebaseData;
FirebaseAuth auth;
FirebaseConfig config;

// --- Hardware Configurations ---
#define SEALEVELPRESSURE_HPA (1013.25)
#define MQ135_PIN 34
#define ALARM_THRESHOLD_PPM 5000.0
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define SCREEN_ADDRESS 0x3C

Adafruit_BME280 bme;
BH1750 lightMeter;
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// --- Control Pins ---
#define PIN_ALARM_LED 2   // Alert status LED (blink=alarm, solid=error, off=ok)
#define PIN_LED 4         // Heartbeat LED (auto blink = system alive)
#define PIN_LOA 5         // Buzzer
#define PIN_BTN_ALARM 13  // GPIO 13: Mute rain alarm
#define PIN_BTN_SCREEN 14 // GPIO 14: Wake OLED

// --- BME280 MTreg & Compensation ---
const byte MTREG_MIN = 31;
const byte MTREG_MAX = 254;
const byte MTREG_WINDOW = 138;
const float TEMP_OFFSET = 0.0;

// --- BH1750 Digital Filter ---
const int WINDOW_SIZE = 5;
float readings[WINDOW_SIZE];
int luxReadIndex = 0;
float luxTotal = 0;
float filteredLux = 0;

// --- MQ135 Parameters ---
const float R_0 = 1300.0;
const float V_C = 5.0;
const float V_REF = 3.3;
const float ADC_MAX = 4095.0;
const float R_L = 10.0;
const float a_CO2 = 110.47;
const float b_CO2 = -2.862;

// --- Non-blocking MQ135 Buffer ---
static int mqValidSamples = 0;
static long mqSum = 0;

// --- MKS-12 Rain Sensor ---
const int analogInPin = 35;
int valMin = 1300;
int valMax = 2600;
const int NUM_SAMPLES = 5;
int samples[NUM_SAMPLES];
int rainReadIndex = 0;
long rainTotal = 0;
int averageADC = 0;

// --- Pseudo-Multitasking Timers ---
unsigned long lastActionTime = 0;
unsigned long lastBME280Time = 0;
unsigned long lastSensorTime = 0;
unsigned long lastFirebaseTime = 0;
unsigned long lastLedBlinkTime = 0;
unsigned long lastHeartbeatTime = 0;
unsigned long lastMqSampleTime = 0;

int screenState = 0;
bool isRainAlarmReset = false;
bool ledBlinkState = false;
bool heartbeatState = false;

// --- Interrupt Flags ---
volatile bool alarmBtnFlag = false;
volatile bool screenBtnFlag = false;
bool needAlarmSync = false;
bool needRainResetSync = false;
bool needScreenSync = false;

// --- Firebase Sync Tracking ---
int lastWebLoa = -1;
int lastWebManhinh = -1;
int lastWebReset = -1;

// --- Global Sensor States ---
float temp = 0.0, hum = 0.0, pres = 0.0;
float ppm = 0.0;
int rainPercentage = 0;
String weatherState = "Khong mua";

// --- ISR (Interrupt Service Routines) ---
void IRAM_ATTR onAlarmBtn()  { alarmBtnFlag  = true; }
void IRAM_ATTR onScreenBtn() { screenBtnFlag = true; }

void setup() {
  Serial.begin(115200);
  Wire.begin();
  analogSetAttenuation(ADC_11db);

  pinMode(PIN_ALARM_LED, OUTPUT);
  pinMode(PIN_LED, OUTPUT);
  pinMode(PIN_LOA, OUTPUT);
  pinMode(PIN_BTN_ALARM, INPUT_PULLUP);
  pinMode(PIN_BTN_SCREEN, INPUT_PULLUP);

  digitalWrite(PIN_ALARM_LED, LOW);
  digitalWrite(PIN_LED, LOW);
  digitalWrite(PIN_LOA, LOW);

  attachInterrupt(digitalPinToInterrupt(PIN_BTN_ALARM),  onAlarmBtn,  FALLING);
  attachInterrupt(digitalPinToInterrupt(PIN_BTN_SCREEN), onScreenBtn, FALLING);

  // Initialize BH1750
  for (int i = 0; i < WINDOW_SIZE; i++) readings[i] = 0.0;
  if (lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE)) {
    lightMeter.setMTreg(MTREG_WINDOW);
  }

  // Initialize BME280
  if (bme.begin(0x76)) {
    bme.setSampling(Adafruit_BME280::MODE_FORCED, Adafruit_BME280::SAMPLING_X1,
                    Adafruit_BME280::SAMPLING_X1, Adafruit_BME280::SAMPLING_X1,
                    Adafruit_BME280::FILTER_OFF, Adafruit_BME280::STANDBY_MS_1000);
  }

  analogReadResolution(12);

  // Initialize MKS-12 Baseline
  long calibrationSum = 0;
  for (int i = 0; i < 50; i++) {
    calibrationSum += analogRead(analogInPin);
    delay(10);
  }
  valMax = calibrationSum / 50;
  for (int i = 0; i < NUM_SAMPLES; i++) {
    samples[i] = valMax;
    rainTotal += valMax;
  }

  // Initialize OLED
  if (display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.println(F("Khoi dong he thong..."));
    display.display();
  }

  // Initialize WiFi & Firebase
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }

  config.host = FIREBASE_HOST;
  config.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  // Reset Timers (Force immediate initial read)
  unsigned long currentMillis = millis();
  lastBME280Time = currentMillis - 60000;
  lastSensorTime = currentMillis - 2000;
  lastFirebaseTime = currentMillis - 5000;

  // Turn off screen by default
  screenState = 2;
  lastActionTime = currentMillis;
  display.ssd1306_command(SSD1306_DISPLAYOFF);
}

void loop() {
  unsigned long currentMillis = millis();

  // ==========================================
  // 1. HARDWARE INTERRUPT HANDLING (Debounced)
  // ==========================================
  static unsigned long lastAlarmBtnTime  = 0;
  static unsigned long lastScreenBtnTime = 0;

  if (alarmBtnFlag) {
    alarmBtnFlag = false;
    if (currentMillis - lastAlarmBtnTime > 200) {
      lastAlarmBtnTime = currentMillis;
      isRainAlarmReset = true;
      if (!(ppm > ALARM_THRESHOLD_PPM)) digitalWrite(PIN_LOA, LOW);
      needAlarmSync = true;
    }
  }

  if (screenBtnFlag) {
    screenBtnFlag = false;
    if (currentMillis - lastScreenBtnTime > 200) {
      lastScreenBtnTime = currentMillis;
      screenState = 0;
      lastActionTime = currentMillis;
      display.ssd1306_command(SSD1306_DISPLAYON);
      display.dim(false);
      needScreenSync = true;
    }
  }

  // ==========================================
  // 2. LED ALARM & HEARTBEAT
  // ==========================================
  // Tính _activeAlarm ở scope rộng để dùng lại trong các section khác
  bool _rainAlarm = (rainPercentage > 5);
  bool _airAlarm = (ppm > ALARM_THRESHOLD_PPM);
  bool _activeAlarm = (_rainAlarm && !isRainAlarmReset) || _airAlarm;
  bool _sysErr = (WiFi.status() != WL_CONNECTED);

  // LED cảnh báo (GPIO 2)
  if (_sysErr) {
    digitalWrite(PIN_ALARM_LED, HIGH);
  } else if (_activeAlarm) {
    if (currentMillis - lastLedBlinkTime >= 500) {
      lastLedBlinkTime = currentMillis;
      ledBlinkState = !ledBlinkState;
      digitalWrite(PIN_ALARM_LED, ledBlinkState ? HIGH : LOW);
    }
  } else {
    digitalWrite(PIN_ALARM_LED, LOW);
    ledBlinkState = false;
  }

  // LED heartbeat (GPIO 4) – tự động, không nhận lệnh Firebase
  if (currentMillis - lastHeartbeatTime >= 1000) {
    lastHeartbeatTime = currentMillis;
    heartbeatState = !heartbeatState;
    digitalWrite(PIN_LED, heartbeatState ? HIGH : LOW);
  }

  // ==========================================
  // 3. NON-BLOCKING MQ135 ADC POLLING (Every 5ms)
  // ==========================================
  if (currentMillis - lastMqSampleTime >= 5) {
    lastMqSampleTime = currentMillis;

    int val = analogRead(MQ135_PIN);
    if (val > 0 && val < ADC_MAX) {
      mqSum += val;
      mqValidSamples++;
    }

    if (mqValidSamples >= 20) {
      float averageRawADC = (float)mqSum / 20.0;
      float V_RL = (averageRawADC / ADC_MAX) * V_REF;
      float R_s = ((V_C / V_RL) - 1.0) * R_L;
      float ratio = R_s / R_0;
      ppm = a_CO2 * pow(ratio, b_CO2);
      mqSum = 0;
      mqValidSamples = 0;
    }
  }

  // ==========================================
  // 4. BME280 CYCLE (Every 60s)
  // ==========================================
  if (currentMillis - lastBME280Time >= 60000) {
    lastBME280Time = currentMillis;
    bme.takeForcedMeasurement();
    temp = bme.readTemperature() + TEMP_OFFSET;
    hum = bme.readHumidity();
    pres = bme.readPressure() / 100.0F;
  }

  // ==========================================
  // 5. SECONDARY SENSORS & OLED UPDATE (Every 2s)
  // ==========================================
  if (currentMillis - lastSensorTime >= 2000) {
    lastSensorTime = currentMillis;

    // --- BH1750 ---
    float lux = lightMeter.readLightLevel();
    if (lux > 40000.0) lightMeter.setMTreg(MTREG_MIN);
    else if (lux < 5.0) {
      lightMeter.configure(BH1750::CONTINUOUS_HIGH_RES_MODE_2);
      lightMeter.setMTreg(MTREG_MAX);
    } else {
      lightMeter.configure(BH1750::CONTINUOUS_HIGH_RES_MODE);
      lightMeter.setMTreg(MTREG_WINDOW);
    }

    luxTotal = luxTotal - readings[luxReadIndex] + lux;
    readings[luxReadIndex] = lux;
    filteredLux = luxTotal / WINDOW_SIZE;
    luxReadIndex = (luxReadIndex + 1) % WINDOW_SIZE;

    // --- MKS-12 ---
    long oversampledValue = 0;
    for (int i = 0; i < 16; i++) oversampledValue += analogRead(analogInPin);
    int currentADC = oversampledValue / 16;

    rainTotal = rainTotal - samples[rainReadIndex] + currentADC;
    samples[rainReadIndex] = currentADC;
    averageADC = rainTotal / NUM_SAMPLES;
    rainReadIndex = (rainReadIndex + 1) % NUM_SAMPLES;

    int constrainedADC = constrain(averageADC, valMin, valMax);
    rainPercentage = map(constrainedADC, valMax, valMin, 0, 100);

    if (rainPercentage <= 5) weatherState = "Khong mua";
    else if (rainPercentage <= 50) weatherState = "Mua phun";
    else weatherState = "Mua to";

    // --- Tính lại alarm sau khi cập nhật cảm biến ---
    _rainAlarm = (rainPercentage > 5);
    _airAlarm = (ppm > ALARM_THRESHOLD_PPM);
    _activeAlarm = (_rainAlarm && !isRainAlarmReset) || _airAlarm;

    // --- Reset cờ mưa khi trời tạnh ---
    if (!_rainAlarm && isRainAlarmReset) {
      isRainAlarmReset = false;
      needRainResetSync = true;
    }

    // --- Buzzer & Screen Control ---
    if (_activeAlarm) {
      // Báo động đang hoạt động → bật loa
      digitalWrite(PIN_LOA, HIGH);
      if (screenState != 0) {
        display.ssd1306_command(SSD1306_DISPLAYON);
        display.dim(false);
        needScreenSync = true;
      }
      screenState = 0;
      lastActionTime = currentMillis;
    } else if (_rainAlarm && isRainAlarmReset && !_airAlarm) {
      // Mưa nhưng người dùng đã tắt tiếng → giữ loa tắt
      digitalWrite(PIN_LOA, LOW);
    } else if (!_rainAlarm && !_airAlarm) {
      // Không có báo động nào → theo lệnh web loa switch
      digitalWrite(PIN_LOA, lastWebLoa == 1 ? HIGH : LOW);
    }

    // --- OLED Rendering ---
    if (screenState == 0 || screenState == 1) {
      display.stopscroll();
      display.clearDisplay();
      display.setCursor(0, 0);

      if (_activeAlarm) {
        display.invertDisplay((currentMillis / 500) % 2 == 0);
        display.setTextSize(2);
        display.println(F("CANH BAO!"));
        display.setTextSize(1);
        display.println();
        if (_rainAlarm && !isRainAlarmReset) {
          display.print(F("-> Mua: "));
          display.print(rainPercentage);
          display.println(F("%"));
        }
        if (_airAlarm) {
          display.print(F("-> CO2: "));
          display.print(ppm, 0);
          display.println(F(" ppm"));
        }
      } else {
        display.invertDisplay(false);
        display.print(F("Temp: ")); display.print(temp, 1); display.println(F(" C"));
        display.print(F("Hum : ")); display.print(hum, 1);  display.println(F(" %"));
        display.print(F("Pres: ")); display.print(pres, 1); display.println(F(" hPa"));
        display.print(F("Lux : ")); display.print(filteredLux, 0); display.println(F(" lx"));
        display.print(F("CO2 : ")); display.print(ppm, 1); display.println(F(" ppm"));
        display.print(F("Rain: ")); display.print(weatherState);
      }
      display.display();
    }
  }

  // ==========================================
  // 6. FIREBASE BATCH SYNC (Every 5s)
  // ==========================================
  if (currentMillis - lastFirebaseTime >= 5000) {
    lastFirebaseTime = currentMillis;

    // --- Đồng bộ từ Thiết bị lên Web ---
    // Dùng else-if để tránh ghi đè lẫn nhau trong cùng 1 chu kỳ
    bool justWroteReset = false;
    if (needAlarmSync) {
      needAlarmSync = false;
      Firebase.setInt(firebaseData, "/thietbi4/reset", 1);
      lastWebReset = 1;
      justWroteReset = true;   // Đánh dấu: đã ghi, bỏ qua đọc lại chu kỳ này
    } else if (needRainResetSync) {
      needRainResetSync = false;
      Firebase.setInt(firebaseData, "/thietbi4/reset", 0);
      lastWebReset = 0;
      justWroteReset = true;   // Đánh dấu: đã ghi, bỏ qua đọc lại chu kỳ này
    }
    if (needScreenSync) {
      needScreenSync = false;
      Firebase.setInt(firebaseData, "/thietbi5/manhinh", screenState == 2 ? 0 : 1);
      lastWebManhinh = screenState == 2 ? 0 : 1;
    }

    // --- Nhận lệnh từ Web ---
    // Nút Báo Động (Reset) — bỏ qua đọc nếu vừa ghi trong chu kỳ này (tránh race condition)
    if (!justWroteReset && Firebase.getInt(firebaseData, "/thietbi4/reset")) {
      int webReset = firebaseData.intData();
      if (webReset != lastWebReset) {
        lastWebReset = webReset;
        isRainAlarmReset = (webReset == 1);
        // Tắt loa ngay khi web ra lệnh tắt tiếng báo mưa (giống nút vật lý)
        // Chỉ tắt nếu không có báo động khí (air alarm vẫn giữ loa)
        if (webReset == 1 && !_airAlarm) {
          digitalWrite(PIN_LOA, LOW);
        }
      }
    }

    // Màn hình OLED
    if (Firebase.getInt(firebaseData, "/thietbi5/manhinh")) {
      int webManhinh = firebaseData.intData();
      if (webManhinh != lastWebManhinh) {
        lastWebManhinh = webManhinh;
        if (webManhinh == 1) {
          screenState = 0;
          lastActionTime = currentMillis;
          display.ssd1306_command(SSD1306_DISPLAYON);
          display.dim(false);
        } else {
          screenState = 2;
          display.ssd1306_command(SSD1306_DISPLAYOFF);
        }
      }
    }

    // Loa Cảnh Báo (web manual switch)
    // Chỉ áp dụng khi: không có alarm nào VÀ không đang trong trạng thái tắt tiếng mưa
    if (Firebase.getInt(firebaseData, "/thietbi3/loa")) {
      int webLoa = firebaseData.intData();
      if (webLoa != lastWebLoa) {
        lastWebLoa = webLoa;
        bool rainMuted = (_rainAlarm && isRainAlarmReset);  // Đang mưa nhưng đã tắt tiếng
        if (!_activeAlarm && !rainMuted) {
          digitalWrite(PIN_LOA, webLoa == 1 ? HIGH : LOW);
        }
      }
    }

    // Gửi dữ liệu cảm biến dạng JSON batch (1 lần ghi thay vì 6 lần)
    FirebaseJson json;
    json.set("Nhietdo", temp);
    json.set("Doam", hum);
    json.set("Luongmua", rainPercentage);
    json.set("Apsuat", pres);
    json.set("Anhsang", filteredLux);
    json.set("Chatluongkhongkhi", ppm);
    Firebase.updateNode(firebaseData, "/quan1", json);
  }

  // ==========================================
  // 7. OLED SCREENSAVER STATE MACHINE
  // ==========================================
  if (!_activeAlarm && (currentMillis - lastActionTime > 10000)) {
    lastActionTime = currentMillis;
    if (screenState == 0) {
      screenState = 1;
      display.dim(true);
    } else if (screenState == 1) {
      screenState = 2;
      display.ssd1306_command(SSD1306_DISPLAYOFF);
      needScreenSync = true;
    }
  }
}
