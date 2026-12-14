import { railway } from './line.js';
import { mechanical } from './machinery.js';
import { bells } from './herd.js';
import { woodland } from './wildlife.js';
import { Vector3, Vector4, Quaternion, Euler } from './vendor/three/three.module.js';
const { min, max, sin, cos, floor, atan2, PI, hypot } = Math;
const tau = 2 * PI;
const clamp = (t) => max(0, min(1, t));
const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const cycle = (t, len) => t - len * floor(t / len);
const tempEuler = new Euler(),
  spin = new Quaternion(),
  axle = new Vector3(0, 1, 0);
const vector = new Vector3();

export function railLine(rail) {
  const {
    radius: r,
    profile: heights,
    center: [ox, oy],
  } = rail;
  const height = (theta) => {
    const u = (cycle(theta, tau) * heights.length) / tau;
    const i = floor(u);
    return heights[i] * (1 - u + i) + heights[(i + 1) % heights.length] * (u - i);
  };
  function where(time, back = 0) {
    const phase = ((time - 3.13) * tau) / 20;
    const angle = phase - 0.081 * sin(phase) + 0.014 * (1 - cos(phase * 3)) - back / r;
    const pitch = -atan2(height(angle + 0.075) - height(angle - 0.075), 0.15 * r);
    return {
      x: ox + r * sin(angle),
      y: oy - r * cos(angle),
      z: height(angle),
      angle,
      pitch,
      distance: r * angle,
    };
  }
  return where;
}

export function hinges(t, entry, state) {
  const [, x, y, , a, w, h, id] = entry;
  let time = cycle(
    t - [12.72, 4.91, 16.76, 0, 9.941, 22.63, 26.123, 7.116, 0, 29.192][id],
    34.14 + id * 1.93,
  );
  let open = ease(time / 0.927) * (1 - ease((time - 3.51) / 1.247)) * (id === 0 ? 0.728 : 0.854);
  if (state && !state.room && !state.welcome && !state.ride) {
    const dx = state.x - x,
      dy = state.y - y;
    const d = dx * sin(a) - dy * cos(a),
      u = dx * cos(a) + dy * sin(a);
    const nearby =
      ease((2.29 - d) / 0.804) * (1 - ease((Math.abs(u) - 0.573 * w) / 0.87)) * ease(d / 0.203);
    open = max(open, nearby * (id === 0 ? 0.79 : 0.397));
    if (state.entry?.id === id) open = max(open, ease((t - state.entry.at) / 0.387) * 1.162);
    if (state.lastEntry?.id === id)
      open = max(open, (1 - ease((t - state.lastEntry.at - 0.11) / 0.917)) * 1.162);
    if (id === 0 && state.crossing !== undefined) open = max(open, ease((t - state.crossing) / 0.643));
  }
  return open;
}

import { songbirds } from './songbirds.js';

