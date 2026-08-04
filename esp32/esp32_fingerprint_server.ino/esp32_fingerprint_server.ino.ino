#include <WiFi.h>                   //Connecting the ESP32 to the network.
#include <WebServer.h>              //Setting up a simple web server on an ESP32.
#include <Adafruit_Fingerprint.h>   //Handling the fingerprint sensor (photography, extracting features, searching, storing…).
#include <HTTPClient.h>             //ESP32 makes an HTTP request to a second server (you have API_BASE).

// Wi-Fi settings
const char* ssid = "YOUR_WIFI_NAME";
const char* password = "YOUR_WIFI_PASSWORD";

// Fingerprint sensor (UART) settings
const int FINGER_RX = 16;              // sensor TX -> ESP32 RX GPIO16
const int FINGER_TX = 17;              // sensor RX -> ESP32 TX GPIO17

HardwareSerial fingerSerial(2);         //Use serial port number 2 (UART2).
Adafruit_Fingerprint finger(&fingerSerial);             //Create a finger object from the Adafruit library bound to this serial number.

//Web server
WebServer server(80);

// An external server address that retrieves fingerprint data according to ID.
const char* API_BASE = "http://YOUR_SERVER_IP:5000/api/fingerprints/by-sensor/";

// ================== Constants ==================
static const uint16_t FP_MAX_ID = 250; //Maximum storage capacity in the sensor
static const uint32_t WIFI_CONNECT_TIMEOUT_MS = 20000;//The initial call timeout is 20 seconds.
static const uint32_t WIFI_RETRY_EVERY_MS     = 5000;//Try again every 5 seconds if it disconnects.
static const uint32_t ENROLL_SCAN_TIMEOUT_MS  = 30000;//During recording: Wait 30 seconds for each finger to be placed for every step.
static const uint32_t REMOVE_TIMEOUT_MS       = 10000;//Wait 10 seconds to remove the finger.
static const uint32_t ENROLL_SESSION_TTL_MS   = 90000; // 90s max between step1 & step2
static const uint32_t VERIFY_SCAN_TIMEOUT_MS  = 20000;//Verification: 20 seconds fingerprint wait.
static const uint32_t HTTP_TIMEOUT_MS         = 5000;//External HTTP request timeout of 5 seconds.

//Returns JSON text
String jsonResp(const char* status, const char* message, int id = -1, int confidence = -1) {
  String s = "{\"status\":\""; s += status;
  s += "\",\"message\":\""; s += message; s += "\"";
  if (id >= 0) { s += ",\"id\":"; s += String(id); }
  if (confidence >= 0) { s += ",\"confidence\":"; s += String(confidence); }
  s += "}";
  return s;
}
//Convert sensor error codes to text
const char* errName(uint8_t p) { 
  switch (p) {
    case FINGERPRINT_OK: return "OK";
    case FINGERPRINT_PACKETRECIEVEERR: return "Communication error";
    case FINGERPRINT_NOFINGER: return "No finger detected";
    case FINGERPRINT_IMAGEFAIL: return "Imaging error";
    case FINGERPRINT_IMAGEMESS: return "Image too messy";
    case FINGERPRINT_FEATUREFAIL: return "Feature extraction fail";
    case FINGERPRINT_NOMATCH: return "No match";
    case FINGERPRINT_NOTFOUND: return "Not found";
    case FINGERPRINT_ENROLLMISMATCH: return "Enrollment mismatch";
    case FINGERPRINT_BADLOCATION: return "Bad storage location";
    case FINGERPRINT_FLASHERR: return "Flash error";
    default: return "Unknown error";
  }
}
//CORS (Important for Front-End)
void addCORS() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}
//Preflight requests from the browser are OPTIONS.
void handleOptions() {
  addCORS();
  server.send(204);
}
//Connecting to WiFi
void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  unsigned long st = millis();
  Serial.print("Connecting WiFi");
  while (WiFi.status() != WL_CONNECTED && millis() - st < WIFI_CONNECT_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("\nConnected! IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nWiFi connect failed");
  }
}

// Find a blank ID to register a new fingerprint
uint16_t findFreeId() {

  for (uint16_t i = 1; i <= FP_MAX_ID; i++) {
    uint8_t p = finger.loadModel(i);
    if (p == FINGERPRINT_OK) continue;
    if (p == FINGERPRINT_NOTFOUND || p == FINGERPRINT_BADLOCATION) return i; 
  }

  finger.getTemplateCount();
  uint16_t nextId = finger.templateCount + 1;
  if (nextId == 0) nextId = 1;
  if (nextId > FP_MAX_ID) return 0;
  return nextId;
}

