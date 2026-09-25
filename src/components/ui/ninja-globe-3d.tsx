import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Country {
  name: string;
  lat: number;
  lon: number;
  opportunities: number;
  signal: 'hot' | 'warm' | 'cool';
}

const countries: Country[] = [
  { name: 'Brazil', lat: -14.24, lon: -51.93, opportunities: 12, signal: 'hot' },
  { name: 'United States', lat: 37.09, lon: -95.71, opportunities: 24, signal: 'hot' },
  { name: 'Mexico', lat: 23.63, lon: -102.55, opportunities: 8, signal: 'warm' },
  { name: 'Argentina', lat: -38.42, lon: -63.62, opportunities: 5, signal: 'cool' },
  { name: 'Colombia', lat: 4.57, lon: -74.30, opportunities: 6, signal: 'warm' },
  { name: 'Spain', lat: 40.46, lon: -3.75, opportunities: 7, signal: 'warm' },
  { name: 'France', lat: 46.23, lon: 2.21, opportunities: 9, signal: 'warm' },
  { name: 'Germany', lat: 51.17, lon: 10.45, opportunities: 11, signal: 'hot' },
  { name: 'United Kingdom', lat: 55.38, lon: -3.44, opportunities: 10, signal: 'warm' },
  { name: 'Japan', lat: 36.20, lon: 138.25, opportunities: 15, signal: 'hot' },
  { name: 'India', lat: 20.59, lon: 78.96, opportunities: 18, signal: 'hot' },
  { name: 'Australia', lat: -25.27, lon: 133.78, opportunities: 6, signal: 'warm' },
];

export function NinjaGlobe3D({ onCountrySelect }: { onCountrySelect?: (country: Country) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const globeRef = useRef<THREE.Group | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  useEffect(() => {
    if (!canvasRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x050508);
    scene.fog = new THREE.Fog(0x050508, 100, 1000);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      75,
      canvasRef.current.clientWidth / canvasRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.z = 2.5;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true, alpha: true });
    rendererRef.current = renderer;
    renderer.setSize(canvasRef.current.clientWidth, canvasRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Create globe group
    const globe = new THREE.Group();
    globeRef.current = globe;
    scene.add(globe);

    // Sphere geometry (Earth)
    const geometry = new THREE.IcosahedronGeometry(1, 64);
    const material = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      roughness: 0.7,
      metalness: 0.1,
      emissive: 0x0a0a14,
    });
    const sphere = new THREE.Mesh(geometry, material);
    globe.add(sphere);

    // Wire sphere
    const wireGeometry = new THREE.IcosahedronGeometry(1.01, 32);
    const wireframeMaterial = new THREE.LineBasicMaterial({ color: 0xff0033, linewidth: 1, transparent: true, opacity: 0.2 });
    const wireframe = new THREE.LineSegments(wireGeometry, wireframeMaterial);
    globe.add(wireframe);

    // Add country markers
    const markerGeometry = new THREE.SphereGeometry(0.05, 16, 16);
    const hotMaterial = new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff0033, emissiveIntensity: 0.8 });
    const warmMaterial = new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0xff6600, emissiveIntensity: 0.6 });
    const coolMaterial = new THREE.MeshStandardMaterial({ color: 0x0088ff, emissive: 0x0088ff, emissiveIntensity: 0.4 });

    const markers = new THREE.Group();
    markers.name = 'markers';

    countries.forEach((country) => {
      const lat = (country.lat * Math.PI) / 180;
      const lon = (country.lon * Math.PI) / 180;
      const x = Math.cos(lat) * Math.cos(lon);
      const y = Math.sin(lat);
      const z = Math.cos(lat) * Math.sin(lon);

      const material = country.signal === 'hot' ? hotMaterial : country.signal === 'warm' ? warmMaterial : coolMaterial;
      const marker = new THREE.Mesh(markerGeometry, material);
      marker.position.set(x, y, z);
      marker.scale.set(1 + country.opportunities / 30, 1 + country.opportunities / 30, 1 + country.opportunities / 30);
      (marker as any).countryData = country;
      markers.add(marker);
    });
    globe.add(markers);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0xff0033, 0.8, 100);
    pointLight.position.set(5, 3, 5);
    scene.add(pointLight);

    // Animation
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      if (globeRef.current) {
        globeRef.current.rotation.y += 0.0001;
      }
      renderer.render(scene, camera);
    };
    animate();

    // Mouse interaction
    const onMouseMove = (event: MouseEvent) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(mouseRef.current, camera);
      if (markers) {
        const intersects = raycasterRef.current.intersectObjects(markers.children);
        if (intersects.length > 0) {
          const selected = intersects[0].object as any;
          if (selected.countryData) {
            setSelectedCountry(selected.countryData);
            canvasRef.current!.style.cursor = 'pointer';
          }
        } else {
          setSelectedCountry(null);
          canvasRef.current!.style.cursor = 'default';
        }
      }
    };

    const onClick = () => {
      if (selectedCountry) {
        onCountrySelect?.(selectedCountry);
      }
    };

    const onWindowResize = () => {
      if (!canvasRef.current) return;
      const w = canvasRef.current.clientWidth;
      const h = canvasRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    canvasRef.current.addEventListener('mousemove', onMouseMove);
    canvasRef.current.addEventListener('click', onClick);
    window.addEventListener('resize', onWindowResize);

    return () => {
      canvasRef.current?.removeEventListener('mousemove', onMouseMove);
      canvasRef.current?.removeEventListener('click', onClick);
      window.removeEventListener('resize', onWindowResize);
      cancelAnimationFrame(animationId);
      renderer.dispose();
    };
  }, [onCountrySelect]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-red-400/20 bg-black/40">
      <canvas ref={canvasRef} className="w-full h-full" />
      {selectedCountry && (
        <div className="absolute bottom-4 left-4 right-4 rounded-lg border border-red-500/50 bg-black/80 p-3 text-sm">
          <div className="font-semibold text-red-300">{selectedCountry.name}</div>
          <div className="mt-1 text-xs text-gray-300">
            <div>{selectedCountry.opportunities} opportunities detected</div>
            <div className="mt-1 capitalize">Signal: <span className={selectedCountry.signal === 'hot' ? 'text-red-300' : selectedCountry.signal === 'warm' ? 'text-orange-300' : 'text-blue-300'}>{selectedCountry.signal}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}