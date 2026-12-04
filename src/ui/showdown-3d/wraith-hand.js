import * as T from "three";

const Y = new T.Vector3(0, 1, 0);
const tube = new T.CylinderGeometry(.43, .56, 1, 5);
const talon = new T.ConeGeometry(.52, 1, 5);
const digits = [
  {x: -.61, length: 1.12, spread: -.39},
  {x: -.21, length: 1.52, spread: -.17},
  {x: .22, length: 1.65, spread: .16},
  {x: .61, length: 1.31, spread: .36},
];
const segments = [.41, .35, .24];

export function createSpectralHand(parent, ink) {
  const root = new T.Group();
  root.name = "hollow-star-hand";
  root.visible = false;
  parent.add(root);
  const shade = ink(0x47305a);
  const rim = ink(0x8cdeab);
  const tip = ink(0xe4ffcf);

  function mesh(geometry, material) {
    const node = new T.Mesh(geometry, material);
    root.add(node);
    return node;
  }

  const shape = new T.Shape();
  shape.moveTo(-.53, -.60);
  shape.lineTo(.43, -.60);
  shape.lineTo(.79, -.19);
  shape.lineTo(.68, .60);
  shape.lineTo(-.65, .60);
  shape.lineTo(-.79, .20);
  shape.closePath();
  const palm = new T.ExtrudeGeometry(shape, {depth: .18, bevelSize: .11, bevelThickness: .09, bevelSegments: 1});
  const palmRim = mesh(palm, rim);
  palmRim.scale.set(1.09, 1.08, 1);
  palmRim.position.z = -.073;
  mesh(palm, shade);
  const wrist = mesh(tube, shade);
  const wristEdge = mesh(tube, rim);
  const fingers = digits.map(() => ({
    bones: segments.map(() => [mesh(tube, rim), mesh(tube, shade)]),
    claw: mesh(talon, tip),
  }));
  const thumb = [mesh(tube, rim), mesh(tube, shade), mesh(tube, rim), mesh(tube, shade), mesh(talon, tip)];
  const veins = [-.35, 0, .35].map(() => mesh(tube, rim));
  const start = new T.Vector3(), end = new T.Vector3(), direction = new T.Vector3();
  const volume = new T.Color();

  function place(part, a, b, width) {
    direction.subVectors(b, a);
    const len = direction.length();
    part.position.copy(a).lerp(b, .5);
    part.quaternion.setFromUnitVectors(Y, direction.normalize());
    part.scale.set(width, len + width * .17, width);
  }
  function joint(outside, inside, a, b, width) {
    place(outside, a, b, width);
    outside.position.z -= .068;
    place(inside, a, b, width * .81);
  }
  function tint(palette) {
    rim.color.setHex(palette[1]);
    tip.color.setHex(palette[2]);
    volume.setHex(0x20182f).lerp(new T.Color(palette[0]), .52);
    shade.color.copy(volume);
  }

  function draw(point, axis, reveal, curl, lift, slam, vanish) {
    root.visible = reveal > .01 && vanish < .995;
    if (!root.visible) return;
    const scale = (.74 + .39 * reveal) * (1 - vanish * .72);
    root.position.set(point.x + axis.x * (.39 - .27 * curl), .14 + 1.21 * reveal + .66 * lift - .86 * slam,
      point.z - .59 + axis.z * .28);
    root.rotation.set(.05 + .18 * slam, axis.x * -.21, -axis.x * (.13 * (1 - curl) + .17 * slam));
    root.scale.setScalar(scale);
    start.set(axis.x * .24, (.175 - root.position.y) / scale, -.085);
    end.set(0, -.53, .05);
    joint(wristEdge, wrist, start, end, .81);

    for (let f = 0; f < fingers.length; f++) {
      const finger = fingers[f], digit = digits[f];
      start.set(digit.x, .53 - .11 * Math.abs(digit.x), .085);
      for (let i = 0; i < segments.length; i++) {
        const len = digit.length * segments[i];
        const bend = curl * (.69 + .65 * i) + .12 * i;
        end.copy(start).add(new T.Vector3(digit.spread * len * (1 - .86 * curl), Math.cos(bend) * len, Math.sin(bend) * len));
        joint(...finger.bones[i], start, end, .36 - i * .058);
        if (i === segments.length - 1) {
          const point = end.clone().addScaledVector(direction.subVectors(end, start).normalize(), .22);
          place(finger.claw, end, point, .19);
        }
        start.copy(end);
      }
    }
    const thumbStart = new T.Vector3(-.65, -.29, .17);
    const thumbMid = new T.Vector3(-1.02, -.03, .28 + .36 * curl);
    const thumbEnd = new T.Vector3(-.92 + .58 * curl, .28 - .17 * curl, .37 + .64 * curl);
    joint(thumb[0], thumb[1], thumbStart, thumbMid, .44);
    joint(thumb[2], thumb[3], thumbMid, thumbEnd, .34);
    end.copy(thumbEnd).addScaledVector(direction.subVectors(thumbEnd, thumbMid).normalize(), .23);
    place(thumb[4], thumbEnd, end, .21);

    veins.forEach((vein, i) => {
      start.set((i - 1) * .22, -.34, .205);
      end.set((i - 1) * .44, .35 - i * .042, .217);
      place(vein, start, end, .033);
    });
  }
  return {draw, tint, clear: () => { root.visible = false; }};
}
