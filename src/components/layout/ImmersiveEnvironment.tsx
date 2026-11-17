import { useEffect, useRef, useSyncExternalStore } from "react";
import { useQualidade } from "@/lib/design/hooks";
import { useShellPreferences } from "@/lib/shell-preferences";

function subscribeDesktop(callback: () => void) {
  const media = window.matchMedia("(min-width: 1024px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** One disposable, decorative scene. Operational globes and editors never share its GPU budget. */
export function ImmersiveEnvironment({ moduleId, pathname }: { moduleId?: string | undefined; pathname: string }) {
  const host = useRef<HTMLDivElement>(null);
  const quality = useQualidade();
  const { effectIntensity } = useShellPreferences();
  const desktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia("(min-width: 1024px)").matches, () => false);
  const enabled = desktop && quality === "alta" && !["overview", "radar", "creator"].includes(moduleId ?? "") && effectIntensity > 0;

  useEffect(() => {
    const node = host.current;
    if (!node || !enabled) return;
    let disposed = false;
    let cleanup = () => {};
    void import("three").then((THREE) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" }); }
      catch { return; } // The existing CSS environment remains available without WebGL.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
      renderer.setClearColor(0, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
      camera.position.set(0, 1.4, 12);
      const color = new THREE.Color(getComputedStyle(node).getPropertyValue("--section-color").trim() || getComputedStyle(node).getPropertyValue("--foreground").trim());
      const silver = new THREE.Color(getComputedStyle(node).getPropertyValue("--radar-silver").trim());
      const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.22 });
      const neutral = new THREE.LineBasicMaterial({ color: silver, transparent: true, opacity: 0.12 });
      const group = new THREE.Group();
      const geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 2.4, 2.4));
      const objects = Array.from({ length: 5 }, (_, i) => {
        const object = new THREE.LineSegments(geometry, i % 2 ? neutral : material);
        object.position.set((i % 2 ? -1 : 1) * (4.4 + i * 0.5), (i - 2) * 2.8, -i * 2);
        object.rotation.set(i * 0.24, i * 0.48, Math.PI / 4);
        group.add(object);
        return object;
      });
      const grid = new THREE.GridHelper(70, 32, color, silver);
      grid.position.set(0, -5, -12);
      const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
      gridMaterials.forEach((m) => { m.transparent = true; m.opacity = 0.09; });
      scene.add(group, grid);
      node.appendChild(renderer.domElement);
      let frame = 0;
      let last = 0;
      let elapsed = 0;
      let pointerX = 0;
      let pointerY = 0;
      const resize = () => {
        camera.aspect = node.clientWidth / Math.max(node.clientHeight, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(node.clientWidth, node.clientHeight);
      };
      const pointer = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        pointerX = (event.clientX / window.innerWidth - 0.5) * 0.32;
        pointerY = (event.clientY / window.innerHeight - 0.5) * 0.18;
      };
      const render = (now: number) => {
        if (disposed || document.hidden) return;
        frame = requestAnimationFrame(render);
        if (now - last < 40) return; // Decorative scene is capped at approximately 25 fps.
        elapsed += Math.min((now - (last || now)) / 1000, 0.1);
        last = now;
        group.rotation.y += (pointerX - group.rotation.y) * 0.04;
        group.rotation.x += (pointerY - group.rotation.x) * 0.04;
        objects.forEach((object, i) => { object.rotation.y = i * 0.48 + elapsed * 0.025; object.position.y = (i - 2) * 2.8 + Math.sin(elapsed * 0.22 + i) * 0.2; });
        renderer.render(scene, camera);
        node.dataset.rendered = "true";
      };
      const visibility = () => {
        cancelAnimationFrame(frame);
        last = 0;
        if (!document.hidden) frame = requestAnimationFrame(render);
      };
      resize();
      frame = requestAnimationFrame(render);
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", pointer, { passive: true });
      document.addEventListener("visibilitychange", visibility);
      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", pointer);
        document.removeEventListener("visibilitychange", visibility);
        geometry.dispose(); material.dispose(); neutral.dispose(); grid.geometry.dispose();
        gridMaterials.forEach((m) => m.dispose());
        renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
        delete node.dataset.rendered;
      };
    }).catch(() => {});
    return () => { disposed = true; cleanup(); };
  }, [enabled, moduleId, pathname]);

  return <div ref={host} className="ninja-immersive-environment fixed inset-0 pointer-events-none" aria-hidden="true" />;
}