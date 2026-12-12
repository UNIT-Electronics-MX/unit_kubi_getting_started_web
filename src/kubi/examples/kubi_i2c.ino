#include <Wire.h>

// Pines del bus Qwiic de la Pulsar.
#if defined(CONFIG_IDF_TARGET_ESP32H2)
constexpr int sda = 12;
constexpr int scl = 22;
#elif defined(CONFIG_IDF_TARGET_ESP32C6)
constexpr int sda = 6;
constexpr int scl = 7;
#else
#error "Selecciona una Pulsar ESP32-H2 o ESP32-C6 en Arduino IDE."
#endif

void setup() {
  Serial.begin(115200);
  Wire.begin(sda, scl);
}

void loop() {
  Serial.println("Escaneando el bus I2C...");
  for (uint8_t address = 0x08; address <= 0x77; ++address) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission() == 0) {
      Serial.printf("Dispositivo en 0x%02X\n", static_cast<unsigned>(address));
    }
  }
  delay(3000);
}
