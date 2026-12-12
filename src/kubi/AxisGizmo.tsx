const axes = [
  { name: "X", color: "#d64254" },
  { name: "Y", color: "#428023" },
  { name: "Z", color: "#257cca" },
] as const;

export function AxisGizmo({ theta, phi }: { theta: number; phi: number }) {
  const sinTheta = Math.sin(theta);
  const cosTheta = Math.cos(theta);
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);

  // Blender usa Z arriba. En el GLB, Z de Blender es Y y su eje Y es −Z.
  const directions = [
    [cosTheta, cosPhi * sinTheta, sinPhi * sinTheta],
    [sinTheta, -cosPhi * cosTheta, -sinPhi * cosTheta],
    [0, -sinPhi, cosPhi],
  ] as const;
  const tips = axes.flatMap(({ name, color }, index) => {
    const [x, y, depth] = directions[index]!;
    return [-1, 1].map((sign) => ({
      name, color, sign, depth: depth * sign,
      x: 44 + 27 * x * sign,
      y: 44 + 27 * y * sign,
    }));
  }).sort((a, b) => a.depth - b.depth);

  return (
    <svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label="Orientación de los ejes X, Y y Z">
      {tips.map(({ name, color, sign, x, y }) => {
        const positive = sign === 1;
        return (
          <g key={name + sign}>
            <line x1="44" y1="44" x2={x} y2={y} stroke={color} strokeWidth="2" opacity={positive ? 1 : 0.45} />
            <circle cx={x} cy={y} r={positive ? 8 : 4} fill={positive ? color : "#f8fafc"} stroke={color} />
            {positive && <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="700">{name}</text>}
          </g>
        );
      })}
    </svg>
  );
}
