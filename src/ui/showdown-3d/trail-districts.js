// Landmarks sit behind the combat rows. Low walls and track ends carry their materials
// into the foreground without covering a playable pad at the opening camera angle.
import { formations, bluePine } from "./landmarks.js";

function track(b, points, gauge, sleeper, iron) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [endX, endZ] = points[i];
    const dx = endX - x, dz = endZ - z, length = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    for (let j = 0; j < Math.ceil(length / 0.53); j++) {
      const t = j / Math.ceil(length / 0.53);
      b.box(sleeper, x + t * dx, 0.05, z + t * dz, gauge + 0.44, 0.09, 0.21, 0, angle);
    }
    for (const side of [-1, 1]) {
      const offset = side * gauge / 2;
      b.box(iron, x + dx / 2 + offset * dz / length, 0.13, z + dz / 2 - offset * dx / length,
        0.09, 0.12, length + 0.07, 0, angle);
    }
  }
}

function lamp(b, x, z, y, color) {
  b.box(0x453740, x, y, z, 0.37, 0.54, 0.32);
  b.glow("box", color, x, y, z + 0.13, 0.24, 0.32, 0.15);
  b.box(0x5c4d50, x, y + 0.3, z, 0.49, 0.1, 0.44);
}

export function ravenMill(b) {
  const x = -4.2, z = -9.4;
  b.box(0x706052, x, 1.15, z, 4.6, 2.45, 2.25);
  for (let i = 0; i < 8; i++)
    b.box(i % 2 ? 0x82674c : 0x755941, x, 0.2 + i * 0.3, z + 1.15, 4.64, 0.26, 0.13);
  for (const side of [-1, 1])
    b.box(0x394c4e, x + side * 1.17, 2.8, z, 2.64, 0.22, 2.85, 0, 0, -side * 0.35);
  b.box(0x49392f, x - 0.72, 0.87, z + 1.24, 0.9, 1.7, 0.13);
  b.sign("SAW MILL", x + 0.69, 1.65, z + 1.24, 1.94, 0.46, "#475951", "#ead4a4");
  for (let i = 0; i < 5; i++)
    b.piece("round", 0x89664f, -7.5 + (i % 3) * 0.37, 0.2 + Math.floor(i / 3) * 0.32, -7.45, 0.39, 1.95, 0.39, Math.PI / 2);
  for (const [x, z] of [[-9, 7], [-10.6, 7.8], [10.3, 7.3]])
    bluePine(b, x, z, 1.25);
}

export function cemeteryGate(b) {
  // Two open gates lead into a row of burial niches beside the original crypt.
  for (const x of [-8.5, -4.7]) {
    b.box(0x63546c, x, 0.24, -6.9, 0.94, 0.48, 0.95);
    for (let i = 0; i < 5; i++)
      b.box(i % 2 ? 0x928194 : 0xa28fa0, x, 0.61 + i * 0.34, -6.9, 0.62, 0.32, 0.63);
    lamp(b, x, -6.9, 2.36, 0xb2dfcc);
    const side = x < -7 ? -1 : 1;
    for (let i = 1; i <= 8; i++) {
      const h = 1.51 - 0.045 * i;
      b.box(0x413e50, x + side * i * 0.25, h / 2, -6.9, 0.069, h, 0.08);
      b.piece("crystal", 0x726679, x + side * i * 0.25, h, -6.9, 0.17, 0.27, 0.16);
    }
    for (const h of [0.42, 1.04]) b.box(0x514556, x + side, h, -6.9, 2.1, 0.09, 0.1);
  }
  for (let i = 0; i < 6; i++) {
    const x = -11 + i * 1.32;
    b.box(0x887a8b, x, 1.11, -11.5, 1.29, 2.28, 1.38);
    b.box(0x4c4356, x, 1.16, -10.78, 0.86, 1.55, 0.09);
    b.box(0xb4a29d, x, 1.37, -10.72, 0.56, 0.22, 0.06);
    b.box(0x71657a, x, 2.34, -11.5, 1.39, 0.18, 1.57);
    b.box(0x857787, x + 0.26 * i, 0.2, 7.6, 1.41, 0.46, 0.59);
  }
}

