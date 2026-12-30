import { useEffect, useRef, useState } from "react";

interface ProductHero3DProps {
  className?: string;
}

/**
 * Lazy-mounted Three.js floating botanical serum/cream product sculpture.
 * Automatically falls back to an elegant CSS layered bottle visual on low-power/no-WebGL devices.
 */
export function ProductHero3D({ className }: ProductHero3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Mobile / reduced motion fallback for crisp performance
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const isSmallScreen = typeof window !== "undefined" && window.innerWidth < 520;
    if (prefersReduced || isSmallScreen) {
      setFallback(true);
      return;
    }

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    import("three")
      .then((THREE) => {
        if (cancelled || !el) return;

        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        } catch {
          setFallback(true);
          return;
        }

        const width = el.clientWidth || 460;
        const height = el.clientHeight || 460;
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
        camera.position.set(0, 0.6, 8.2);

        // Lighting
        const ambient = new THREE.AmbientLight(0xfaf8f3, 1.3);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
        keyLight.position.set(5, 8, 6);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xa8c0aa, 1.6);
        rimLight.position.set(-6, 3, -4);
        scene.add(rimLight);

        const sageFill = new THREE.PointLight(0x7a9b7e, 1.4, 18);
        sageFill.position.set(0, -3, 4);
        scene.add(sageFill);

        // Materials
        const forestGlass = new THREE.MeshPhysicalMaterial({
          color: 0x1b3b2b,
          roughness: 0.16,
          metalness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          reflectivity: 0.9,
        });

        const sageFrosted = new THREE.MeshPhysicalMaterial({
          color: 0x8ea991,
          roughness: 0.32,
          metalness: 0.04,
          clearcoat: 0.5,
        });

        const creamMat = new THREE.MeshPhysicalMaterial({
          color: 0xfaf8f3,
          roughness: 0.28,
          metalness: 0.02,
          clearcoat: 0.3,
        });

        const brassMat = new THREE.MeshStandardMaterial({
          color: 0xcab07b,
          roughness: 0.25,
          metalness: 0.85,
        });

        const group = new THREE.Group();
        scene.add(group);

        // 1. Tall Hero Serum Bottle (Center)
        const serum = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.72, 2.35, 40),
          forestGlass,
        );
        const shoulder = new THREE.Mesh(
          new THREE.SphereGeometry(0.68, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
          forestGlass,
        );
        shoulder.position.y = 1.17;
        const label = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 0.715, 1.05, 40, 1, true),
          creamMat,
        );
        label.position.y = -0.05;
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.3, 0.26, 32),
          brassMat,
        );
        collar.position.y = 1.78;
        const dropper = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.18, 0.38, 12, 20),
          creamMat,
        );
        dropper.position.y = 2.18;
        serum.add(body, shoulder, label, collar, dropper);
        serum.position.set(0, 0.1, 0.2);
        serum.rotation.z = -0.06;
        group.add(serum);

        // 2. Cream Jar (Right Front)
        const jar = new THREE.Group();
        const jarBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.86, 0.82, 0.92, 40),
          creamMat,
        );
        const jarLid = new THREE.Mesh(
          new THREE.CylinderGeometry(0.89, 0.89, 0.28, 40),
          sageFrosted,
        );
        jarLid.position.y = 0.56;
        const jarRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.87, 0.025, 12, 40),
          brassMat,
        );
        jarRing.rotation.x = Math.PI / 2;
        jarRing.position.y = 0.42;
        jar.add(jarBase, jarLid, jarRing);
        jar.position.set(1.55, -0.85, 0.9);
        jar.rotation.y = 0.3;
        group.add(jar);

        // 3. Mist Tube (Left Back)
        const mist = new THREE.Group();
        const mistBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.48, 2.05, 36),
          sageFrosted,
        );
        const mistCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 0.55, 36),
          creamMat,
        );
        mistCap.position.y = 1.3;
        mist.add(mistBody, mistCap);
        mist.position.set(-1.5, -0.15, -0.65);
        mist.rotation.z = 0.12;
        group.add(mist);

        // Floating Botanical Rings & Spheres
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.55, 0.018, 16, 80),
          new THREE.MeshBasicMaterial({ color: 0x7a9b7e, transparent: true, opacity: 0.42 }),
        );
        ring.rotation.x = Math.PI / 2.6;
        ring.rotation.y = 0.2;
        group.add(ring);

        const orbs: Array<{ mesh: InstanceType<typeof THREE.Mesh>; speed: number; phase: number }> = [];
        for (let i = 0; i < 6; i++) {
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.08 + (i % 3) * 0.05, 20, 20),
            i % 2 === 0 ? sageFrosted : brassMat,
          );
          const angle = (i / 6) * Math.PI * 2;
          orb.position.set(Math.cos(angle) * 2.4, Math.sin(angle * 2) * 1.1, Math.sin(angle) * 1.4);
          group.add(orb);
          orbs.push({ mesh: orb, speed: 0.7 + i * 0.12, phase: angle });
        }

        let targetX = 0;
        let targetY = 0;
        const onPointerMove = (e: PointerEvent) => {
          const rect = el.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          targetX = nx * 0.55;
          targetY = ny * 0.35;
        };
        window.addEventListener("pointermove", onPointerMove, { passive: true });

        const onResize = () => {
          if (!el) return;
          const w = el.clientWidth || 460;
          const h = el.clientHeight || 460;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener("resize", onResize);

        let raf = 0;
        const clock = new THREE.Clock();
        const animate = () => {
          raf = requestAnimationFrame(animate);
          const t = clock.getElapsedTime();

          group.rotation.y += (t * 0.18 + targetX - group.rotation.y) * 0.04;
          group.rotation.x += (targetY - group.rotation.x) * 0.04;

          serum.position.y = 0.1 + Math.sin(t * 1.1) * 0.12;
          jar.position.y = -0.85 + Math.sin(t * 1.3 + 1.2) * 0.09;
          mist.position.y = -0.15 + Math.sin(t * 0.95 + 2.4) * 0.11;
          ring.rotation.z = t * 0.08;

          for (const o of orbs) {
            o.mesh.position.y += Math.sin(t * o.speed + o.phase) * 0.0025;
          }

          renderer.render(scene, camera);
        };
        animate();

        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("resize", onResize);
          renderer.dispose();
          if (renderer.domElement.parentNode === el) {
            el.removeChild(renderer.domElement);
          }
        };
      })
      .catch(() => {
        setFallback(true);
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  if (fallback) {
    return (
      <div className={className} style={{ display: "grid", placeItems: "center", width: "100%", height: "100%" }}>
        <div
          style={{
            position: "relative",
            width: 300,
            height: 340,
            borderRadius: 32,
            background: "radial-gradient(circle at 30% 25%, #e6efe6, #faf8f3 65%)",
            border: "1px solid #d9e4da",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 38,
            gap: 14,
            boxShadow: "0 30px 60px rgba(27,59,43,0.12)",
          }}
        >
          <div style={{ width: 62, height: 165, borderRadius: 24, background: "linear-gradient(180deg, #a8c0aa, #7a9b7e)", boxShadow: "0 14px 24px rgba(27,59,43,0.18)" }} />
          <div style={{ width: 82, height: 215, borderRadius: 28, background: "linear-gradient(180deg, #234b36, #1b3b2b)", boxShadow: "0 18px 32px rgba(27,59,43,0.28)", position: "relative" }}>
            <div style={{ position: "absolute", top: 68, left: 10, right: 10, height: 74, borderRadius: 10, background: "#faf8f3" }} />
          </div>
          <div style={{ width: 78, height: 92, borderRadius: 22, background: "linear-gradient(180deg, #ffffff, #ece6d9)", border: "1px solid #d7d0c2", boxShadow: "0 14px 24px rgba(27,59,43,0.14)" }} />
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className={className} style={{ width: "100%", height: "100%" }} />;
}
