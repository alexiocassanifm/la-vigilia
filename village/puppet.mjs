import { Group } from './vendor/three/three.module.js';
import world from './world.json';
import italian from './Voci/takes.json';
import english from './Voci/en/takes.json';
const takes = [...english, ...italian];
import { perform, speechAt } from './santa.js';

export function actor() {
  const objects = {};
  for (const [name, [parent, position, rotation]] of Object.entries(world.cabin.parts)) {
    const obj = (objects[name] = new Group());
    if (parent) objects[parent].add(obj);
    obj.position.fromArray(position);
    obj.rotation.set(...rotation, 'ZYX');
  }
  return objects;
}
export function renderPoses() {
  const objects = actor();
  const poses = {};
  const features = {};
  const start = [1, 16, 30.5, 46, 61, 75.5];
  for (let frame = 0; frame < 24 * 91; frame++) {
    const t = frame / 24;
    let speech = null;
    for (let i = 0; i < takes.length; i++) speech = speech || speechAt(takes[i], t - start[i]);
    const face = perform(objects, { x: 0, y: -1.693, z: 1.56, t, speech });
    for (const [role, keys] of Object.entries(face)) {
      for (const [key, value] of Object.entries(keys)) {
        ((features[role] ??= {})[key] ??= []).push(Math.round(value * 1e5) / 1e5);
      }
    }
    for (const [name, obj] of Object.entries(objects)) {
      if (!world.cabin.parts[name][0] && name !== 'Coat' && name !== 'Clock hand') continue;
      (poses['Bottega / ' + name] ??= []).push(
        [...obj.position.toArray(), ...obj.quaternion.toArray(), ...obj.scale.toArray()].map(
          (v) => Math.round(v * 1e6) / 1e6,
        ),
      );
    }
  }
  return { start, features, names: takes.map((t) => t.name), poses };
}
if (import.meta.main) {
  const result = renderPoses();
  await Bun.write('poses.json', JSON.stringify(result));
  console.info('Workshop channels', Object.keys(result.poses).length);
}