function oreTipple(b) {
  const x = -2.4, z = -10.3;
  // Timber headframe, flared hopper and a chute over a loaded wagon.
  for (const dx of [-1.28, 1.28]) for (const dz of [-0.86, 0.86]) {
    b.box(0x635047, x + dx, 2.88, z + dz, 0.28, 5.76, 0.31);
    b.box(0xaa8260, x + dx, 0.22, z + dz, 0.75, 0.44, 0.73);
  }
  for (const dz of [-0.94, 0.94]) {
    b.box(0x947352, x, 2.62, z + dz, 3.12, 0.25, 0.25);
    for (const side of [-1, 1])
      b.box(0xa17a53, x, 1.37, z + dz, 0.17, 3.5, 0.20, 0, 0, side * 0.82);
    for (let row = 0; row < 5; row++)
      b.box(row % 2 ? 0x87553f : 0xa16a49, x, 3.05 + row * 0.31,
        z + dz, 1.15 + row * 0.51, 0.32, 0.25);
    b.box(0x56434a, x, 4.56, z + dz, 3.66, 0.18, 0.28);
  }
  for (const side of [-1, 1])
    b.box(0x515359, x + side * 0.92, 5.98, z, 2.18, 0.24, 2.69, 0, 0, -side * 0.40);
  lamp(b, x - 0.93, z + 1.12, 3.08, 0xffc477);
  const railZ = z + 1.22;
  for (const pier of [-2.4, 0.2, 2.8]) {
    for (const dz of [-0.55, 0.55])
      b.box(0x6a5145, pier, 1.05, railZ + dz, 0.22, 2.1, 0.23);
    b.box(0x997052, pier, 2.05, railZ, 0.34, 0.18, 1.66);
  }
  for (const dz of [-0.53, 0.53]) {
    b.box(0x795a46, 0.23, 1.86, railZ + dz, 6.08, 0.30, 0.19);
    b.box(0xb1a28c, 0.23, 2.20, railZ + dz, 6.08, 0.12, 0.12);
  }
  for (const wheelX of [-0.58, 0.58]) for (const dz of [-0.55, 0.55])
    b.piece("round", 0x35313b, wheelX, 2.45, railZ + dz, 0.53, 0.18, 0.53, Math.PI / 2);
  b.box(0x5d5556, 0, 2.81, railZ, 1.80, 0.51, 1.02);
  b.box(0x978b79, 0, 3.10, railZ, 2.03, 0.15, 1.15);
  for (let i = 0; i < 6; i++)
    b.piece("rock", i % 2 ? 0xb58058 : 0x835452, -0.60 + (i % 3) * 0.54,
      3.23 + 0.12 * (i % 2), railZ - 0.25 + Math.floor(i / 3) * 0.48, 0.64, 0.53, 0.57, 0, i);
}

