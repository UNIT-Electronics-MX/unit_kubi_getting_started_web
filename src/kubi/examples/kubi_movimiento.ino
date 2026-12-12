#include <Wire.h>
#include <SparkFun_BMI270_Arduino_Library.h>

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

BMI270 imu;
bool sensorReady = false;

void setup() {
  Serial.begin(115200);
  Wire.begin(sda, scl);
  sensorReady = imu.beginI2C(0x69) == BMI2_OK;
  if (!sensorReady) {
    Serial.println("No se encontró el BMI270 en 0x69.");
  }
}

void loop() {
  if (sensorReady && imu.getSensorData() == BMI2_OK) {
    Serial.printf("Aceleración (g)   X: %.2f   Y: %.2f   Z: %.2f\n",
                  imu.data.accelX, imu.data.accelY, imu.data.accelZ);
  }
  delay(200);
}
