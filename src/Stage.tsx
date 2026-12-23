import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLayoutEffect, useMemo, useRef } from "react";
import { layers } from "./recipe";
import { mobile, sample, smooth, mix, type Shot } from "./motion";

function texture(shadow = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d")!;
  if (shadow) {
    const grad = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    grad.addColorStop(0, "#300d02");
    grad.addColorStop(0.55, "#411304bd");
    grad.addColorStop(0.8, "#54230c42");
    grad.addColorStop(1, "#55190000");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  } else {
    ctx.fillStyle = "#fff4d6";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++)
        if ((i + j) % 2) {
          ctx.fillStyle = "#db412f";
          ctx.fillRect(i * 64, j * 64, 64, 64);
        }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export type Driver = {
  shot: Shot;
  draw: () => void;
};
function Product({ driver, ready }: { driver: Driver; ready: () => void }) {
  const model = useGLTF(
    "/models/05-stack" + (mobile ? "-mobile" : "") + ".glb",
  );
  const { gl, scene, invalidate, camera: glCamera } = useThree();
  const rig = useMemo(() => {
    const root = new T.Group(),
      food = new T.Group();
    root.add(food);
    const templates = layers.map((name) =>
      model.scene.getObjectByName(name)!.clone(),
    );
    const size = new T.Box3()
      .setFromObject(model.scene)
      .getSize(new T.Vector3());
    const paper = texture(),
      shade = texture(true);
    const plane = new T.PlaneGeometry(1, 1);
    function sheet(parent: T.Group, map: T.Texture, w: number, h: number) {
      const m = new T.Mesh(
        plane,
        new T.MeshBasicMaterial({
          map,
          side: T.DoubleSide,
          transparent: map === shade,
          depthWrite: map !== shade,
          toneMapped: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.scale.set(w, h, 1);
      parent.add(m);
      return m;
    }
    const base = sheet(root, paper, 3.28, 3.28);
    base.rotation.z = 0.72;
    base.position.y = -0.023;
    const floor = sheet(root, shade, 3.28, 2.84);
    floor.position.set(0.1, -0.036, -0.04);
    floor.material.opacity = 0.31;
    const contact = sheet(root, shade, 2.86, 2.61);
    contact.material.opacity = 0.76;
    contact.position.y = -0.014;
    const panels = Array.from({ length: 4 }, (_, i) => {
      const axis = new T.Group(),
        hinge = new T.Group(),
        lid = new T.Group();
      root.add(axis);
      axis.rotation.y = 0.72 + (i * Math.PI) / 2;
      axis.add(hinge);
      hinge.position.z = 1.64;
      hinge.add(lid);
      const wall = sheet(hinge, paper, 3.28, 1),
        flap = sheet(lid, paper, 3.28, 1.78);
      wall.material.color.setScalar(i % 2 ? 0.78 : 0.58);
      flap.material.color.setScalar(0.82 + i * 0.06);
      flap.position.z = 0.89;
      return { axis, hinge, lid, wall };
    });
    const stream = new T.Mesh(
      new T.CylinderGeometry(0.043, 0.079, 1, 16),
      new T.MeshStandardMaterial({ color: 0xffae75, roughness: 0.38 }),
    );
    food.add(stream);
    const pool = new Map<string, { group: T.Object3D; shadow: typeof floor }>();
    function get(name: (typeof layers)[number], key: string) {
      let part = pool.get(key);
      if (!part) {
        const group = templates[layers.indexOf(name)].clone();
        group.traverse((o) => {
          o.castShadow = true;
          o.receiveShadow = true;
        });
        food.add(group);
        const shadow = sheet(food, shade, 2.55, 2.55);
        part = { group, shadow };
        pool.set(key, part);
      }
      return part;
    }
    layers.forEach((n) => get(n, n + 0));
    return {
      root,
      food,
      size,
      get,
      pool,
      base,
      panels,
      stream,
      dispose() {
        pool.forEach((v) => v.shadow.material.dispose());
        for (const m of [
          base,
          floor,
          contact,
          ...panels.flatMap((p) => [p.wall, p.lid.children[0] as typeof floor]),
        ])
          m.material.dispose();
        plane.dispose();
        paper.dispose();
        shade.dispose();
        stream.geometry.dispose();
        stream.material.dispose();
      },
    };
  }, [model]);
  useLayoutEffect(() => {
    const room = new RoomEnvironment(),
      pm = new T.PMREMGenerator(gl);
    const env = pm.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.18;
    pm.dispose();
    room.dispose();
    driver.draw = invalidate;
    let active = true;
    gl.compile(scene, glCamera);
    document.fonts.ready.then(() => {
      if (active) {
        invalidate();
        requestAnimationFrame(() => {
          if (active) ready();
        });
      }
    });
    return () => {
      active = false;
      env.dispose();
      scene.environment = null;
      rig.dispose();
    };
  }, [rig]);

  useFrame(({ camera, size }) => {
    const { shot } = driver;
    const f = sample(shot),
      { food, root, get, pool, stream, panels } = rig;
    const counts: Record<string, number> = {};
    pool.forEach((v) => (v.group.visible = v.shadow.visible = false));
    stream.visible = false;
    const closing = smooth((f.wrap - 0.48) / 0.95);
    food.rotation.z = -0.36 * f.lean;
    food.scale.y = 1 - f.ripple - 0.19 * f.lean;
    root.rotation.y = shot.yaw * (1 - closing);
    f.parts.forEach(({ name, pos, visible, spin, tilt, squash, pour }, i) => {
      if (!visible) return;
      const count = counts[name] ?? 0;
      counts[name] = count + 1;
      const { group, shadow } = get(name, name + count);
      group.visible = true;
      group.position.y = pos;
      group.position.x = f.lean * Math.sin(i * 2) * 0.19;
      group.rotation.set(0, spin + count * 0.47, tilt);
      group.scale.set(1, squash, 1);
      if (pour > 0) {
        stream.visible = true;
        stream.scale.y = 0.67 * Math.sin(Math.PI * pour);
        stream.position.set(
          0.25 * Math.sin(pour * 7),
          pos + stream.scale.y / 2,
          0.42,
        );
        group.scale.setScalar(1 - 0.81 * smooth(pour));
      }
      if (i) {
        shadow.visible = true;
        shadow.position.y = pos - 0.018;
        shadow.material.opacity = 0.18;
      }
    });
    rig.base.visible = f.wrap > 0.58;
    rig.base.scale.setScalar(3.28 * smooth((f.wrap - 0.58) / 0.3));
    const h = f.height + 0.07;
    panels.forEach(({ axis, hinge, lid, wall }, i) => {
      axis.visible = f.wrap > 0.57;
      const rise = smooth((f.wrap - 0.57 - i * 0.105) / 0.63);
      const length = (h + i * 0.012) * rise ** 3;
      hinge.rotation.x = (-rise * Math.PI) / 2;
      wall.scale.y = length;
      wall.position.z = length / 2;
      lid.position.z = length;
      lid.rotation.x =
        (-Math.PI / 2) * smooth((f.wrap - 1.2 - i * 0.115) / 0.44);
      lid.scale.z = smooth((f.wrap - 1.2 - i * 0.115) / 0.44);
    });
    const ratio = size.width / size.height;
    const span = Math.max(f.height + 0.8, (rig.size.x * 1.32) / ratio);
    const view = mix(span, Math.max(6.6, h + 3.6, 5.95 / ratio), closing);
    const angle = mix(
      0.208 - 0.15 * smooth((f.height - 2.25) / 3),
      1.53,
      smooth((f.wrap - 0.64) / 1.36),
    );
    const d = view / (2 * Math.tan(Math.PI / 20)),
      y = f.height * mix(0.458, 0.49, smooth((f.height - 3) / 2));
    camera.position.set(
      d * Math.sin(0.224) * Math.cos(angle),
      y + d * Math.sin(angle),
      d * Math.cos(0.224) * Math.cos(angle),
    );
    camera.lookAt(0, y, 0);
  });
  return <primitive object={rig.root} dispose={null} />;
}
export default function Stage({
  driver,
  ready,
  fail,
}: {
  driver: Driver;
  ready: () => void;
  fail: () => void;
}) {
  const x = useRef<number | null>(null);
  return (
    <div
      className="stage"
      onPointerDown={(e) => {
        x.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onLostPointerCapture={() => (x.current = null)}
      onPointerMove={(e) => {
        if (x.current !== null) {
          driver.shot.yaw += (e.clientX - x.current) * 0.011;
          x.current = e.clientX;
          driver.draw();
        }
      }}
    >
      <Canvas
        shadows="soft"
        frameloop="demand"
        camera={{ fov: 18, far: 200 }}
        dpr={[1, mobile ? 1.5 : 2]}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: T.ACESFilmicToneMapping,
        }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 0.79;
          gl.domElement.addEventListener("webglcontextlost", fail);
        }}
      >
        <hemisphereLight args={[0xfff9ef, 0xffdfcd, 0.69]} />
        <directionalLight
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-normalBias={0.012}
          shadow-bias={-0.0004}
          shadow-camera-top={6}
          shadow-camera-bottom={-3}
          position={[-4, 7, 4]}
          intensity={2.25}
          color="#fff2db"
        />
        <directionalLight position={[3, 2, 5]} intensity={0.48} />
        <directionalLight
          position={[2, 4, -4]}
          intensity={3.1}
          color="#ffddb1"
        />
        <Product driver={driver} ready={ready} />
      </Canvas>
    </div>
  );
}