// (Enrollment State)
struct EnrollState {
  bool active = false;
  uint16_t id = 0;
  uint32_t startedAt = 0;
} enrollState;

void resetEnrollState() {
  enrollState.active = false;
  enrollState.id = 0;
  enrollState.startedAt = 0;
}

bool enrollExpired() {
  return enrollState.active && (millis() - enrollState.startedAt > ENROLL_SESSION_TTL_MS);
}

//The heart of registration: capturing a fingerprint and converting it into a template
uint8_t waitForFingerAndCaptureToSlot(uint8_t slot, uint32_t timeoutMs) {
  uint8_t p = FINGERPRINT_NOFINGER;
  unsigned long start = millis();

  while (millis() - start < timeoutMs) {
    p = finger.getImage();
    if (p == FINGERPRINT_OK) break;

    if (p != FINGERPRINT_NOFINGER && p != FINGERPRINT_PACKETRECIEVEERR) {
      return p;
    }
    delay(100);
  }
  if (p != FINGERPRINT_OK) return p;

  p = finger.image2Tz(slot);//image2Tz(slot) means: Convert the image to “properties” and store it temporarily in slot 1 or slot 2 inside the sensor’s RAM.
  return p;
}
//Waiting for the finger to be removed
void waitFingerRemoval(uint32_t timeoutMs) {
  unsigned long start = millis();
  while (millis() - start < timeoutMs) {
    uint8_t q = finger.getImage();
    if (q == FINGERPRINT_NOFINGER) break;
    delay(100);
  }
}

// Step 1: capture first scan to slot1 and reserve an ID
void handleEnrollStep1() {
  addCORS();
  Serial.println("/enroll step=1");

  // Reset stale session
  if (enrollExpired()) {
    Serial.println("⚠️ Enrollment session expired, resetting.");
    resetEnrollState();
  }

  // Start fresh each step1
  resetEnrollState();// new session begins

//The ID is blank.
  uint16_t nextId = findFreeId();
  if (nextId == 0 || nextId > FP_MAX_ID) {
    server.send(200, "application/json", jsonResp("error", "No free slots available"));
    return;
  }
//Captures the first fingerprint of slot1
  uint8_t p = waitForFingerAndCaptureToSlot(1, ENROLL_SCAN_TIMEOUT_MS);
  if (p != FINGERPRINT_OK) {
    server.send(200, "application/json", jsonResp("error", errName(p)));
    return;
  }
  // Preventing the same finger from being duplicated
  uint8_t s = finger.fingerFastSearch();
  if (s == FINGERPRINT_OK) {
    uint16_t existingId = finger.fingerID;
    uint16_t conf = finger.confidence;

    resetEnrollState(); // نلغي الجلسة
    server.send(200, "application/json",
                jsonResp("error", "Fingerprint already enrolled", existingId, conf));
    return;
  }

  // Reserve state
  enrollState.active = true;
  enrollState.id = nextId;
  enrollState.startedAt = millis();

  // waiting for the finger to be removed.
  waitFingerRemoval(REMOVE_TIMEOUT_MS);


  server.send(200, "application/json",
              jsonResp("info", "First scan captured. Remove finger then press confirm for step 2.", nextId));
}

// Step 2: capture second scan to slot2 then create/store model using reserved ID
void handleEnrollStep2() {
  addCORS();
  Serial.println("/enroll step=2");
// the session ended? ... Error
  if (enrollExpired()) {
    resetEnrollState();
    server.send(200, "application/json",
                jsonResp("error", "Enrollment session expired. Please restart enrollment (step 1)."));
    return;
  }
//step 1 not found? ... Error
  if (!enrollState.active || enrollState.id == 0) {
    server.send(200, "application/json",
                jsonResp("error", "Missing step 1. Please start enrollment with step=1 first."));
    return;
  }

  uint16_t id = enrollState.id;

  uint8_t p = waitForFingerAndCaptureToSlot(2, ENROLL_SCAN_TIMEOUT_MS);//The second fingerprint is captured in slot2
  if (p != FINGERPRINT_OK) {
    
    server.send(200, "application/json", jsonResp("error", errName(p)));
    return;
  }

  p = finger.createModel();//Creates a final template/model from slot1 and slot2
  if (p != FINGERPRINT_OK) {
    resetEnrollState();
    server.send(200, "application/json", jsonResp("error", errName(p)));
    return;
  }

  p = finger.storeModel(id);//The form is stored in the reserved field.
  if (p != FINGERPRINT_OK) {
    resetEnrollState();
    server.send(200, "application/json", jsonResp("error", errName(p)));
    return;
  }

  resetEnrollState();
  server.send(200, "application/json", jsonResp("success", "Fingerprint enrolled", id));
}

