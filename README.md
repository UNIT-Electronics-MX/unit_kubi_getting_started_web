# UNIT Kubi Desk Pet · Primeros pasos

Guía interactiva de **Kubi Basic** con el ensamble 3D por pasos, los STL de impresión, las conexiones y la configuración de Arduino y Web Bluetooth.

## Desarrollo

Con Node.js 22.12 o posterior, ejecuta `npm ci` y `npm run dev`. Usa `npm run build` para generar el sitio en `dist/` y `npm run preview` para probarlo por HTTP. Los recursos funcionan bajo la subcarpeta de GitHub Pages. La compilación usa los archivos del repositorio sin depender de `tmp/`.

- `src/kubi/` contiene el taller, la documentación y los tiempos de los pasos.
- `public/kubi/kubi-ensamble-cableado.glb` se exportó desde `kubi_armado_completo.blend` de `Kubi_entrega_web.zip`, con la geometría original, materiales de PCB mate y compresión Draco. El paso 7 añade al GLB dos arneses QWIIC con recorridos orientativos y cuatro enchufes JST-SH que comparten geometría con el inventario, además del cable de la batería y el enchufe PH 2.0 modelados como referencia de montaje. Los tiempos de los pasos de la animación original se conservan en `src/kubi/assembly.json`. En el GLB, los dos tornillos de la Pulsar se retrasaron 5.24 s para que entren en el paso 8, con la carcasa ya colocada, y las dos piezas laterales del paso 9 se deslizan desde atrás (eje Z) en lugar de atravesar los costados. Si vuelves a exportar desde Blender, aplica de nuevo ambos ajustes.
- `public/kubi/` conserva los STL de Kubi Basic, las ilustraciones, el manual técnico y el decodificador Draco local. Las ilustraciones y el manual vienen de la referencia de producto y la wiki de Kubi. Los STL se copiaron de `hardware/mechanics/MainBody` y `hardware/mechanics/KubiBasic`.

## Programa de Kubi

- `src/kubi/Flasher.tsx` (etapa Cargar, primera tras el armado) reúne la carga y el Monitor Serie de `src/kubi/serial.ts` en el mismo puerto. También acepta el `.ino.bin` o `.ino.merged.bin` propio y deduce la dirección en `src/kubi/firmware.ts`. Carga por Web Serial con `esptool-js`. Está fijado en 0.8.1 porque el `postinstall` de su sucesor, `@espressif/esptool-js` 0.8.3, falla al instalarse. Requiere Chrome o Edge de escritorio y HTTPS (o `localhost`), y elige el compilado según el chip detectado (ESP32-H2 o ESP32-C6).
- `public/kubi/firmware/kubi-esp32h2.bin` y `kubi-esp32c6.bin` son el `kubiAdvanceAcc.ino.merged.bin` de cada placa sin el relleno `0xFF` del final. Se graban en `0x0` e incluyen bootloader, particiones, `boot_app0` y aplicación. Se compilaron con el paquete UNIT Electronics ESP32 4.0.1 y USB CDC On Boot activado.
- `src/kubi/examples/kubiAdvanceAcc.ino` es el código que muestra la guía. Parte del ejemplo de DevLab_BL 1.2.1 y le añade el diagnóstico: las líneas `DIAG I2C|OLED|IMU` al arrancar y la orden `diag`, que `Flasher.tsx` lee para nombrar la pieza que falla. Al cambiarlo, compila de nuevo y reemplaza también los dos `.bin`. No publiques el `.elf` ni el `.map`: pesan unos 30 MB y contienen rutas locales.

## Base compartida

`src/styles/` y los componentes comunes de `src/ui/` son iguales a los de la plantilla `unit_getting_started_template`. Lo propio de Kubi está en `src/kubi/`. Los cambios a la base se hacen primero en la plantilla, cuyo README explica las convenciones y cómo comparar las copias.

## Modelos del inventario

Ejecuta `node scripts/kubi-models.mjs` para regenerar los GLB de `public/kubi/piezas/` a partir de `kubi-ensamble-cableado.glb`. Si cambias la exportación original, comprueba los índices de los nodos en el script. La vista del paso 2 separa la OLED y el expansor de la Pulsar y su conector PH 2.0. Los desplazamientos ilustran el montaje y conservan la posición final de cada unión del CAD.

Los dos cables del inventario se muestran extendidos. En el ensamble, los cuatro hilos de cada cable siguen curvas que terminan en el centro de los contactos. Se conservan los tiempos originales de la animación. Después de una nueva exportación desde Blender, ejecuta `node scripts/kubi-models.mjs --enchufes` para reemplazar los arneses simplificados y regenerar el inventario. El script conserva los enchufes si ya se aplicó el cambio. En `scripts/qwiic.mjs`, los centros de los puertos se expresan en milímetros respecto al ensamble y las curvas respecto al origen de cada cable.