export function impHollow(b) {
  oreTipple(b);
  formations(b, [0x513d42, 0x764b48, 0xa7674a], [
    [-13,-9,7,4.3,4,.3], [-8,-10.8,8,5.5,4,.6], [-3.5,-11,5.2,3.7,4,.2], [12,-10.5,8,4.2,4,.8],
    [-16,7,5,1.4,2,.3], [13,7.9,4,1.7,2.4,.3]]);
  const x = -7, z = -8.1;
  b.box(0x33262b, x, 1.28, z, 3.3, 2.6, 0.65);
  for (let i = 0; i < 3; i++) {
    const face = z + 0.34 + i * 0.41, width = 2.5 + i * 0.35, h = 2.05 + i * 0.2;
    for (const side of [-1, 1]) b.box(0x8c6648, x + side * width / 2, h / 2, face, 0.26, h, 0.28);
    b.box(0xaa8054, x, h, face, width + 0.48, 0.24, 0.35);
  }
  lamp(b, x - 1.63, z + 1.32, 1.85, 0xffb153);
  track(b, [[x, z], [-7,-5.7], [-11,-5.7], [-15.4,-3]], 0.92, 0x785c47, 0x858384);
  for (const x of [3.1, 5.7]) {
    b.box(0x794d40, x, 1.35, -8.65, 2.38, 2.7, 2.1);
    b.box(0x543a36, x, 0.93, -7.53, 1.42, 1.46, 0.19);
    b.glow("box", 0xf99a51, x, 0.73, -7.41, 1.05, 0.72, 0.09);
    for (let j = -1; j <= 1; j++) b.box(0x4d3435, x + j * 0.31, 0.81, -7.35, 0.09, 0.94, 0.07);
    for (let i = 0; i < 4; i++) b.box(i % 2 ? 0x754d45 : 0x875e50, x, 2.86 + i * 0.52, -8.75, 1.52 - i * 0.17, 0.55, 1.49 - i * 0.16);
  }
  // The winding house pays out cable over a loaded ore wagon.
  for (const x of [-11.3, -9.55]) {
    b.box(0x6b4b3c, x, 1.68, -6.28, 0.19, 3.52, 0.24);
    b.box(0x916b48, x, 1.72, -6.81, 0.18, 3.58, 0.2, 0.28);
  }
  b.box(0xac8153, -10.42, 3.41, -6.55, 2.2, 0.28, 1.35);
  b.piece("round", 0x675856, -10.41, 3.75, -6.44, 0.84, 1.02, 0.84, 0, 0, Math.PI / 2);
  b.box(0x54434a, -10.41, 2.18, -5.92, 0.055, 2.71, 0.055);
  for (const x of [-10.85,-9.96])
    b.piece("round", 0x4c4649, x, 0.29, -5.26, 0.42, 0.15, 0.42, Math.PI/2);
  b.box(0x716461, -10.41, 0.62, -5.67, 1.61, 0.58, 0.92);
  for (let i = 0; i < 5; i++) b.piece("rock", i%2 ? 0x7c4f4f : 0xbc8062,
    -11 + i*0.27, 0.96 + i%2*0.1, -5.67, 0.44, 0.43, 0.49, 0, i);
  for (const [x,z] of [[-7.8,7.2],[-6,7.4],[9.5,7.6]]) {
    b.box(0x7c5641,x,0.27,z,1.46,0.55,0.68);
    for (const dx of [-0.48,0.48]) b.box(0x524b4c,x+dx,0.28,z,0.12,0.6,0.74);
  }
  for (let i=0; i<21; i++) {
    const x=3.3 + 0.12*i + Math.sin(i*0.66)*0.4, z=-7.2+i*0.32;
    b.box(0x583e3f,x,0.016,z,0.45,0.035,0.38);
    b.box(i%3 ? 0xb56d49 : 0xd58a52,x,0.039,z,0.14,0.019,0.37);
  }
}

export function hexedMile(b) {
  const shades = [0x63677c, 0x7e8493, 0x565b74];
  for (let row = 0; row < 29; row++) {
    const z = 8.5 - row * 0.87, x = 0.55 * Math.sin(z * 0.31);
    for (let col = -1; col <= 1; col++)
      b.box(shades[(row + col + 1) % 3], x + col * 0.88, 0.021, z, 0.85, 0.05, 0.83, 0, 0.035 * Math.sin(row));
  }
  for (const [z, width, h] of [[-7.7, 5.3, 3.35], [-11.3, 4.6, 3.1], [-15.2, 4.2, 2.83]]) {
    for (const side of [-1, 1]) {
      const x = side * width / 2;
      b.box(0x53526c, x, 0.26, z, 0.97, 0.53, 0.99);
      for (let k = 0; k < 5; k++) b.box(k % 2 ? 0x74748b : 0x686a80, x, 0.53 + k * h / 5, z, 0.68, h / 5 - 0.04, 0.77);
      b.glow("crystal", 0xb3c4f1, x, h - 0.36, z + 0.41, 0.21, 0.44, 0.11);
    }
    b.box(0x5d586f, 0, h + 0.08, z, width + 1.09, 0.48, 0.99);
    b.box(0x9991a4, 0, h + 0.37, z, width + 1.3, 0.12, 1.12);
    b.piece("crystal", 0x9d93b7, 0, h + 0.8, z, 0.75, 1.08, 0.72);
  }
  for (const [x,z,h] of [[-10,-9,3.1],[9,-9,3.7],[-8,-13,4.8],[12,-12,4.2],[-12,6.7,1.3],[8,8.5,1.5]])
    bluePine(b, x, z, h);
  // The ruined tollhouse repeats the road's arch profile in the side elevation.
  for (const side of [-1,1]) {
    const x=side*7.5, z=-8.1;
    b.box(0x555668,x,0.19,z,3.28,0.46,2.8);
    for (let row=0; row<4; row++) for (let col=0; col<4-row%2; col++)
      b.box(shades[(row+col)%3], x+(col-1.5+row%2*0.49)*0.78,0.58+row*0.44,z-0.69,0.75,0.42,0.61);
    for (const dx of [-1.15,1.15]) {
      b.box(0x646978,x+dx,1.08,z+0.66,0.44,2.03,0.46);
      b.box(0x9aa19d,x+dx,2.12,z+0.66,0.64,0.18,0.65);
    }
    b.box(0x504d63,x,2.32,z,2.9,0.25,2.16,-0.08);
    lamp(b,x,1.0+z,1.46,0xb2cddd);
    for (let j=0;j<6;j++) b.box(shades[j%3],x+side*j*0.92,0.24,6.7,0.88,0.5,0.56);
  }
}

