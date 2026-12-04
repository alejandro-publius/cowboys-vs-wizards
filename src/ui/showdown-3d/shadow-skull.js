import * as T from "three";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";

const up = new T.Vector3(0, 1, 0);
const bone = new T.CylinderGeometry(.48, .60, 1, 7);
const tooth = new T.CapsuleGeometry(.38, .25, 3, 7);

function skullSurface(boneLight = 0) {
  return new T.ShaderMaterial({
    uniforms: {
      time: {value: 0},
      presence: {value: 1},
      spark: {value: 0},
      boneLight: {value: boneLight},
    },
    vertexShader: `
      varying vec3 viewNormal;
      varying vec3 viewDirection;
      varying vec3 surface;
      void main() {
        surface = position;
        viewNormal = normalize(normalMatrix * normal);
        vec4 place = modelViewMatrix * vec4(position, 1.0);
        viewDirection = normalize(-place.xyz);
        gl_Position = projectionMatrix * place;
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float presence;
      uniform float spark;
      uniform float boneLight;
      varying vec3 viewNormal;
      varying vec3 viewDirection;
      varying vec3 surface;
      void main() {
        vec3 n = normalize(viewNormal);
        float facing = abs(dot(n, normalize(viewDirection)));
        float rim = pow(1.0 - facing, 1.65);
        float flow = 0.5 + 0.5 * sin(surface.y * 5.6 + surface.z * 7.1
          + 1.5 * sin(surface.x * 5.7 - time * 4.3) + time * 3.4);
        float key = max(0.0, dot(n, normalize(vec3(-0.48, 0.82, 0.41))));
        float density = presence * (0.78 + 0.20 * rim);
        float stipple = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y) * 2.0, 4.0) * 0.25;
        if (density < stipple + 0.035) discard;
        vec3 jade = mix(vec3(0.021, 0.088, 0.066), vec3(0.145, 0.65, 0.31),
          0.30 * key + 0.22 * flow + 0.40 * rim);
        vec3 glow = vec3(0.37, 0.71, 0.47) * (0.50 * rim + 0.32 * spark + boneLight);
        gl_FragColor = vec4(jade + glow, ${EFFECT_COLOR_ALPHA});
      }
    `,
  });
}

function faceGeometry() {
  const face = new T.Shape();
  face.moveTo(0, 1.22);
  face.bezierCurveTo(.74, 1.20, .95, .82, .86, .33);
  face.bezierCurveTo(.79, .06, .73, -.02, .86, -.23);
  face.bezierCurveTo(.81, -.43, .59, -.43, .53, -.64);
  face.quadraticCurveTo(0, -.72, -.53, -.64);
  face.bezierCurveTo(-.59, -.43, -.81, -.43, -.86, -.23);
  face.bezierCurveTo(-.73, -.02, -.79, .06, -.86, .33);
  face.bezierCurveTo(-.95, .82, -.74, 1.20, 0, 1.22);
  for (const side of [-1, 1]) {
    const eye = new T.Path();
    eye.absellipse(side * .382, .246, .269, .287, 0, Math.PI * 2, false, side * -.18);
    face.holes.push(eye);
  }
  const nose = new T.Path();
  nose.moveTo(0, .076);
  nose.quadraticCurveTo(.283, -.32, .135, -.358);
  nose.quadraticCurveTo(0, -.293, -.135, -.358);
  nose.quadraticCurveTo(-.283, -.32, 0, .076);
  nose.closePath();
  face.holes.push(nose);
  const shape = new T.ExtrudeGeometry(face, {
    depth: .28, bevelEnabled: true, bevelSize: .057, bevelThickness: .066, bevelSegments: 2, curveSegments: 11,
  });
  const pos = shape.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, pos.getZ(i) + .32 + .21 * (1 - x * x) - .11 * (y - .35) ** 2);
  }
  shape.computeVertexNormals();
  return shape;
}

export function createShadowSkull(parent) {
  const root = new T.Group();
  root.name = "shadow-skull";
  root.visible = false;
  parent.add(root);
  const surface = skullSurface();
  const teeth = skullSurface(.49);
  const sockets = new T.MeshBasicMaterial({color: 0x0c241e});
  sockets.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a = " + EFFECT_COLOR_ALPHA + ";");
  };
  const sphere = new T.SphereGeometry(1, 38, 24);
  function part(group, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    group.add(mesh);
    return mesh;
  }
  part(root, sphere, surface, 0, .53, -.26, .875, .78, .79);
  part(root, faceGeometry(), surface, 0, 0, 0);
  for (const side of [-1, 1]) {
    // Recesses behind the through-holes keep the face readable in the rim light.
    part(root, sphere, sockets, side * .382, .246, .43, .267, .287, .07);
    part(root, sphere, surface, side * .631, -.222, .527, .218, .13, .16).rotation.z = -.43 * side;
  }
  part(root, sphere, sockets, 0, -.188, .441, .153, .176, .077);
  const jaw = new T.Group();
  jaw.name = "shadow-skull-jaw";
  jaw.position.set(0, -.18, -.04);
  root.add(jaw);
  const arch = new T.CatmullRomCurve3([
    new T.Vector3(-.627, .04, .12), new T.Vector3(-.599, -.51, .24), new T.Vector3(-.402, -.76, .49),
    new T.Vector3(0, -.77, .74), new T.Vector3(.402, -.76, .49), new T.Vector3(.599, -.51, .24),
    new T.Vector3(.627, .04, .12),
  ]);
  part(jaw, new T.TubeGeometry(arch, 35, .108, 10), surface, 0, 0, 0);
  for (const sign of [-1, 1]) {
    const a = new T.Vector3(sign * .59, -.54, .21);
    const b = new T.Vector3(sign * .44, -.73, .51);
    const span = b.clone().sub(a);
    const center = a.lerp(b, .5);
    const ridge = part(jaw, bone, surface, ...center, .24, span.length(), .226);
    ridge.quaternion.setFromUnitVectors(up, span.normalize());
  }
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * .104;
    const bend = Math.abs(x);
    part(root, tooth, teeth, x, -.704 + .012 * (i % 3), .853 - bend * .36, .111, .161 + (i % 2) * .022, .134);
    part(jaw, tooth, teeth, x * .887, -.666 - bend * .07, .809 - bend * .33, .099, .157, .114);
  }

  return {
    root,
    draw(point, scale, yaw, tilt, bite, time, presence, spark) {
      root.visible = presence > .02;
      root.position.copy(point);
      root.scale.setScalar(scale);
      root.rotation.set(tilt, yaw, .042 * Math.sin(time * 2.5));
      jaw.rotation.x = bite;
      for (const material of [surface, teeth]) {
        material.uniforms.time.value = time;
        material.uniforms.presence.value = presence;
        material.uniforms.spark.value = spark;
      }
    },
    clear() { root.visible = false; },
  };
}