export function procession(world, names, shaders, ground) {
  const rail = world.rail,
    where = railLine(rail);
  const lamps = (shaders.headlamp = { value: new Vector4() });
  const vehicles = (shaders.carriage = { value: rail.trucks.map(() => new Vector4()) });
  const gates = (shaders.portals = {
    value: world.entries.map(([, x, y, , angle]) => new Vector4(x, y, cos(angle), sin(angle))),
  });
  const opens = (shaders.latches = { value: world.entries.map((e) => new Vector4(0, e[5], e[6], e[7])) });
  const express = (job) => names['Express / ' + job];
  const articulated = new Set();
  const journey = railway(world.line, names, shaders, articulated);
  const devices = mechanical(world, names, shaders, articulated);
  const flock = songbirds(world, names, articulated);
  const reindeer = bells(names, shaders, ground, articulated);
  const visitors = woodland(world, names, shaders, ground, articulated);
  const doors = world.entries.map((entry) => {
    const door = names[entry[0]];
    const yaw = entry[4];
    const pivot = world.assets.find(([name]) => name === door.name)[5][0];
    door.position.fromArray(pivot);
    articulated.add(door.name);
    return { entry, door, yaw };
  });
  for (const key of Object.keys(names)) if (key.startsWith('Express / ')) articulated.add(key);
  const workers = world.artisans.map(([name, id, job], i) => {
    function get(word) {
      const key = name + ' / ' + word;
      articulated.add(key);
      return names[key];
    }
    const [x, y, z, theta, width] = world.windows[id];
    const head = get('Profile'),
      body = get('Apron'),
      arms = [get('Glove -1'), get('Glove 1')];
    const c = cos(theta),
      s = sin(theta),
      origin = new Vector3(x, y, z);
    const pin = new Vector3(),
      shoulder = new Vector3();
    const address = Object.entries(world.rooms).find(([, rec]) => rec.windows.includes(id))?.[0];
    return function work(time, state) {
      const elapsed = state.knock?.id === id ? time - state.knock.at : 100;
      const wave = ease((elapsed - 0.173) / 0.371) * (1 - ease((elapsed - 2.486) / 0.516));
      const dx = state.x - x,
        dy = state.y - y;
      const side = c * dx + s * dy,
        back = -s * dx + c * dy;
      const atHome = state.hall === address;
      const listening =
        (1 - ease((hypot(dx, dy) - 1.47) / 1.146)) *
        (state.welcome || state.ride || state.room || (!!state.hall && !atHome) ? 0 : 1);
      const watch = max(wave, listening * 0.84);
      const turnTo = atHome ? PI - atan2(side, max(0.06, back)) : atan2(side, max(0.06, -back));
      const t = time + 3.517 * i;
      const u = cycle(t, 16.9 + 0.814 * i);
      const cross = ease((u - 5.917) / 2.39) - ease((u - 13.13) / 2.808);
      const check = ease((u - 2.331) / 0.971) * (1 - ease((u - 3.893) / 1.146));
      const busy =
        ease(u / 1.26) * (1 - ease((u - 4.1) / 1.27)) +
        ease((u - 8.6) / 1.027) * (1 - ease((u - 11.79) / 1.16));
      const shift =
        (1 - 0.81 * watch) * ((cross - 0.5) * width * (i === 0 ? 0.296 : 0.341) + 0.029 * sin(t * 1.911));
      const depth = 0.416 + 0.044 * sin(t * 1.163);
      const pivot = theta + (1 - watch) * (0.687 - 1.312 * cross + 0.124 * sin(t * 2.013)) + watch * turnTo;
      const tap = (0.5 + 0.5 * sin(t * (i === 0 ? 9.8 : 6.67))) ** 2 * busy;
      const bob =
        0.017 * sin(t * 2.491) - (0.037 * tap + 0.127 * check) * (1 - watch) + wave * 0.015 * sin(8.13 * t);
      pin.set(c * shift - s * depth, s * shift + c * depth, bob).add(origin);
      body.position.copy(pin);
      body.rotation.set(0.023 + 0.046 * sin(t * 2.711), 0, pivot, 'ZYX');
      head.position.set(0, -0.038, 0.014).applyQuaternion(body.quaternion).add(pin);
      head.rotation.set(
        (0.358 + 0.137 * sin(1.712 * t) + 0.196 * tap) * (1 - watch) -
          0.093 * watch +
          0.037 * wave * sin(t * 7.31),
        -0.086 * cos(2.71 * t),
        pivot + 0.267 * cos(1.923 * t) * (1 - watch),
        'ZYX',
      );
      arms.forEach((arm, k) => {
        const sign = k === 0 ? -1 : 1;
        arm.position
          .copy(shoulder.set(sign * 0.103, 0, -0.128))
          .applyQuaternion(body.quaternion)
          .add(pin);
        arm.quaternion.copy(body.quaternion);
        if (wave > 0.0 && k === 0) {
          arm.rotateZ(-0.681 * wave);
          arm.rotateX(-1.864 * wave);
          arm.rotateY(wave * 0.643 * sin(12.333 * elapsed));
        } else if (i === 1) {
          arm.rotateX(-0.118 + 0.262 * sin(4.171 * t + sign));
          arm.rotateZ(0.22 * cos(4.171 * t) + 0.024 * sign);
        } else if (i === 3) arm.rotateX(-0.19 - 0.937 * (0.5 + 0.5 * cos(t * 1.287 + k * 1.44)));
        else {
          arm.rotateX(k === 1 ? -0.323 + 0.793 * tap : 0.045 + 0.148 * cos(t * 3.48));
          arm.rotateZ(0.233 * sin(t * 2.116 + k * 1.24));
        }
      });
    };
  });
  function step(state) {
    const t = state.t;
    journey(state);
    devices(state);
    visitors(state);
    flock(state);
    reindeer(state);
    for (const work of workers) work(t, state);
    for (let j = 0; j < doors.length; j++) {
      const { entry, door, yaw } = doors[j];
      const amount = hinges(t, entry, state);
      door.rotation.z = yaw + 1.316 * amount;
      opens.value[j].x = amount;
    }
    const travel = t + (state.offsets?.train || 0);
    for (let j = 0; j < rail.trucks.length; j++) {
      const [job, back, rad, axes] = rail.trucks[j];
      const { x, y, z, angle, pitch, distance } = where(travel, back);
      const car = express(job);
      car.position.set(x, y, z);
      car.rotation.set(0, pitch, angle, 'ZYX');
      const phase = distance / rad;
      vehicles.value[j].set(x, y, z, angle);
      if (!j) {
        vector.set(0.428, 0, 0.347).applyQuaternion(car.quaternion).add(car.position);
        lamps.value.set(vector.x, vector.y, vector.z, angle);
        for (const s of [-1, 1]) {
          const bar = express('Rod ' + s);
          bar.quaternion.copy(car.quaternion);
          bar.position
            .set(0.056 * cos(phase), 0, rad - 0.056 * sin(phase))
            .applyQuaternion(bar.quaternion)
            .add(car.position);
        }
      }
      for (let i = 0; i < axes.length; i++) {
        const wheel = express(job + ' axle ' + i);
        const pos = where(travel, back - axes[i]);
        wheel.position.set(pos.x, pos.y, pos.z + rad - 0.002);
        wheel.quaternion.setFromEuler(tempEuler.set(0, pos.pitch, pos.angle, 'ZYX'));
        wheel.quaternion.multiply(spin.setFromAxisAngle(axle, phase));
      }
    }
  }
  return { step, where, articulated };
}
