import { CatmullRomCurve3, Matrix4, Quaternion, BoxGeometry, CubicBezierCurve3, TubeGeometry, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Geometría compartida en milímetros para el inventario y los arneses instalados.
function qwiicGeometry(out, append) {
  function material(name, color, metallicFactor = 0) {
    return out.materials.push({ name, pbrMetallicRoughness: {
      baseColorFactor: [...color, 1], roughnessFactor: 0.62, metallicFactor,
    } }) - 1;
  }
  const plastic = material("JST-SH", [0.76, 0.74, 0.68]);
  const recess = material("Cavidad", [0.055, 0.05, 0.045]);
  const contact = material("Terminal", [0.65, 0.61, 0.5], 0.65);
  function accessor({ array, count, itemSize }, bounds = {}) {
    return out.accessors.push({
      bufferView: append(Buffer.from(array.buffer, array.byteOffset, array.byteLength)),
      componentType: array instanceof Float32Array ? 5126 : 5123,
      type: itemSize === 3 ? "VEC3" : "SCALAR", count, ...bounds,
    }) - 1;
  }
  function primitiveFor(geometry, material) {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const primitive = { material, attributes: {
      POSITION: accessor(geometry.attributes.position, { min: min.toArray(), max: max.toArray() }),
      NORMAL: accessor(geometry.attributes.normal),
    } };
    if (geometry.index) primitive.indices = accessor(geometry.index);
    return primitive;
  }
  function mesh(geometry, material) {
    return out.meshes.push({ primitives: [primitiveFor(geometry, material)] }) - 1;
  }

  // Reutiliza las mismas mallas en los cuatro enchufes, con bordes redondeados
  // y normales independientes para las caras planas.
  const caseBody = mesh(new RoundedBoxGeometry(3.8, 2.25, 5, 1, 0.12), plastic);
  const lip = mesh(new RoundedBoxGeometry(0.65, 2.55, 5.6, 1, 0.08), plastic);
  const guide = mesh(new BoxGeometry(2.7, 0.32, 0.34), plastic);
  const slot = mesh(new BoxGeometry(1.18, 0.035, 0.59), recess);
  const pin = mesh(new BoxGeometry(0.66, 0.05, 0.33), contact);
  const socket = mesh(new BoxGeometry(0.04, 0.78, 0.65), recess);
  const node = (props) => out.nodes.push(props) - 1;
  const place = (mesh, ...translation) => node({ mesh, translation });
  const lanes = [-1.5, -0.5, 0.5, 1.5];
  function plug(transform) {
    const children = [place(caseBody, 1.9, 0, 0), place(lip, 0.35, 0, 0)];
    for (const z of [-2.08, 2.08]) children.push(place(guide, 1.95, 1.21, z));
    for (const z of lanes) {
      children.push(place(slot, 1.73, 1.125, z), place(pin, 1.62, 1.14, z), place(socket, 3.8, 0, z));
    }
    return node({ children, ...transform });
  }
  return { material, mesh, node, lanes, plug, primitiveFor };
}

export function addQwiicPair(out, append) {
  delete out.extensionsRequired;
  delete out.extensionsUsed;
  out.materials = [];
  const { material, mesh, node, lanes, plug } = qwiicGeometry(out, append);
  const wires = [
    material("GND", [0.014, 0.015, 0.018]),
    material("3.3 V", [0.58, 0.018, 0.015]),
    material("SDA", [0.015, 0.13, 0.56]),
    material("SCL", [0.86, 0.52, 0.012]),
  ];

  const connector = (side) => plug({
    translation: [side * 15, 0, 0],
    rotation: side < 0 ? [0, 1, 0, 0] : [0, 0, 0, 1],
  });
  const strands = lanes.map((z, i) => {
    const curve = new CubicBezierCurve3(
      new Vector3(-15.2, 0, z), new Vector3(-5, 0.8, z - 8),
      new Vector3(5, 0.8, z - 8), new Vector3(15.2, 0, z),
    );
    return mesh(new TubeGeometry(curve, 48, 0.375, 12), wires[i]);
  });
  for (const [x, z] of [[-2, -5], [2, 11]]) {
    const children = [connector(-1), connector(1), ...strands.map(mesh => node({ mesh }))];
    out.scenes[0].nodes.push(node({ children, scale: [0.001, 0.001, 0.001], translation: [x / 1000, 0, z / 1000] }));
  }
}

// Centros de las bocas JST-SH medidos en el CAD, en mm y en ejes del ensamble.
// El eje X local entra al puerto. La fila de contactos sigue el eje Z local.
export function replaceQwiicPlugs(out, append) {
  const { plug, lanes, primitiveFor } = qwiicGeometry(out, append);
  const back = new Vector3(0, 0, -1);
  function port(center, direction) {
    const axis = new Vector3(...direction);
    const width = axis.clone().cross(back);
    const anchor = new Vector3(...center).addScaledVector(axis, -2.1);
    return { anchor, axis, width };
  }

  function fit(index, start, end, bends) {
    const cable = out.nodes[index];
    const mesh = out.meshes[cable.mesh];
    const origin = new Vector3(...cable.translation).multiplyScalar(1000);
    if (mesh.primitives.length !== 5 || cable.children) throw new Error("Se esperaba el arnés original de Kubi");
    cable.children = [start, end].map(({ anchor, axis, width }) => {
      anchor.sub(origin);
      return plug({
        name: "Enchufe QWIIC",
        translation: anchor.clone().multiplyScalar(0.001).toArray(),
        rotation: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(axis, back, width)).toArray(),
        scale: [0.001, 0.001, 0.001],
      });
    });

    // Dos puntos axiales por extremo mantienen cada hilo centrado en su contacto.
    // En las curvas se gira la fila completa para evitar que se crucen los hilos.
    mesh.primitives = lanes.map((lane, i) => {
      const at = (port, depth) => port.anchor.clone()
        .addScaledVector(port.width, lane).addScaledVector(port.axis, depth);
      const points = [
        at(start, 0.25), at(start, -1.1),
        ...bends.map(([center, across]) => new Vector3(...center)
          .addScaledVector(new Vector3(...across).normalize(), lane * 0.8)),
        at(end, -1.1), at(end, 0.25),
      ];
      const path = new CatmullRomCurve3(points);
      const tube = new TubeGeometry(path, 80, 0.29, 10).scale(0.001, 0.001, 0.001);
      return primitiveFor(tube, mesh.primitives[i].material);
    });
  }

  // Curvas en coordenadas locales de cada arnés, entre el expansor y cada placa.
  fit(650, port([-23.192, -6.020, -6.932], [-1, 0, 0]),
    port([-23.916, -19.651, -22.485], [-1, 0, 0]), [
      [[10.3, -0.8, -4.8], [0, -1, 0]],
      [[12.3, -4, -12], [-0.12, -1, 0.68]],
      [[11.7, -9.6, -16.6], [0.45, -0.52, 1]],
      [[9, -13, -17.36], [0.5, -1, 0.26]],
    ]);
  fit(651, port([-46.562, -6.020, -6.932], [1, 0, 0]),
    port([-32.164, -1.134, -36.151], [0, -1, 0]), [
      [[-9.4, 0.3, -5.8], [0.2, 1, 0]],
      [[-9.6, 3.9, -14], [0.55, 1, 0.45]],
      [[-5, 8, -24], [0.65, 1, 0.7]],
      [[1, 9.7, -29.8], [0.3, 1, 0.5]],
      [[7.6, 9.8, -31], [0.22, 1, 0]],
    ]);
}