function ruinedViaduct(b) {
  const z = -10.9;
  // Broken elevated road above the fossil beds. The surviving arch frames the ridge.
  for (const [x, height] of [[-1.2, 5.6], [2.8, 7.25], [6.8, 7.25], [10.8, 5.2]]) {
    const courses = Math.floor(height / 0.58);
    for (let row = 0; row < courses; row++) {
      const w = row < 3 ? 1.76 : 1.25, h = 0.58;
      b.box(row % 3 ? 0x5c6675 : 0x78828a, x, (row + 0.5) * h, z, w, h - 0.024, 1.79);
      if (row % 3 === 0) b.box(0x8b9798, x, (row + 1) * h, z, w + 0.14, 0.11, 1.89);
    }
  }
  for (const [center, spans] of [[0.8, [0, 1, 2, 6, 7, 8]], [4.8, [0,1,2,3,4,5,6,7,8]], [8.8, [0,1,2,7,8]]]) {
    for (const index of spans) {
      const angle = (index + 0.5) * Math.PI / 9;
      b.box(index === 4 ? 0xb1ac97 : index % 2 ? 0x929a99 : 0x737e88,
        center + 2 * Math.cos(angle), 5.06 + 2 * Math.sin(angle), z, 0.63, 0.74, 1.72, 0, 0, angle - Math.PI / 2);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = 2.41 + i * 0.66;
    b.box(i % 2 ? 0x828b90 : 0x959e9a, x, 7.35, z, 0.64, 0.35, 1.95);
    if (i % 2 === 0) b.box(0x697580, x, 7.77, z - 0.74, 0.62, 0.54, 0.40);
  }
  // A bronze standard and its torn swallowtail catch the nest's jade highlights.
  b.box(0x6f5951, 6.83, 8.51, z, 0.14, 2.08, 0.15);
  b.box(0xbba37a, 6.09, 9.35, z, 1.61, 0.10, 0.16);
  for (let i = 0; i < 5; i++) {
    const h = [1.24, 1.04, 0.87, 1.25, 1.62][i];
    b.box(i % 2 ? 0x518479 : 0x6d9b8b, 5.46 + i * 0.27, 9.26 - h / 2,
      z + 0.09 + 0.07 * (i % 2), 0.29, h, 0.11);
  }
}

export function dragonsRoost(b) {
  ruinedViaduct(b);
  formations(b, [0x414657, 0x5b6274, 0x828697], [
    [-10,-12,8,6.7,5,.3], [-6,-11,6,4.1,5,.5], [2,-12.8,6.4,3.1,4.3,.2], [8,-12.5,6.6,4.2,3.9,.75],
    [13,-9,6.5,4.6,4,.25], [-13,7.5,4,1.7,2,.3], [12,8,4.4,1.25,2.5,.6]]);
  // The ribs rise out of layered rock and curve over a clutch of eggs.
  const x = 4, z = -7.9;
  b.piece("round", 0x685347, x, 0.37, z, 3.7, 0.78, 2.4);
  for (let i = 0; i < 23; i++) {
    const a = i * 2 * Math.PI / 23;
    b.box(i % 2 ? 0x8f7962 : 0x6c594e, x + 1.63 * Math.cos(a), 0.81 + 0.09 * (i % 3), z + Math.sin(a), 0.87, 0.14, 0.16, 0, -a - Math.PI/2);
  }
  for (const [dx,dz,h] of [[-0.62,0.15,1.05],[0.13,-0.18,1.38],[0.77,0.32,0.95]])
    b.piece("rock", 0xa0b8b1, x + dx, 0.69 + h / 2, z + dz, 0.67, h, 0.69, 0, dx, dx * 0.25);
  for (let rib = 0; rib < 5; rib++) {
    const dz = -6.8 - rib * 1.1;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const a = (i + 0.5) * 0.305;
        b.box(i % 2 ? 0xc2b1a4 : 0xb2a19b, -4.0 + side * 2.45 * Math.cos(a), 0.1 + 3.4 * Math.sin(a), dz,
          0.42 - i * 0.065, 1.14 - i * 0.1, 0.49 - i * 0.065, 0, 0, side * a);
      }
    }
  }
  // A broken watchtower overlooks the roost. The switchback climbs to its landing.
  const tx=10, tz=-7.8;
  for (let row=0; row<7; row++) {
    const count=row<4 ? 12 : (row===6 ? 5 : 8);
    for (let j=0;j<count;j++) {
      const a=(j+(row%2)*0.5)*Math.PI/6;
      b.box(row%3 ? 0x75818b : 0x939b9c,tx+1.4*Math.cos(a),0.21+row*0.43,
        tz+1.4*Math.sin(a),0.73,0.408,0.4,0,Math.PI/2-a);
    }
  }
  for (let i=0;i<10;i++) b.box(i%2 ? 0x8d9297 : 0x7b828a,
    7.1+i*0.31,0.035+i*0.055,-5.3-i*0.19,1.11,0.1+i*0.1,0.39,0,0.51);
  for (const [x,z] of [[-8,-6],[8,-5.65],[-10,6.5],[8.9,6.8]]) {
    b.box(0x57616d,x,0.3,z,0.78,0.66,0.78);
    b.piece("round",0x635141,x,0.71,z,0.86,0.21,0.86);
    b.glow("crystal",0xf4be72,x,0.99,z,0.27,0.55,0.28,0,0,0.11);
  }
}

