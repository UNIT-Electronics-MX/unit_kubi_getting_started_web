// Extrae piezas del GLB sin descomprimir ni volver a comprimir las mallas Draco.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { Box3, Matrix4, Quaternion, Vector3 } from "three";
import { addQwiicPair, replaceQwiicPlugs } from "./qwiic.mjs";

const base = new URL("../public/kubi/", import.meta.url);
const source = readFileSync(new URL("kubi-ensamble-cableado.glb", base));
const end = 20 + source.readUInt32LE(12);
const gltf = JSON.parse(source.toString("utf8", 20, end));
const bin = source.subarray(end + 8);
const { nodes } = gltf;

function bounds(index, parent = new Matrix4()) {
  const node = nodes[index];
  const matrix = parent.clone().multiply(new Matrix4().compose(
    new Vector3(...(node.translation ?? [])), new Quaternion(...(node.rotation ?? [])),
    new Vector3(...(node.scale ?? [1, 1, 1])),
  ));
  const box = new Box3();
  for (const primitive of gltf.meshes[node.mesh]?.primitives ?? []) {
    const { min, max } = gltf.accessors[primitive.attributes.POSITION];
    box.union(new Box3(new Vector3(...min), new Vector3(...max)).applyMatrix4(matrix));
  }
  for (const child of node.children ?? []) box.union(bounds(child, matrix));
  return box;
}

const folder = new URL("piezas/", base);
mkdirSync(folder, { recursive: true });
const components = {
  pulsar: [475], battery: [14], oled: [10], qwiic: [67], bmi270: [602],
  cables: [], ph2: [336], "screw-m12x4": [631], "screw-m2x5": [637],
  Front: [617], Back: [608], BatteryHolder: [611], DisplayHolder: [614],
  SensorHolder: [626], MergePiece: [620],
};

