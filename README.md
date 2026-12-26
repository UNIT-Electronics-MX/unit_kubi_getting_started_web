# UNIT Kubi Desk Pet · Primeros pasos

Guía interactiva de **Kubi Basic** con el ensamble 3D por pasos, los STL de impresión, las conexiones y la configuración de Arduino y Web Bluetooth.

## Desarrollo

Con Node.js 22.12 o posterior, ejecuta `npm ci` y `npm run dev`. Usa `npm run build` para generar el sitio en `dist/` y `npm run preview` para probarlo por HTTP. Los recursos funcionan bajo la subcarpeta de GitHub Pages. La compilación usa los archivos del repositorio sin depender de `tmp/`.

- `src/kubi/` contiene el taller, la documentación y los tiempos de los pasos.
- `public/kubi/kubi-ensamble-cableado.glb` se exportó desde `kubi_armado_completo.blend` de `Kubi_entrega_web.zip`, con la geometría original, materiales de PCB mate y compresión Draco. El paso 7 añade al GLB dos arneses QWIIC con recorridos orientativos y cuatro enchufes JST-SH que comparten geometría con el inventario, además del cable de la batería y el enchufe PH 2.0 modelados como referencia de montaje. Los tiempos de la animación original se conservan en `src/kubi/assembly.json`.
- `public/kubi/` conserva los STL de Kubi Basic, las ilustraciones, el manual técnico y el decodificador Draco local. Las ilustraciones y el manual vienen de la referencia de producto y la wiki de Kubi. Los STL se copiaron de `hardware/mechanics/MainBody` y `hardware/mechanics/KubiBasic`.

## Base compartida

`src/styles/` y los componentes comunes de `src/ui/` son iguales a los de la plantilla `unit_getting_started_template`. Lo propio de Kubi está en `src/kubi/`. Los cambios a la base se hacen primero en la plantilla, cuyo README explica las convenciones y cómo comparar las copias.

## Modelos del inventario

Ejecuta `node scripts/kubi-models.mjs` para regenerar los GLB de `public/kubi/piezas/` a partir de `kubi-ensamble-cableado.glb`. Si cambias la exportación original, comprueba los índices de los nodos en el script. La vista del paso 2 separa la OLED y el expansor de la Pulsar y su conector PH 2.0. Los desplazamientos ilustran el montaje y conservan la posición final de cada unión del CAD.

Los dos cables del inventario se muestran extendidos. En el ensamble, los cuatro hilos de cada cable siguen curvas que terminan en el centro de los contactos. Se conservan los tiempos originales de la animación. Después de una nueva exportación desde Blender, ejecuta `node scripts/kubi-models.mjs --enchufes` para reemplazar los arneses simplificados y regenerar el inventario. El script conserva los enchufes si ya se aplicó el cambio. En `scripts/qwiic.mjs`, los centros de los puertos se expresan en milímetros respecto al ensamble y las curvas respecto al origen de cada cable.
