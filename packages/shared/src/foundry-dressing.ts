import { forgeFootprint } from './forge-sizes';
import { LevelKit, v } from './level-kit';
/** Face-local skins remain thin and flush; all large equipment is structural. */
export function dressArchitecture(k: LevelKit) {
  const level = k.level;
  for (const room of level.rooms ?? []) {
    k.zone = room.zone;
    const b = room.bounds,
      x = (b.min.x + b.max.x) / 2,
      z = (b.min.z + b.max.z) / 2,
      // Shallow rooms keep the 3 m shelves clear of the back wall.
      shelf = Math.max(z - 6, b.min.z + 1.9);
    k.sign(
      `${room.id}/notice`,
      `${room.zone.toUpperCase()} // SHIFT 04`,
      x + Math.min(5, (b.max.x - b.min.x) / 2 - 3.7),
      2.2,
      b.min.z + 0.34,
      3.4,
    );
    for (const yy of [0.6, 1.4, 2.2]) {
      k.box(
        `${room.id}/shelf-${yy}`,
        b.max.x - 1.1,
        yy,
        shelf,
        1.5,
        0.12,
        3,
        'wood',
      );
      for (let i = 0; i < 3; i++)
        k.box(
          `${room.id}/stored-${yy}-${i}`,
          b.max.x - 1.1,
          yy + 0.12,
          shelf - 1 + i,
          0.6,
          0.45,
          0.65,
          'metal',
        );
    }
    for (let i = 0; i < 4; i++) {
      k.decor(
        `${room.id}/locker-seam-${i}`,
        'box',
        x - (b.max.x - b.min.x) / 2 + 1.2 + (i - 1.5) * 0.3,
        1.1,
        z + 2.415,
        0.025,
        1.9,
        0.025,
        'metal',
        'surface',
        undefined,
        '#88908c',
      );
      k.decor(
        `${room.id}/worktop-tools-${i}`,
        'box',
        b.max.x - 1.5,
        1.12,
        z - 0.4 + i * 0.7,
        0.18,
        0.2,
        0.35,
        'metal',
        'small',
      );
    }
    k.decor(
      `${room.id}/ceiling-light`,
      'lamp',
      x,
      b.max.y - 0.45,
      z,
      2,
      0.12,
      0.2,
      'metal',
      'overhead',
    );
    level.lights.push({ position: v(x, 4.4, z), intensity: 0.3 });
  }
  // Person-scale seams, handles, pallet slats, barrel bands and hatches.
  for (const s of [...level.solids!].filter((s) => s.id.includes('/dress-'))) {
    k.zone = s.zone;
    const { x, y, z } = s.position;
    if (s.shape === 'box') {
      for (let n = 0; n < 4; n++)
        k.decor(
          `${s.id}/slat-${n}`,
          'box',
          x - s.size.x * 0.4 + n * s.size.x * 0.26,
          y,
          z + s.size.z / 2 + 0.012,
          0.045,
          s.size.y * 0.9,
          0.025,
          s.surface === 'wood' ? 'wood' : 'metal',
          'surface',
        );
      k.decor(
        `${s.id}/handle`,
        'box',
        x,
        y + 0.1,
        z + s.size.z / 2 + 0.035,
        0.3,
        0.06,
        0.04,
        'metal',
        'small',
        undefined,
        '#73817e',
      );
      k.decor(
        `${s.id}/patch`,
        'box',
        x - 0.3,
        y,
        z + s.size.z / 2 + 0.014,
        0.4,
        0.18,
        0.025,
        'metal',
        'surface',
        undefined,
        '#455558',
      );
    } else {
      for (const yy of [y - s.size.y * 0.3, y + s.size.y * 0.3])
        k.decor(
          `${s.id}/band-${yy}`,
          'cylinder',
          x,
          yy,
          z,
          s.size.x + 0.02,
          0.06,
          s.size.z + 0.02,
          'metal',
          'surface',
          undefined,
          '#303e43',
        );
    }
  }
  // Worn lane edging along the primary routes.
  for (const route of level.routes!.filter((r) => r.kind === 'primary')) {
    k.zone = route.zone;
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1]!,
        b = route.points[i]!,
        length = Math.hypot(a.x - b.x, a.z - b.z);
      if (length < 30) continue;
      for (let t = 15; t < length; t += 24) {
        const x = a.x + ((b.x - a.x) * t) / length,
          z = a.z + ((b.z - a.z) * t) / length;
        const turn =
          Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? Math.PI / 2 : 0;
        for (const side of [-1, 1])
          k.decor(
            `${route.id}/lane-mark-${i}-${t}-${side}`,
            'box',
            x + (turn ? 0 : side * 4.4),
            0.012,
            z + (turn ? side * 4.4 : 0),
            turn ? 9 : 0.12,
            0.015,
            turn ? 0.12 : 9,
            'concrete',
            'surface',
            undefined,
            '#89918b',
          );
      }
    }
  }
  // Broken boards, rebar and notices stay below the decorative size threshold.
  for (const zone of level.zones) {
    k.zone = zone.id;
    const p = zone.position;
    for (let i = 0; i < 24; i++) {
      const x = p.x + Math.sin(i * 2.399) * (0.8 + i * 0.22),
        z = p.z + Math.cos(i * 2.399) * (0.8 + i * 0.22);
      k.decor(
        `${zone.id}/litter-${i}`,
        'box',
        x,
        0.03,
        z,
        0.25,
        0.04,
        0.13,
        'wood',
        'small',
        undefined,
        i % 3 ? '#4c595b' : '#7d8581',
        v(0, i * 0.17, 0),
      );
    }
  }
}
/** Vehicles, wagons, desks and pipe racks beside the lanes. Placed before the
 * architecture and loose cover, which keep clear of them. */
export function placeAssemblies(k: LevelKit) {
  // Purposeful machinery and wrecks beside reserved lanes: [zone, x, z, name,
  // forge family, turned to lie along x].
  const assemblies: [string, number, number, string, string, boolean][] = [
    ['entrance', 18, 66, 'truck', 'burnt-truck', true],
    ['entrance', -17, 26, 'cart', 'cart', true],
    ['tenements', -172, 3, 'truck', 'burnt-truck', true],
    ['tenements', -92, -32, 'workstation', 'winch', false],
    ['rail', -166, -233, 'freight', 'tank-wagon', true],
    ['rail', -116, -144, 'freight', 'hopper-wagon', true],
    ['pumps', -14, -173, 'pipes', 'pipe-rack', false],
    ['pumps', -14, -205, 'pipes', 'heat-exchanger', false],
    ['core', 101, 29, 'workstation', 'lathe-machine', false],
    ['core', 166, -7, 'pipes', 'power-hammer', false],
  ];
  for (const [zone, x, z, name, family, along] of assemblies) {
    const size = forgeFootprint(family);
    k.zone = zone;
    k.box(
      `${zone}/assembly-${name}-${x}-${z}/chassis`,
      x,
      0,
      z,
      along ? size.z : size.x,
      size.y,
      along ? size.x : size.z,
      'metal',
      true,
    );
    Object.assign(k.level.solids!.at(-1)!, {
      prop: `prop.${family}`,
      fallback: `prop.${family}`,
      yaw: along ? Math.PI / 2 : 0,
      tint: 0.5,
    });
  }
}