export function millWheel(b) {
  const x = -1.74, z = -8.21;
  b.box(0x51493c, x, 0.45, z - 0.25, 0.27, 1.26, 0.37);
  return {center: [x, 1.02, z], build(wheel) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      wheel.box(0xa07a51, 1.05 * Math.cos(a), 1.05 * Math.sin(a), 0, 0.17, 0.57, 0.59, 0, 0, a);
      if (i < 6) wheel.box(0x624c41, 0, 0, 0, 2.09, 0.1, 0.16, 0, 0, a);
    }
    wheel.piece("round", 0x8d7969, 0, 0, 0.13, 0.39, 0.57, 0.39, Math.PI / 2);
  }, move(group, ms) { group.rotation.z = ms * 0.00027; }};
}

function driftingLights(points, color, rise) {
  return () => ({center: [0, 0, 0], build(lights) {
    for (const [x,y,z] of points) lights.glow("crystal", color, x, y, z, 0.12, 0.18, 0.11);
  }, move(group, ms) {
    group.position.x = 0.13 * Math.sin(ms * 0.00073);
    group.position.y = rise * (1 + Math.sin(ms * 0.00093)) / 2;
  }});
}

export const gateLights = driftingLights([[-8,1.1,-7.1],[-6.7,0.64,-8.3],[-5.3,1.37,-7.35]], 0xc1e4d5, 0.35);
export const furnaceSparks = driftingLights([[2.95,4.65,-8.74],[3.33,4.91,-8.71],[5.81,4.71,-8.71]], 0xf6ba78, 0.55);
export const mileLights = driftingLights([[-1.37,1.48,-7.7],[1.1,2.17,-11.2],[-0.19,1.86,-15]], 0xc4b7ef, 0.39);
export const nestLights = driftingLights([[3.36,1.72,-7.7],[4.1,2.06,-8.04],[4.82,1.64,-7.54]], 0xc0e2d0, 0.16);
