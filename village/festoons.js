const { sin, cos, PI } = Math;

// Two transverse modes with wind loading and a small rise as the cable swings out.
export function span(cable, index, station, t, air, out) {
  const [nx, ny] = cable.normal;
  const u = station / cable.intervals;
  const arc = sin(PI * u);
  const a = 1.763 * t + 1.516 * index;
  const b = 2.854 * t - 0.852 * index;
  const wind = air.vx * nx + air.vy * ny,
    swell = 0.477 + 0.781 * air.gust;
  const sway = 0.274 * wind * arc + 0.147 * sin(a) * arc * swell + 0.051 * cos(b) * sin(2 * PI * u) * swell;
  const swing = 0.203 * wind + 0.134 * sin(a - 0.53) * swell + 0.073 * sin(b - 1.071 * u) * swell;
  out[0] = sway * cable.sag * 0.827;
  out[1] = 0.417 * sway * sway * cable.sag;
  out[2] = sin(swing);
  out[3] = cos(swing);
  return out;
}

export function festoons(world, glints) {
  const halos = glints.geometry.attributes.sizePos;
  const rest = halos.array.slice(),
    force = new Float32Array(4);
  let fixed = null,
    then = NaN;
  return function (t, air, names) {
    if (t === then) return;
    const pos = names['Strings of light'].geometry.attributes.position;
    if (!fixed) fixed = pos.array.slice();
    const p = pos.array;
    for (let i = 0; i < world.festoons.length; i++) {
      const wire = world.festoons[i],
        [nx, ny] = wire.normal;
      for (let j = 1; j < wire.intervals; j++) {
        const [slide, up, turn, c] = span(wire, i, j, t, air, force);
        const point = wire.first + j * 5;
        for (let l = point * 3; l < (point + 5) * 3; l += 3) {
          p[l] = fixed[l] + slide * nx;
          p[l + 1] = fixed[l + 1] + slide * ny;
          p[l + 2] = fixed[l + 2] + up;
        }
        const [start, count, top, halo] = wire.beads[j - 1];
        const cx = fixed[point * 3],
          cy = fixed[point * 3 + 1];
        for (let l = start * 3; l < (start + count) * 3; l += 3) {
          const u = (fixed[l] - cx) * nx + (fixed[l + 1] - cy) * ny;
          const drop = top - fixed[l + 2];
          const offset = slide + turn * drop + (c - 1) * u;
          p[l] = fixed[l] + offset * nx;
          p[l + 1] = fixed[l + 1] + offset * ny;
          p[l + 2] = fixed[l + 2] + up + (1 - c) * drop + turn * u;
        }
        if (halo !== -1) {
          const k = 4 * halo;
          const u = (rest[k] - cx) * nx + (rest[k + 1] - cy) * ny;
          const drop = top - rest[k + 2];
          const offset = slide + turn * drop + (c - 1) * u;
          halos.setXYZ(
            halo,
            rest[k] + offset * nx,
            rest[k + 1] + offset * ny,
            rest[k + 2] + up + (1 - c) * drop + turn * u,
          );
        }
      }
    }
    then = t;
    pos.needsUpdate = halos.needsUpdate = true;
  };
}
