#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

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

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  Wire.begin(sda, scl);
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C, false, false)) {
    Serial.println("No se pudo iniciar la OLED.");
    return;
  }

  display.clearDisplay();
  display.setTextSize(2);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(4, 24);
  display.print("Hola Kubi");
  display.display();
}

void loop() {}