// Backward-compatible: if no step param ... do full 2-scan flow
uint8_t enrollFull(uint16_t id) {
  uint8_t p;

  p = waitForFingerAndCaptureToSlot(1, ENROLL_SCAN_TIMEOUT_MS);
  if (p != FINGERPRINT_OK) return p;

  waitFingerRemoval(REMOVE_TIMEOUT_MS);

  p = waitForFingerAndCaptureToSlot(2, ENROLL_SCAN_TIMEOUT_MS);
  if (p != FINGERPRINT_OK) return p;

  p = finger.createModel();
  if (p != FINGERPRINT_OK) return p;

  p = finger.storeModel(id);
  return p;
}

void handleEnroll() {
  addCORS();
  Serial.println("/enroll called");


  if (server.hasArg("step")) {
    int step = server.arg("step").toInt();
    if (step == 1) { handleEnrollStep1(); return; }
    if (step == 2) { handleEnrollStep2(); return; }
    server.send(200, "application/json", jsonResp("error", "Invalid step. Use step=1 or step=2."));
    return;
  }


  uint16_t nextId = findFreeId();
  if (nextId == 0 || nextId > FP_MAX_ID) {
    server.send(200, "application/json", jsonResp("error", "No free slots available"));
    return;
  }

  uint8_t res = enrollFull(nextId);
  if (res == FINGERPRINT_OK) {
    server.send(200, "application/json", jsonResp("success", "Fingerprint enrolled", nextId));
  } else {
    server.send(200, "application/json", jsonResp("error", errName(res)));
  }
}

//(Verification)
//البحث عن بصمة
uint8_t searchFingerprint(uint16_t &foundId, uint16_t &foundConfidence) {
  uint8_t p;

  unsigned long start = millis();
  while (millis() - start < VERIFY_SCAN_TIMEOUT_MS) {
    p = finger.getImage();//ينتظر المستخدم يضع إصبعه (حتى 20 ثانية)
    if (p == FINGERPRINT_OK) break;
    if (p != FINGERPRINT_NOFINGER && p != FINGERPRINT_PACKETRECIEVEERR) return p;
    delay(100);
  }
  if (p != FINGERPRINT_OK) return p;

  p = finger.image2Tz(1);//Converts the image to properties in slot1
  if (p != FINGERPRINT_OK) return p;

  p = finger.fingerFastSearch();//Search the database
  if (p == FINGERPRINT_OK) {
    foundId = finger.fingerID;
    foundConfidence = finger.confidence;
    return FINGERPRINT_OK;
  }
  return p;
}


void fetchAndPrintFingerprintById(uint16_t id) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println(" WiFi not connected. Skip API call.");
    return;
  }

  HTTPClient http;
  http.setTimeout(HTTP_TIMEOUT_MS);

  String url = String(API_BASE) + String(id);
  Serial.print("Requesting: ");
  Serial.println(url);

  http.begin(url);
  int code = http.GET();

  if (code > 0) {
    Serial.printf(" HTTP %d\n", code);
    String payload = http.getString();
    Serial.println("📦 Fingerprint record from API:");
    Serial.println(payload);
  } else {
    Serial.printf(" HTTP request failed: %s\n", http.errorToString(code).c_str());
  }

  http.end();
}

void handleVerify() {
  addCORS();
  Serial.println("/verify called");

  uint16_t id = 0;
  uint16_t confidence = 0;
  uint8_t res = searchFingerprint(id, confidence);

  if (res == FINGERPRINT_OK) {
    Serial.printf(" Matched! ID: %d, confidence: %d\n", id, confidence);

    // optional debug
    // fetchAndPrintFingerprintById(id);

    // keep same style your frontend expects
    server.send(200, "application/json", jsonResp("success", "Fingerprint found", id, confidence));
    return;
  }

  if (res == FINGERPRINT_NOTFOUND || res == FINGERPRINT_NOMATCH) {
    server.send(200, "application/json", jsonResp("error", "Not found"));
  } else if (res == FINGERPRINT_NOFINGER) {
    server.send(200, "application/json", jsonResp("error", "No finger detected"));
  } else if (res == FINGERPRINT_FEATUREFAIL) {
    server.send(200, "application/json", jsonResp("error", "Feature extraction fail"));
  } else {
    server.send(200, "application/json", jsonResp("error", errName(res)));
  }
}

