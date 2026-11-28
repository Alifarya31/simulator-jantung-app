// TAHAP 2 - LED + Relay 4 channel
// Titik:      1 Aorta   2 Pulmonal   3 Trikuspid   4 Mitral
// LED pin:    D2        D3           D4            D5
// Relay pin:  D6 (IN1)  D7 (IN2)     D8 (IN3)      D9 (IN4)
//
// Perintah (Serial Monitor, 9600 baud, Newline):
//   1..4         -> LED + relay titik itu ON (tes cepat)
//   0 / OFF      -> semua LED dan relay OFF
//   T            -> tes berurutan titik 1..4
//   LED:n        -> hanya LED titik n (relay mati)   <- dipakai website saat bunyi dipilih
//   SOUND_ON:n   -> relay titik n ON (LED n ikut ON)  <- dipakai website saat "Nyalakan suara"
//   RELAY_ON:n   -> relay titik n ON, semua LED OFF   <- dipakai website untuk Jantung Normal
//   SOUND_OFF    -> semua relay OFF, LED tetap         <- dipakai website saat "Berhenti"

const int LED_PIN[4]   = {2, 3, 4, 5};
const int RELAY_PIN[4] = {6, 7, 8, 9};
const char* NAMA[4] = {"Aorta", "Pulmonal", "Trikuspid", "Mitral"};

// Kebanyakan modul relay biru aktif LOW (LOW = relay nyala).
// Kalau relay malah nyala saat seharusnya mati, ubah jadi false.
const bool RELAY_ACTIVE_LOW = true;

void relayTulis(int i, bool nyala) {
  bool level = RELAY_ACTIVE_LOW ? !nyala : nyala;
  digitalWrite(RELAY_PIN[i], level ? HIGH : LOW);
}

void semuaRelayMati() { for (int i = 0; i < 4; i++) relayTulis(i, false); }
void semuaLedMati()   { for (int i = 0; i < 4; i++) digitalWrite(LED_PIN[i], LOW); }

void ledSaja(int t) {
  semuaLedMati();
  digitalWrite(LED_PIN[t - 1], HIGH);
}

void suaraOn(int t) {
  semuaRelayMati();
  ledSaja(t);
  relayTulis(t - 1, true);
}

// Jantung Normal: suara keluar dari titik t, tetapi tidak ada lampu yang menyala.
void relaySaja(int t) {
  semuaRelayMati();
  semuaLedMati();
  relayTulis(t - 1, true);
}

int ambilTitik(const String& s) {          // "3" -> 3, selain 1..4 -> 0
  if (s.length() == 1 && s[0] >= '1' && s[0] <= '4') return s[0] - '0';
  return 0;
}

void setup() {
  // Set relay ke kondisi MATI dulu sebelum jadi OUTPUT, supaya tidak "klik" saat Arduino menyala
  for (int i = 0; i < 4; i++) {
    relayTulis(i, false);
    pinMode(RELAY_PIN[i], OUTPUT);
    relayTulis(i, false);
    pinMode(LED_PIN[i], OUTPUT);
  }
  semuaLedMati();
  Serial.begin(9600);
  Serial.println("READY");
}

void loop() {
  if (!Serial.available()) return;
  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  cmd.toUpperCase();
  if (cmd.length() == 0) return;

  int t;
  if (cmd == "0" || cmd == "OFF") {
    semuaRelayMati(); semuaLedMati();
    Serial.println("OK OFF");
  } else if (cmd == "T") {
    for (t = 1; t <= 4; t++) {
      suaraOn(t);
      Serial.print("OK tes titik "); Serial.println(NAMA[t - 1]);
      delay(1000);
    }
    semuaRelayMati(); semuaLedMati();
    Serial.println("OK tes selesai");
  } else if (cmd == "SOUND_OFF") {
    semuaRelayMati();
    Serial.println("OK SOUND_OFF");
  } else if (cmd.startsWith("LED:") && (t = ambilTitik(cmd.substring(4)))) {
    semuaRelayMati(); ledSaja(t);
    Serial.print("OK LED "); Serial.println(NAMA[t - 1]);
  } else if (cmd.startsWith("SOUND_ON:") && (t = ambilTitik(cmd.substring(9)))) {
    suaraOn(t);
    Serial.print("OK SOUND_ON "); Serial.println(NAMA[t - 1]);
  } else if (cmd.startsWith("RELAY_ON:") && (t = ambilTitik(cmd.substring(9)))) {
    relaySaja(t);
    Serial.print("OK RELAY_ON "); Serial.println(NAMA[t - 1]);
  } else if ((t = ambilTitik(cmd))) {
    suaraOn(t);
    Serial.print("OK titik "); Serial.println(NAMA[t - 1]);
  } else {
    Serial.print("ERR "); Serial.println(cmd);
  }
}