function exportModel(name, roots) {
  const { asset, extensionsUsed, extensionsRequired } = gltf;
  // Excluye los materiales añadidos al final para los enchufes instalados.
  const materials = gltf.materials.slice(0, gltf.materials.findIndex(m => m.name === "Carcasa de enchufe Qwiic") + 1);
  const out = { asset, extensionsUsed, extensionsRequired, materials, nodes: [], meshes: [],
    accessors: [], bufferViews: [], scene: 0, scenes: [{ nodes: [] }] };
  const { append, write } = glbWriter(out);
  const meshes = new Map();
  const indices = new Map();
  function copyMesh(id) {
    if (meshes.has(id)) return meshes.get(id);
    const mesh = structuredClone(gltf.meshes[id]);
    const accessor = (i) => out.accessors.push(gltf.accessors[i]) - 1;
    for (const primitive of mesh.primitives) {
      const draco = primitive.extensions.KHR_draco_mesh_compression;
      const { byteOffset = 0, byteLength } = gltf.bufferViews[draco.bufferView];
      draco.bufferView = append(bin.subarray(byteOffset, byteOffset + byteLength));
      primitive.indices = accessor(primitive.indices);
      for (const key in primitive.attributes) primitive.attributes[key] = accessor(primitive.attributes[key]);
    }
    meshes.set(id, out.meshes.push(mesh) - 1);
    return meshes.get(id);
  }
  function copyNode(id) {
    const node = { ...nodes[id] };
    const index = out.nodes.push(node) - 1;
    indices.set(id, index);
    if (node.mesh != null) node.mesh = copyMesh(node.mesh);
    if (node.children) node.children = node.children.filter(i => name !== "pulsar" || i !== 336).map(copyNode);
    return index;
  }
  const center = (id) => bounds(id).getCenter(new Vector3());
  const sensorMount = name === "montaje-bmi270";
  const assemblyCenter = sensorMount
    ? roots.reduce((box, id) => box.union(bounds(id)), new Box3()).getCenter(new Vector3())
    : undefined;
  for (const id of roots) {
    const shift = (assemblyCenter?.clone() ?? center(id)).negate();
    const scale = 0.001;
    const group = { children: [copyNode(id)], scale: [scale, scale, scale] };
    if (name === "soldadura") {
      if (id === 475) {
        group.rotation = [0, 1, 0, 0];
        shift.applyQuaternion(new Quaternion(...group.rotation)).add(new Vector3(-23, 0, 0));
      } else {
        shift.copy(center(10)).negate().add(new Vector3(16, 0, 0));
      }
    }
    group.translation = shift.multiplyScalar(scale).toArray();
    out.scenes[0].nodes.push(out.nodes.push(group) - 1);
  }

  if (name === "soldadura" || sensorMount) {
    const animation = { name: sensorMount ? "Montaje del BMI270" : "OLED y Pulsar", channels: [], samplers: [] };
    out.animations = [animation];
    function move(id, offset, times) {
      const node = indices.get(id);
      const final = out.nodes[node].translation;
      const initial = final.map((v, i) => v + offset[i]);
      // El visor encuadra la pose inicial, con espacio para el sensor y los tornillos separados.
      if (sensorMount) out.nodes[node].translation = initial;
      const frames = [initial, initial, final, final];
      const input = out.accessors.push({ type: "SCALAR", componentType: 5126, count: 4,
        min: [0], max: [times[3]], bufferView: append(Buffer.from(new Float32Array(times).buffer)) }) - 1;
      const output = out.accessors.push({ type: "VEC3", componentType: 5126, count: 4,
        bufferView: append(Buffer.from(new Float32Array(frames.flat()).buffer)) }) - 1;
      const sampler = animation.samplers.push({ input, output }) - 1;
      animation.channels.push({ sampler, target: { node, path: "translation" } });
    }
    if (sensorMount) {
      // Acerca el sensor al soporte y coloca los tornillos una vez alineados los orificios.
      move(602, [0, 0, -18], [0, 0.35, 2.3, 5.18]);
      for (const screw of [637, 640]) move(screw, [0, 0, -30], [0, 2.55, 4.75, 5.18]);
    } else {
      // Las posiciones finales son las del CAD. El expansor y el PH tienen ejes locales distintos.
      move(67, [0, 0, -16], [0, 0.3, 2.3, 5.18]);
      move(336, [0, -14, 0], [0, 2.6, 4.8, 5.18]);
    }
  }

  if (name === "cables") addQwiicPair(out, append);
  write(new URL(name + ".glb", folder));
}

function glbWriter(out, initial = Buffer.alloc(0)) {
  const chunks = [initial];
  let size = initial.length;
  function append(bytes) {
    const index = out.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.length }) - 1;
    const padding = Buffer.alloc((4 - bytes.length % 4) % 4);
    chunks.push(bytes, padding);
    size += bytes.length + padding.length;
    return index;
  }
  function write(file) {
    out.buffers = [{ byteLength: size }];
    const json = Buffer.from(JSON.stringify(out));
    const padding = Buffer.alloc((4 - json.length % 4) % 4, 32);
    const length = json.length + padding.length;
    const header = Buffer.from(new Uint32Array([0x46546c67, 2, 28 + length + size, length, 0x4e4f534a]).buffer);
    const binaryHeader = Buffer.from(new Uint32Array([size, 0x004e4942]).buffer);
    writeFileSync(file, Buffer.concat([header, json, padding, binaryHeader, ...chunks]));
  }
  return { append, write };
}

// Permite volver a aplicar los enchufes tras una exportación nueva desde Blender.
if (process.argv.includes("--enchufes") && !nodes[650].children) {
  const assembly = structuredClone(gltf);
  const { append, write } = glbWriter(assembly, bin);
  replaceQwiicPlugs(assembly, append);
  write(new URL("kubi-ensamble-cableado.glb", base));
}

for (const [name, roots] of Object.entries(components)) exportModel(name, roots);
exportModel("soldadura", [10, 67, 475]);
exportModel("montaje-bmi270", [626, 602, 637, 640]);