//  Clear/Delete/Count 
void handleClearRoute() {
  addCORS();
  Serial.println("/clear called");

  uint8_t p = finger.emptyDatabase();//clear
  if (p == FINGERPRINT_OK) {
    finger.getTemplateCount();
    resetEnrollState();
    server.send(200, "application/json", jsonResp("success", "All fingerprints deleted"));
  } else {
    server.send(500, "application/json", jsonResp("error", "Failed to delete"));
  }
}

void handleDeleteSingle() {
  addCORS();

  if (!server.hasArg("id")) {
    server.send(400, "application/json", jsonResp("error", "Missing id query param (use ?id=5)"));
    return;
  }

  int id = server.arg("id").toInt();
  Serial.printf("/delete called id=%d\n", id);

  uint8_t p = finger.deleteModel((uint16_t)id);
  if (p == FINGERPRINT_OK) {
    finger.getTemplateCount();
    if (enrollState.active && enrollState.id == (uint16_t)id) resetEnrollState();
    server.send(200, "application/json", jsonResp("success", "Deleted model", id));
  } else {
    server.send(500, "application/json", jsonResp("error", "Failed to delete model"));
  }
}

void handleCount() {
  addCORS();
  Serial.println("/count called");

  uint8_t p = finger.getTemplateCount();//count
  if (p != FINGERPRINT_OK) {
    server.send(500, "application/json", jsonResp("error", "Failed to get count"));
    return;
  }

  String body = "{\"status\":\"success\",\"templates\":";
  body += String(finger.templateCount);
  body += "}";
  server.send(200, "application/json", body);
}

// ================== Setup & Loop ==================
void setup() {
  Serial.begin(115200);
  delay(200);

  // Fingerprint init
  fingerSerial.begin(57600, SERIAL_8N1, FINGER_RX, FINGER_TX);
  finger.begin(57600);

  // WiFi init
  connectWiFi();

  // Sensor check
  //Ensures communication with the sensor
  if (finger.verifyPassword()) {
    Serial.println("Found fingerprint sensor!");
    finger.getTemplateCount();
    Serial.print("Template count: ");
    Serial.println(finger.templateCount);
  } else {
    Serial.println("Did not find fingerprint sensor :(");
  }

  // OPTIONS (preflight) + NotFound
  server.onNotFound([]() {
    if (server.method() == HTTP_OPTIONS) {
      handleOptions();
      return;
    }
    addCORS();
    server.send(404, "text/plain", "Not found");
  });

  // Routes
  server.on("/enroll", HTTP_GET, handleEnroll);
  server.on("/verify", HTTP_GET, handleVerify);
  server.on("/count",  HTTP_GET, handleCount);
  server.on("/clear",  HTTP_GET, handleClearRoute);
  server.on("/delete", HTTP_DELETE, handleDeleteSingle);

  // Explicit OPTIONS for safety
  server.on("/enroll", HTTP_OPTIONS, handleOptions);
  server.on("/verify", HTTP_OPTIONS, handleOptions);
  server.on("/count",  HTTP_OPTIONS, handleOptions);
  server.on("/clear",  HTTP_OPTIONS, handleOptions);
  server.on("/delete", HTTP_OPTIONS, handleOptions);

  server.begin();
  Serial.println("HTTP server started on port 80");
}

void loop() {
  server.handleClient();// the server can receive and process requests.

  // WiFi auto reconnect
  static unsigned long lastTry = 0;
  if (WiFi.status() != WL_CONNECTED) {
    unsigned long now = millis();
    if (now - lastTry >= WIFI_RETRY_EVERY_MS) {
      lastTry = now;
      Serial.println(" WiFi disconnected, trying reconnect...");
      WiFi.disconnect();
      WiFi.begin(ssid, password);
    }
  }

  // expire enroll session quietly
  if (enrollExpired()) {
    Serial.println(" Enrollment session expired (auto reset).");
    resetEnrollState();
  }
}









