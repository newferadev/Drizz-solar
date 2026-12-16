import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Wireframe form study built with Three.js.
 * A wireframe energy sphere, an inner amber core and two orbit rings.
 * Pointer tilt, pauses off screen, static for reduced motion.
 */
export function SolarWireframe({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 5.6);

    const root = new THREE.Group();
    scene.add(root);

    const teal = 0x29b29d;
    const sun = 0xfbb724;
    const flare = 0xff6b35;

    // Outer wireframe sphere
    const outerGeo = new THREE.IcosahedronGeometry(1.62, 1);
    const outer = new THREE.LineSegments(
      new THREE.EdgesGeometry(outerGeo),
      new THREE.LineBasicMaterial({ color: teal, transparent: true, opacity: 0.72 }),
    );
    root.add(outer);
    outerGeo.dispose();

    // Vertex dots
    const dotGeo = new THREE.IcosahedronGeometry(1.62, 1);
    const dots = new THREE.Points(
      dotGeo,
      new THREE.PointsMaterial({ color: sun, size: 0.055, transparent: true, opacity: 0.95, sizeAttenuation: true }),
    );
    root.add(dots);
    dotGeo.dispose();

    // Inner core
    const innerGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.78, 0));
    const inner = new THREE.LineSegments(
      innerGeo,
      new THREE.LineBasicMaterial({ color: sun, transparent: true, opacity: 0.85 }),
    );
    root.add(inner);
    innerGeo.dispose();

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.3, 1),
      new THREE.MeshBasicMaterial({ color: flare, transparent: true, opacity: 0.28 }),
    );
    root.add(core);

    // Orbit rings
    const ringMatA = new THREE.MeshBasicMaterial({ color: teal, transparent: true, opacity: 0.35 });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.006, 6, 160), ringMatA);
    ringA.rotation.x = Math.PI / 2.35;
    ringA.rotation.y = 0.35;
    root.add(ringA);

    const ringMatB = new THREE.MeshBasicMaterial({ color: sun, transparent: true, opacity: 0.4 });
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.005, 6, 140), ringMatB);
    ringB.rotation.x = Math.PI / 1.55;
    ringB.rotation.z = -0.5;
    root.add(ringB);

    // Two small nodes on the rings
    const nodeA = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshBasicMaterial({ color: sun }),
    );
    ringA.add(nodeA);
    nodeA.position.set(2.25, 0, 0);

    const nodeB = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 16, 16),
      new THREE.MeshBasicMaterial({ color: flare }),
    );
    ringB.add(nodeB);
    nodeB.position.set(-2.02, 0, 0);

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, has: false };

    const onPointerMove = (event: PointerEvent) => {
      if (reduced) return;
      const rect = wrap.getBoundingClientRect();
      pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 0.9;
      pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 0.7;
      pointer.has = true;
    };
    const onPointerLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
      pointer.has = false;
    };
    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerleave", onPointerLeave);

    let raf = 0;
    let onScreen = true;
    let visible = !document.hidden;

    const renderFrame = (time: number) => {
      const t = time / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      const baseY = reduced ? 0.5 : t * 0.18;
      root.rotation.y = baseY + pointer.x;
      root.rotation.x = -0.22 + pointer.y;

      outer.rotation.y = reduced ? 0 : t * 0.08;
      inner.rotation.y = reduced ? 0 : -t * 0.4;
      inner.rotation.x = reduced ? 0.3 : t * 0.22;
      dots.rotation.y = -root.rotation.y * 0.5;
      core.scale.setScalar(reduced ? 1 : 1 + Math.sin(t * 1.8) * 0.08);

      ringA.rotation.z = reduced ? 0 : t * 0.22;
      ringB.rotation.x = reduced ? Math.PI / 1.55 : Math.PI / 1.55 + t * 0.16;

      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      renderFrame(now);
      if (onScreen && visible && !reduced) raf = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduced) renderFrame(0);
      else if (onScreen && visible) raf = requestAnimationFrame(tick);
    };

    resize();
    renderFrame(0);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) renderFrame(0);
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) start();
      else cancelAnimationFrame(raf);
    });
    io.observe(wrap);

    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else cancelAnimationFrame(raf);
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (!reduced) raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose();
      });
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} className={cn("relative touch-pan-y", className)} aria-hidden>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
