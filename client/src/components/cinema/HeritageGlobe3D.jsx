import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { Compass, Play, Pause, Sparkles, MapPin, Navigation } from 'lucide-react';
import {
  angularDistanceDeg,
  buildGlobeArcCurve,
  latLonToVector3,
  parseDMSCoordinates,
} from '../../utils/geoCoords';
import { playCompassTick, playShutterClick } from '../../utils/tactileAudio';

const GLOBE_RADIUS = 2.4;
const DEFAULT_CAMERA = { lat: 15.6, lon: 106.5, distance: 4.62 };

// Simplified real-world coastline polygons [lon, lat] for crisp Noir Heritage cartography
const VIETNAM_MAINLAND_POLY = [
  [102.15, 22.4],
  [103.5, 22.75],
  [105.3, 23.38],
  [106.6, 22.85],
  [107.05, 21.85],
  [108.05, 21.52],
  [107.1, 20.92],
  [106.68, 20.65],
  [106.15, 19.95],
  [105.78, 19.35],
  [105.85, 18.62],
  [106.45, 17.95],
  [107.12, 17.08],
  [107.88, 16.38],
  [108.32, 16.08],
  [108.92, 15.32],
  [109.25, 14.25],
  [109.42, 13.05],
  [109.32, 12.12],
  [109.02, 11.48],
  [108.15, 10.88],
  [107.25, 10.42],
  [106.72, 10.35],
  [106.55, 9.75],
  [106.12, 9.3],
  [105.28, 8.75],
  [104.76, 8.58],
  [104.88, 9.25],
  [105.05, 10.0],
  [104.48, 10.38],
  [105.12, 10.95],
  [106.12, 11.48],
  [107.18, 12.15],
  [107.62, 13.55],
  [107.48, 14.95],
  [107.15, 16.2],
  [106.25, 17.2],
  [105.35, 18.3],
  [104.12, 19.45],
  [104.58, 20.52],
  [103.2, 21.15],
  [102.75, 21.75],
  [102.15, 22.4],
];

const NEIGHBOR_POLYGONS = [
  // Indochina + Southern China + Thailand + Malay Peninsula context
  [
    [97.5, 28.0],
    [121.0, 28.0],
    [120.2, 24.5],
    [116.5, 22.8],
    [113.5, 22.1],
    [110.2, 20.2],
    [108.1, 21.5],
    [105.3, 23.38],
    [102.15, 22.4],
    [103.2, 21.15],
    [104.58, 20.52],
    [104.12, 19.45],
    [106.25, 17.2],
    [107.48, 14.95],
    [107.18, 12.15],
    [105.12, 10.95],
    [104.48, 10.38],
    [102.8, 11.8],
    [100.8, 13.4],
    [99.6, 11.6],
    [100.2, 8.2],
    [102.5, 5.2],
    [103.8, 1.3],
    [101.2, 3.2],
    [99.2, 7.6],
    [98.2, 12.5],
    [96.6, 16.8],
    [94.2, 19.5],
    [95.5, 25.0],
    [97.5, 28.0],
  ],
  // Hainan Island
  [
    [108.7, 19.4],
    [110.4, 20.0],
    [111.0, 19.3],
    [110.1, 18.2],
    [108.9, 18.4],
    [108.7, 19.4],
  ],
  // Taiwan
  [
    [120.2, 22.1],
    [121.5, 25.2],
    [122.0, 24.9],
    [121.4, 22.6],
    [120.2, 22.1],
  ],
  // Luzon (Philippines)
  [
    [120.0, 18.4],
    [122.4, 18.2],
    [123.6, 14.2],
    [121.2, 13.6],
    [119.9, 15.8],
    [120.0, 18.4],
  ],
  // Mindanao + Visayas silhouette
  [
    [122.2, 11.8],
    [125.6, 11.2],
    [126.4, 7.4],
    [124.2, 6.1],
    [121.9, 7.4],
    [122.2, 11.8],
  ],
  // Borneo
  [
    [109.2, 1.8],
    [114.2, 4.4],
    [117.8, 6.8],
    [118.9, 4.4],
    [117.6, -1.8],
    [115.6, -3.9],
    [110.8, -3.1],
    [109.2, 1.8],
  ],
  // Sumatra
  [
    [95.3, 5.5],
    [99.6, 3.2],
    [104.8, -1.2],
    [105.8, -5.8],
    [103.6, -5.4],
    [99.2, -0.8],
    [95.3, 5.5],
  ],
  // Java
  [
    [105.5, -6.4],
    [114.4, -7.8],
    [114.2, -8.7],
    [105.8, -7.2],
    [105.5, -6.4],
  ],
];

function lonLatToCanvasXY(lon, lat, w, h) {
  const x = ((lon + 180) / 360) * w;
  const y = ((90 - lat) / 180) * h;
  return [x, y];
}

function createNoirGlobeTexture() {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Deep Obsidian Lacquer Base Ocean
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0C0B0A');
  oceanGrad.addColorStop(0.35, '#11100E');
  oceanGrad.addColorStop(0.5, '#13110F');
  oceanGrad.addColorStop(0.65, '#100F0D');
  oceanGrad.addColorStop(1, '#0B0A09');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle warm bronze atmospheric sheen centered over Vietnam & East Sea
  const [vnCx, vnCy] = lonLatToCanvasXY(107.5, 15.5, width, height);
  const seaHalo = ctx.createRadialGradient(vnCx, vnCy, 10, vnCx, vnCy, 220);
  seaHalo.addColorStop(0, 'rgba(201, 166, 107, 0.14)');
  seaHalo.addColorStop(0.45, 'rgba(140, 59, 43, 0.06)');
  seaHalo.addColorStop(1, 'rgba(11, 10, 9, 0)');
  ctx.fillStyle = seaHalo;
  ctx.fillRect(0, 0, width, height);

  // 2. Fine Cartographic Graticule (15 deg global)
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.10)';
  for (let lon = -180; lon <= 180; lon += 15) {
    const [x] = lonLatToCanvasXY(lon, 0, width, height);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const [, y] = lonLatToCanvasXY(0, lat, width, height);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Finer 5 deg nautical chart subgrid over Southeast Asia & East Sea
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.09)';
  const [seaMinX, seaMaxY] = lonLatToCanvasXY(94, 4, width, height);
  const [seaMaxX, seaMinY] = lonLatToCanvasXY(122, 26, width, height);
  for (let lon = 95; lon <= 120; lon += 5) {
    const [x] = lonLatToCanvasXY(lon, 0, width, height);
    ctx.beginPath();
    ctx.moveTo(x, seaMinY);
    ctx.lineTo(x, seaMaxY);
    ctx.stroke();
  }
  for (let lat = 5; lat <= 25; lat += 5) {
    const [, y] = lonLatToCanvasXY(0, lat, width, height);
    ctx.beginPath();
    ctx.moveTo(seaMinX, y);
    ctx.lineTo(seaMaxX, y);
    ctx.stroke();
  }

  // Equator & Tropic of Cancer subtle brass lines
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.22)';
  ctx.setLineDash([5, 6]);
  [0, 23.44].forEach((lat) => {
    const [, y] = lonLatToCanvasXY(0, lat, width, height);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 3. Surrounding Southeast Asian Landmasses
  ctx.fillStyle = '#181512';
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.22)';
  ctx.lineWidth = 1.1;
  for (const poly of NEIGHBOR_POLYGONS) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const [x, y] = lonLatToCanvasXY(lon, lat, width, height);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 4. Vietnam S-shaped Mainland Highlight (warm heritage lacquer + antique-brass shore)
  ctx.save();
  ctx.beginPath();
  VIETNAM_MAINLAND_POLY.forEach(([lon, lat], idx) => {
    const [x, y] = lonLatToCanvasXY(lon, lat, width, height);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = '#29221A';
  ctx.shadowColor = 'rgba(201, 166, 107, 0.48)';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.78)';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.restore();

  // Phu Quoc & Con Dao dots
  [
    [103.98, 10.22, 3.2],
    [106.6, 8.69, 2.2],
  ].forEach(([lon, lat, r]) => {
    const [x, y] = lonLatToCanvasXY(lon, lat, width, height);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#2E261C';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 166, 107, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Hoang Sa & Truong Sa maritime sovereignty compass rings
  [
    [112.0, 16.5],
    [114.2, 10.2],
  ].forEach(([lon, lat]) => {
    const [x, y] = lonLatToCanvasXY(lon, lat, width, height);
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201, 166, 107, 0.45)';
    ctx.setLineDash([2, 2.5]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(201, 166, 107, 0.85)';
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createGlowSpriteTexture(hexColor = '#C9A66B') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#FFF8E8');
  grad.addColorStop(0.28, hexColor);
  grad.addColorStop(0.62, 'rgba(201, 166, 107, 0.22)');
  grad.addColorStop(1, 'rgba(201, 166, 107, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObject3D(obj, sharedTextures = null) {
  if (!obj) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  obj.traverse((child) => {
    if (child.geometry && !disposedGeos.has(child.geometry)) {
      disposedGeos.add(child.geometry);
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (disposedMats.has(mat)) return;
        disposedMats.add(mat);
        if (mat.map && (!sharedTextures || !sharedTextures.has(mat.map))) {
          mat.map.dispose();
        }
        mat.dispose();
      });
    }
  });
}

function computeOverviewCamera(stops) {
  if (!stops || stops.length === 0) return { ...DEFAULT_CAMERA };
  let minLat = 90;
  let maxLat = -90;
  let minLon = 180;
  let maxLon = -180;

  stops.forEach((s) => {
    if (!s.latLon) return;
    minLat = Math.min(minLat, s.latLon.lat);
    maxLat = Math.max(maxLat, s.latLon.lat);
    minLon = Math.min(minLon, s.latLon.lon);
    maxLon = Math.max(maxLon, s.latLon.lon);
  });

  if (minLat > maxLat) return { ...DEFAULT_CAMERA };

  const centerLat = (minLat + maxLat) / 2 - 1.1; // Slight southern nudge for bottom dock clearance
  const centerLon = (minLon + maxLon) / 2;
  const latSpan = maxLat - minLat;
  const lonSpan = maxLon - minLon;
  const span = Math.max(latSpan, lonSpan * 1.15);
  const distance = THREE.MathUtils.clamp(3.65 + span * 0.088, 3.85, 4.95);

  return { lat: centerLat, lon: centerLon, distance };
}

export default function HeritageGlobe3D({
  provinces = [],
  resolvedStops = [],
  journeys = [],
  selectedJourney,
  onSelectJourney,
  onStartAutopilot,
  onTogglePause,
  onInspectStop,
  onUserInteract,
  autopilotActive = false,
  autopilotPaused = false,
  autopilotPhase = 'idle',
  activeStopIndex = 0,
  prevStopIndex = null,
  flightTriggerKey = 0,
}) {
  const viewportRef = useRef(null);
  const [webglError, setWebglError] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState(null); // { title, subtitle, code, stopOrder, x, y }

  // Refs synced into the Three.js animation loop without rebuilding the WebGL context
  const onUserInteractRef = useRef(onUserInteract);
  const onInspectStopRef = useRef(onInspectStop);
  const autopilotStateRef = useRef({
    active: autopilotActive,
    paused: autopilotPaused,
    phase: autopilotPhase,
  });

  useEffect(() => {
    onUserInteractRef.current = onUserInteract;
  }, [onUserInteract]);

  useEffect(() => {
    onInspectStopRef.current = onInspectStop;
  }, [onInspectStop]);

  useEffect(() => {
    autopilotStateRef.current = {
      active: autopilotActive,
      paused: autopilotPaused,
      phase: autopilotPhase,
    };
  }, [autopilotActive, autopilotPaused, autopilotPhase]);

  // Pre-parse all 64 provinces into geo-anchored marker descriptors
  const provinceMarkers = useMemo(() => {
    return provinces
      .map((prov) => {
        const latLon = parseDMSCoordinates(prov.coordinates);
        if (!latLon) return null;
        return {
          slug: prov.slug,
          code: prov.code,
          name: prov.name,
          region: prov.region,
          coordinates: prov.coordinates,
          latLon,
          position: latLonToVector3(latLon.lat, latLon.lon, GLOBE_RADIUS + 0.022),
        };
      })
      .filter(Boolean);
  }, [provinces]);

  // Compute exact 3D points for selected journey stops, gently separating consecutive stops inside the same province
  const journeyStopNodes = useMemo(() => {
    const raw = resolvedStops.map((stop, idx) => {
      const parsedDest = parseDMSCoordinates(stop.destination?.coordinates);
      const parsedProv = parseDMSCoordinates(stop.province?.coordinates);
      const baseLatLon = parsedDest || parsedProv || { lat: 16.0, lon: 107.0 };
      return {
        ...stop,
        stopIndex: idx,
        latLon: { ...baseLatLon },
      };
    });

    // Separate consecutive ultra-close stops (e.g. Ao Ba Om & Chua Hang in Tra Vinh) so the glowing 3D arc is crisp
    for (let i = 1; i < raw.length; i += 1) {
      const prev = raw[i - 1];
      const curr = raw[i];
      if (angularDistanceDeg(prev.latLon, curr.latLon) < 0.85) {
        curr.latLon = {
          lat: prev.latLon.lat - 0.52,
          lon: prev.latLon.lon + 0.68,
        };
      }
    }

    return raw.map((item) => ({
      ...item,
      surfaceVec: latLonToVector3(item.latLon.lat, item.latLon.lon, GLOBE_RADIUS + 0.026),
    }));
  }, [resolvedStops]);

  // Mutable Three.js scene controller refs
  const threeRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    provinceGroup: null,
    routeGroup: null,
    pickables: [],
    ambientPulses: [], // { mesh, curve, speed, offset }
    ringPulses: [], // { mesh, phase }
    flightPulse: {
      active: false,
      curve: null,
      progress: 0,
      headSprite: null,
      trailMeshes: [],
      tween: null,
    },
    camState: { ...DEFAULT_CAMERA },
    camTween: null,
    velocity: { lat: 0, lon: 0 },
    isDragging: false,
    dragDistance: 0,
    lastPointer: { x: 0, y: 0 },
    hoveredKey: null,
    glowTexture: null,
  });

  // 1. Initialize Three.js Scene, Renderer, Globe Sphere, Fresnel Atmosphere, Starfield & Pointer Controls
  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600),
      0.1,
      60
    );

    // Warm Noir Heritage museum lighting
    const ambientLight = new THREE.AmbientLight(0xede8df, 1.35);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xf6e6c8, 1.45);
    keyLight.position.set(-5, 6, -6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc9a66b, 0.72);
    rimLight.position.set(6, -3, 5);
    scene.add(rimLight);

    // Main Lacquer Globe Sphere
    const globeTexture = createNoirGlobeTexture();
    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 72, 56);
    const globeMat = new THREE.MeshStandardMaterial({
      map: globeTexture,
      roughness: 0.72,
      metalness: 0.16,
      emissive: new THREE.Color(0x14100c),
      emissiveIntensity: 0.35,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globeMesh);

    // Subtle Brass Atmospheric Fresnel Rim Halo
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.085, 56, 40);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vec3 viewDir = normalize(vViewPosition);
          float fresnel = pow(0.66 - dot(vNormal, viewDir), 3.2);
          vec3 brass = vec3(0.788, 0.651, 0.420);
          vec3 vermilion = vec3(0.549, 0.231, 0.169);
          vec3 col = mix(vermilion, brass, 0.76);
          gl_FragColor = vec4(col, clamp(fresnel * 0.85, 0.0, 0.65));
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // Subtle Distant Star/Dust Field
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const r = 11 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xc9a66b,
      size: 0.045,
      transparent: true,
      opacity: 0.42,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const provinceGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    scene.add(provinceGroup);
    scene.add(routeGroup);

    // Active Autopilot Flight Comet (Head + 6 fading trail sprites)
    const glowTexture = createGlowSpriteTexture('#E8CFA0');
    const flightHeadMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xfff3d4,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flightHeadSprite = new THREE.Sprite(flightHeadMat);
    flightHeadSprite.scale.set(0.24, 0.24, 1);
    flightHeadSprite.visible = false;
    scene.add(flightHeadSprite);

    const trailMeshes = [];
    for (let i = 0; i < 6; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0xc9a66b,
        transparent: true,
        opacity: Math.max(0.14, 0.72 - i * 0.11),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const s = Math.max(0.06, 0.17 - i * 0.02);
      sp.scale.set(s, s, 1);
      sp.visible = false;
      scene.add(sp);
      trailMeshes.push(sp);
    }

    const ctrl = threeRef.current;
    ctrl.scene = scene;
    ctrl.camera = camera;
    ctrl.renderer = renderer;
    ctrl.provinceGroup = provinceGroup;
    ctrl.routeGroup = routeGroup;
    ctrl.glowTexture = glowTexture;
    ctrl.flightPulse.headSprite = flightHeadSprite;
    ctrl.flightPulse.trailMeshes = trailMeshes;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    const updateCameraFromState = () => {
      const { lat, lon, distance } = ctrl.camState;
      const pos = latLonToVector3(lat, lon, distance);
      camera.position.copy(pos);
      camera.lookAt(0, 0, 0);
    };
    updateCameraFromState();

    // Pointer Interaction: Drag-to-orbit, Wheel zoom, Hover Raycast + CompassTick, Click-to-inspect
    const canvasEl = renderer.domElement;

    const stopAutoCameraForUser = () => {
      if (ctrl.camTween) {
        ctrl.camTween.kill();
        ctrl.camTween = null;
      }
      if (autopilotStateRef.current.active && !autopilotStateRef.current.paused) {
        onUserInteractRef.current?.();
      }
    };

    const handlePointerDown = (e) => {
      ctrl.isDragging = true;
      ctrl.dragDistance = 0;
      ctrl.lastPointer = { x: e.clientX, y: e.clientY };
      ctrl.velocity = { lat: 0, lon: 0 };
      canvasEl.style.cursor = 'grabbing';
      stopAutoCameraForUser();
    };

    const handlePointerMove = (e) => {
      const rect = canvasEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      if (ctrl.isDragging) {
        const dx = e.clientX - ctrl.lastPointer.x;
        const dy = e.clientY - ctrl.lastPointer.y;
        ctrl.lastPointer = { x: e.clientX, y: e.clientY };
        ctrl.dragDistance += Math.hypot(dx, dy);

        const sensitivity = 0.085 * (ctrl.camState.distance / 4.4);
        const dLon = -dx * sensitivity;
        const dLat = dy * sensitivity;

        ctrl.camState.lon += dLon;
        ctrl.camState.lat = THREE.MathUtils.clamp(ctrl.camState.lat + dLat, -45, 58);
        ctrl.velocity = { lat: dLat * 0.4, lon: dLon * 0.4 };
        setHoveredInfo(null);
        return;
      }

      // Raycast hover detection on 3D pins
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(ctrl.pickables, false);

      if (hits.length > 0) {
        const data = hits[0].object.userData;
        canvasEl.style.cursor = 'pointer';
        if (ctrl.hoveredKey !== data.key) {
          ctrl.hoveredKey = data.key;
          playCompassTick();
        }
        setHoveredInfo({
          ...data,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else {
        canvasEl.style.cursor = 'grab';
        if (ctrl.hoveredKey !== null) {
          ctrl.hoveredKey = null;
          setHoveredInfo(null);
        }
      }
    };

    const handlePointerUp = (e) => {
      const wasClick = ctrl.isDragging && ctrl.dragDistance < 6;
      ctrl.isDragging = false;
      canvasEl.style.cursor = ctrl.hoveredKey ? 'pointer' : 'grab';

      if (wasClick) {
        const rect = canvasEl.getBoundingClientRect();
        pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(ctrl.pickables, false);
        if (hits.length > 0) {
          const hitData = hits[0].object.userData;
          playShutterClick();
          stopAutoCameraForUser();
          onInspectStopRef.current?.(hitData);
        }
      }
    };

    const handlePointerLeave = () => {
      ctrl.isDragging = false;
      ctrl.hoveredKey = null;
      canvasEl.style.cursor = 'grab';
      setHoveredInfo(null);
    };

    const handleWheel = (e) => {
      // Allow Ctrl/Pinch or intentional hover zoom only when wheel over globe
      const nextDist = THREE.MathUtils.clamp(
        ctrl.camState.distance + e.deltaY * 0.0022,
        3.25,
        6.8
      );
      if (Math.abs(nextDist - ctrl.camState.distance) > 0.001) {
        e.preventDefault();
        stopAutoCameraForUser();
        ctrl.camState.distance = nextDist;
      }
    };

    canvasEl.style.cursor = 'grab';
    canvasEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointerleave', handlePointerLeave);
    canvasEl.addEventListener('wheel', handleWheel, { passive: false });

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Main Render Loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Apply smooth damping inertia after user drag
      if (!ctrl.isDragging && !ctrl.camTween) {
        if (Math.abs(ctrl.velocity.lat) > 0.0005 || Math.abs(ctrl.velocity.lon) > 0.0005) {
          ctrl.camState.lat = THREE.MathUtils.clamp(
            ctrl.camState.lat + ctrl.velocity.lat,
            -45,
            58
          );
          ctrl.camState.lon += ctrl.velocity.lon;
          ctrl.velocity.lat *= 0.9;
          ctrl.velocity.lon *= 0.9;
        }
      }

      updateCameraFromState();

      // Gentle ambient light pulses flowing along every arc of the selected journey
      for (const pulse of ctrl.ambientPulses) {
        const t = (elapsed * pulse.speed + pulse.offset) % 1;
        pulse.curve.getPoint(t, pulse.mesh.position);
      }

      // Soft breathing halo rings on active route stop pins
      for (const ring of ctrl.ringPulses) {
        const wave = (Math.sin(elapsed * 2.4 + ring.phase) + 1) * 0.5;
        const scale = 1 + wave * 0.65;
        ring.mesh.scale.set(scale, scale, 1);
        ring.mesh.material.opacity = 0.68 - wave * 0.48;
      }

      // Active Autopilot Phase 1 comet pulse gliding from previous stop -> next stop
      const fp = ctrl.flightPulse;
      if (fp.active && fp.curve && fp.headSprite) {
        const t = THREE.MathUtils.clamp(fp.progress, 0, 1);
        fp.headSprite.visible = true;
        fp.curve.getPoint(t, fp.headSprite.position);

        fp.trailMeshes.forEach((sp, idx) => {
          const trailT = Math.max(0, t - (idx + 1) * 0.032);
          sp.visible = t > 0.015;
          fp.curve.getPoint(trailT, sp.position);
        });
      } else if (fp.headSprite) {
        fp.headSprite.visible = false;
        fp.trailMeshes.forEach((sp) => {
          sp.visible = false;
        });
      }

      stars.rotation.y = elapsed * 0.008;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointerleave', handlePointerLeave);
      canvasEl.removeEventListener('wheel', handleWheel);

      if (ctrl.camTween) {
        ctrl.camTween.kill();
        ctrl.camTween = null;
      }
      if (ctrl.flightPulse.tween) {
        ctrl.flightPulse.tween.kill();
        ctrl.flightPulse.tween = null;
      }

      const shared = new Set([glowTexture]);
      disposeObject3D(provinceGroup, shared);
      disposeObject3D(routeGroup, shared);
      globeGeo.dispose();
      globeMat.dispose();
      globeTexture.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      flightHeadMat.dispose();
      trailMeshes.forEach((sp) => sp.material.dispose());
      glowTexture.dispose();
      renderer.dispose();

      ctrl.scene = null;
      ctrl.camera = null;
      ctrl.renderer = null;
      ctrl.provinceGroup = null;
      ctrl.routeGroup = null;
      ctrl.pickables = [];
      ctrl.ambientPulses = [];
      ctrl.ringPulses = [];
      ctrl.flightPulse.headSprite = null;
      ctrl.flightPulse.trailMeshes = [];
      ctrl.glowTexture = null;
    };
  }, []);

  // 2. Render 64 Province Pins + Active Journey Glowing 3D Arcs (QuadraticBezierCurve3)
  useEffect(() => {
    const ctrl = threeRef.current;
    if (!ctrl.provinceGroup || !ctrl.routeGroup || !ctrl.glowTexture) return;

    // Dispose previous dynamic markers & route curves cleanly before rebuilding (keep shared glowTexture alive)
    const shared = new Set([ctrl.glowTexture]);
    disposeObject3D(ctrl.provinceGroup, shared);
    ctrl.provinceGroup.clear();
    disposeObject3D(ctrl.routeGroup, shared);
    ctrl.routeGroup.clear();
    ctrl.pickables = [];
    ctrl.ambientPulses = [];
    ctrl.ringPulses = [];

    const routeProvinceSlugs = new Set(journeyStopNodes.map((s) => s.provinceSlug));

    // Shared small geometry for non-route province pins
    const basePinGeo = new THREE.SphereGeometry(0.014, 10, 10);
    const baseHitGeo = new THREE.SphereGeometry(0.048, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    provinceMarkers.forEach((prov) => {
      const isInRoute = routeProvinceSlugs.has(prov.slug);
      if (isInRoute) return; // Rendered with elevated stop beacons below

      const pinMat = new THREE.MeshBasicMaterial({
        color: 0xc9a66b,
        transparent: true,
        opacity: 0.45,
      });
      const pinMesh = new THREE.Mesh(basePinGeo, pinMat);
      pinMesh.position.copy(prov.position);
      ctrl.provinceGroup.add(pinMesh);

      const hitMesh = new THREE.Mesh(baseHitGeo, hitMat);
      hitMesh.position.copy(prov.position);
      hitMesh.userData = {
        key: `prov-${prov.slug}`,
        type: 'province',
        provinceSlug: prov.slug,
        title: prov.name,
        subtitle: prov.coordinates,
        code: prov.code,
      };
      ctrl.provinceGroup.add(hitMesh);
      ctrl.pickables.push(hitMesh);
    });

    // Active Journey Stop Pins + Pulsing Brass Halos
    const stopCoreGeo = new THREE.SphereGeometry(0.028, 16, 16);
    const stopHitGeo = new THREE.SphereGeometry(0.085, 10, 10);
    const ringGeo = new THREE.RingGeometry(0.042, 0.056, 28);

    journeyStopNodes.forEach((stop, idx) => {
      const isCurrentTarget = autopilotActive && idx === activeStopIndex;
      const coreMat = new THREE.MeshBasicMaterial({
        color: isCurrentTarget ? 0xfff3d4 : 0xc9a66b,
      });
      const coreMesh = new THREE.Mesh(stopCoreGeo, coreMat);
      coreMesh.position.copy(stop.surfaceVec);
      ctrl.routeGroup.add(coreMesh);

      // Halo glow sprite on every stop
      const haloMat = new THREE.SpriteMaterial({
        map: ctrl.glowTexture,
        color: isCurrentTarget ? 0xffdfa2 : 0xc9a66b,
        transparent: true,
        opacity: isCurrentTarget ? 0.95 : 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      const haloScale = isCurrentTarget ? 0.24 : 0.14;
      haloSprite.scale.set(haloScale, haloScale, 1);
      haloSprite.position.copy(stop.surfaceVec);
      ctrl.routeGroup.add(haloSprite);

      // Tangential pulsing ring on sphere surface
      const ringMat = new THREE.MeshBasicMaterial({
        color: isCurrentTarget ? 0xede8df : 0xc9a66b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.58,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(stop.surfaceVec);
      ringMesh.lookAt(stop.surfaceVec.clone().multiplyScalar(2));
      ctrl.routeGroup.add(ringMesh);
      ctrl.ringPulses.push({ mesh: ringMesh, phase: idx * 0.95 });

      // Generous invisible raycast hit sphere
      const hitMesh = new THREE.Mesh(stopHitGeo, hitMat);
      hitMesh.position.copy(stop.surfaceVec);
      hitMesh.userData = {
        key: `stop-${selectedJourney?.id}-${idx}`,
        type: 'stop',
        stopIndex: idx,
        provinceSlug: stop.provinceSlug,
        destinationSlug: stop.destinationSlug,
        title: stop.destination?.name || stop.province?.name || stop.destinationSlug,
        subtitle: stop.province?.name || stop.destination?.location || '',
        code: stop.province?.code || '',
        stopOrder: `${String(idx + 1).padStart(2, '0')}/${String(journeyStopNodes.length).padStart(2, '0')}`,
      };
      ctrl.routeGroup.add(hitMesh);
      ctrl.pickables.push(hitMesh);
    });

    // Draw sequential glowing #C9A66B 3D QuadraticBezierCurve3 tubes + gliding ambient pulses
    for (let i = 0; i < journeyStopNodes.length - 1; i += 1) {
      const fromNode = journeyStopNodes[i];
      const toNode = journeyStopNodes[i + 1];
      const curve = buildGlobeArcCurve(fromNode.surfaceVec, toNode.surfaceVec, GLOBE_RADIUS, 0.22);

      // Primary glowing brass core tube
      const tubeGeo = new THREE.TubeGeometry(curve, 52, 0.0085, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0xc9a66b,
        transparent: true,
        opacity: 0.88,
      });
      ctrl.routeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

      // Soft wider outer bloom tube
      const outerGeo = new THREE.TubeGeometry(curve, 52, 0.02, 8, false);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xc9a66b,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      ctrl.routeGroup.add(new THREE.Mesh(outerGeo, outerMat));

      // Ambient traveling pulse along every leg of the route
      const pulseMat = new THREE.SpriteMaterial({
        map: ctrl.glowTexture,
        color: 0xf7e1b5,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pulseSprite = new THREE.Sprite(pulseMat);
      pulseSprite.scale.set(0.11, 0.11, 1);
      ctrl.routeGroup.add(pulseSprite);
      ctrl.ambientPulses.push({
        mesh: pulseSprite,
        curve,
        speed: 0.32,
        offset: (i * 0.23) % 1,
      });
    }
  }, [provinceMarkers, journeyStopNodes, selectedJourney?.id, autopilotActive, activeStopIndex]);

  // 3. Smooth Overview Camera Framing whenever user selects a journey (when not mid-autopilot flight)
  useEffect(() => {
    const ctrl = threeRef.current;
    if (!ctrl.camera || autopilotActive) return undefined;

    const targetCam = computeOverviewCamera(journeyStopNodes);
    if (ctrl.camTween) {
      ctrl.camTween.kill();
    }

    // Normalize longitude delta so we never spin the long way around
    const deltaLon = ((targetCam.lon - ctrl.camState.lon + 540) % 360) - 180;
    ctrl.camTween = gsap.to(ctrl.camState, {
      lat: targetCam.lat,
      lon: ctrl.camState.lon + deltaLon,
      distance: targetCam.distance,
      duration: 1.45,
      ease: 'power3.inOut',
      onComplete: () => {
        ctrl.camTween = null;
      },
    });

    return () => {
      if (ctrl.camTween) {
        ctrl.camTween.kill();
        ctrl.camTween = null;
      }
    };
  }, [selectedJourney?.id, journeyStopNodes, autopilotActive]);

  // 4. Autopilot Phase 1 (2.2s): Shoot curved light pulse from prevStop -> currentStop & smoothly orbit camera
  useEffect(() => {
    const ctrl = threeRef.current;
    if (!autopilotActive || autopilotPhase !== 'globe_fly' || !flightTriggerKey) {
      if (ctrl.flightPulse.tween) {
        ctrl.flightPulse.tween.kill();
        ctrl.flightPulse.tween = null;
      }
      ctrl.flightPulse.active = false;
      return undefined;
    }

    const targetNode = journeyStopNodes[activeStopIndex];
    if (!targetNode) return undefined;

    const fromNode =
      prevStopIndex !== null && prevStopIndex !== activeStopIndex && journeyStopNodes[prevStopIndex]
        ? journeyStopNodes[prevStopIndex]
        : null;

    // Build curved beam from previous stop (or from northern/southern entry anchor on stop #0)
    let startVec;
    if (fromNode) {
      startVec = fromNode.surfaceVec;
    } else {
      startVec = latLonToVector3(
        targetNode.latLon.lat + 4.8,
        targetNode.latLon.lon - 3.6,
        GLOBE_RADIUS + 0.04
      );
    }

    const flightCurve = buildGlobeArcCurve(startVec, targetNode.surfaceVec, GLOBE_RADIUS, 0.34);
    ctrl.flightPulse.curve = flightCurve;
    ctrl.flightPulse.progress = 0;
    ctrl.flightPulse.active = true;

    if (ctrl.flightPulse.tween) {
      ctrl.flightPulse.tween.kill();
    }
    ctrl.flightPulse.tween = gsap.to(ctrl.flightPulse, {
      progress: 1,
      duration: 2.05,
      ease: 'power2.inOut',
    });

    // Smooth cinematic camera orbit to the arriving stop
    if (ctrl.camTween) {
      ctrl.camTween.kill();
    }
    const targetLat = targetNode.latLon.lat - 0.55;
    const targetLon = targetNode.latLon.lon;
    const deltaLon = ((targetLon - ctrl.camState.lon + 540) % 360) - 180;

    ctrl.camTween = gsap.to(ctrl.camState, {
      lat: targetLat,
      lon: ctrl.camState.lon + deltaLon,
      distance: 3.52,
      duration: 2.05,
      ease: 'power2.inOut',
      onComplete: () => {
        ctrl.camTween = null;
      },
    });

    return () => {
      if (ctrl.flightPulse.tween) {
        ctrl.flightPulse.tween.kill();
        ctrl.flightPulse.tween = null;
      }
      ctrl.flightPulse.active = false;
    };
  }, [autopilotActive, autopilotPhase, flightTriggerKey, activeStopIndex, prevStopIndex, journeyStopNodes]);

  // 5. Pause/Resume active flight tweens cleanly if user pauses during Phase 1
  useEffect(() => {
    const ctrl = threeRef.current;
    if (autopilotPaused) {
      ctrl.camTween?.pause();
      ctrl.flightPulse.tween?.pause();
    } else if (autopilotActive && autopilotPhase === 'globe_fly') {
      ctrl.camTween?.resume();
      ctrl.flightPulse.tween?.resume();
    }
  }, [autopilotPaused, autopilotActive, autopilotPhase]);

  const activeTargetStop = journeyStopNodes[activeStopIndex] || journeyStopNodes[0];

  return (
    <div className="relative h-[580px] w-full overflow-hidden border border-[var(--border-brass)] bg-[#0B0A09] sm:h-[650px] lg:h-[700px]">
      {/* Subtle obsidian & warm antique-brass radial studio backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(201,166,107,0.11) 0%, rgba(22,20,18,0.5) 42%, #0B0A09 78%)',
        }}
      />

      {/* Three.js WebGL Mount */}
      {webglError ? (
        <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <Compass className="h-8 w-8 text-[#C9A66B]" strokeWidth={1.3} />
          <p className="font-editorial mt-3 text-xl text-[#EDE8DF]">
            Trình duyệt chưa hỗ trợ WebGL 3D
          </p>
          <p className="mt-1 max-w-md text-xs text-[#968E82]">
            Bạn vẫn có thể nhấn &ldquo;Khởi hành Tự động&rdquo; bên dưới để xem phim tài liệu 2.5D.
          </p>
        </div>
      ) : (
        <div ref={viewportRef} className="relative h-full w-full touch-none" />
      )}

      {/* Top-Left Telemetry Badge */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1.5 sm:top-6 sm:left-6">
        <div className="inline-flex items-center gap-2 border border-[#C9A66B]/30 bg-[#161412]/80 px-3 py-1.5 backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              autopilotActive && !autopilotPaused
                ? 'animate-pulse bg-[#C9A66B]'
                : 'bg-[#C9A66B]/55'
            }`}
          />
          <span className="tabular-meta text-[10px] tracking-[0.2em] text-[#C9A66B] uppercase">
            {autopilotActive
              ? autopilotPaused
                ? 'Ống kính thủ công · Đã tạm dừng'
                : `Đang bay tới trạm ${String(activeStopIndex + 1).padStart(2, '0')}/${String(journeyStopNodes.length).padStart(2, '0')}`
              : 'Quả cầu Di sản 3D · 64 Tỉnh Thành'}
          </span>
        </div>

        {autopilotActive && activeTargetStop && (
          <div className="border border-[#C9A66B]/20 bg-[#0B0A09]/75 px-3 py-1.5 backdrop-blur-sm">
            <p className="font-editorial text-base text-[#EDE8DF]">
              {activeTargetStop.destination?.name || activeTargetStop.province?.name}
            </p>
            <p className="tabular-meta text-[10px] tracking-[0.14em] text-[#968E82]">
              {activeTargetStop.province?.name} ·{' '}
              {activeTargetStop.destination?.coordinates || activeTargetStop.province?.coordinates}
            </p>
          </div>
        )}
      </div>

      {/* Top-Right Floating Autopilot Launch Button (displays km & stop count) */}
      <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2 sm:top-6 sm:right-6">
        <button
          type="button"
          onClick={() => {
            playShutterClick();
            if (autopilotActive) {
              onTogglePause?.();
            } else {
              onStartAutopilot?.(selectedJourney?.id);
            }
          }}
          className="group inline-flex min-h-[46px] items-center gap-3 border border-[#C9A66B]/60 bg-[#161412]/88 px-4 py-2.5 text-left shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all duration-300 hover:border-[#C9A66B] hover:bg-[#1E1A16]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C9A66B] text-[#0B0A09] transition-transform duration-300 group-hover:scale-105">
            {autopilotActive && !autopilotPaused ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
            )}
          </span>
          <span className="flex flex-col">
            <span className="text-xs font-medium tracking-[0.06em] text-[#EDE8DF]">
              {autopilotActive
                ? autopilotPaused
                  ? 'Tiếp tục Hành trình'
                  : 'Đang phát Tự động'
                : '▶ Khởi hành Tự động'}
            </span>
            {selectedJourney && (
              <span className="tabular-meta text-[10px] tracking-[0.14em] text-[#C9A66B]">
                {selectedJourney.totalKm.toLocaleString('vi-VN')} km ·{' '}
                {String(selectedJourney.stops.length).padStart(2, '0')} trạm di sản
              </span>
            )}
          </span>
        </button>

        <p className="hidden text-[10px] tracking-[0.12em] text-[#968E82] sm:block">
          Kéo xoay quả cầu · Cuộn để thu phóng · Chạm điểm sáng để dừng xem
        </p>
      </div>

      {/* Raycasted Pin Hover Tooltip */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-30 max-w-[230px] -translate-x-1/2 -translate-y-[120%] border border-[#C9A66B]/45 bg-[#161412]/92 px-3 py-2 shadow-xl backdrop-blur-md"
          style={{
            left: `${hoveredInfo.x}px`,
            top: `${hoveredInfo.y}px`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="tabular-meta text-[9.5px] tracking-[0.18em] text-[#C9A66B] uppercase">
              {hoveredInfo.stopOrder ? `TRẠM ${hoveredInfo.stopOrder}` : hoveredInfo.code || 'VIỆT NAM'}
            </span>
            <MapPin className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.6} />
          </div>
          <p className="font-editorial mt-0.5 text-sm leading-snug text-[#EDE8DF]">
            {hoveredInfo.title}
          </p>
          {hoveredInfo.subtitle && (
            <p className="tabular-meta mt-0.5 truncate text-[10px] text-[#968E82]">
              {hoveredInfo.subtitle}
            </p>
          )}
        </div>
      )}

      {/* Bottom Minimalist Journey Dock (Frosted Glass #161412/80, Border #C9A66B/30) */}
      <div className="absolute right-3 bottom-3 left-3 z-20 sm:right-5 sm:bottom-5 sm:left-5">
        <div className="mx-auto max-w-5xl border border-[#C9A66B]/30 bg-[#161412]/80 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-3">
          {/* Active route micro summary bar */}
          {selectedJourney && (
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#C9A66B]/18 pb-2 text-[11px]">
              <div className="flex min-w-0 items-center gap-2">
                <Navigation className="h-3.5 w-3.5 shrink-0 text-[#C9A66B]" strokeWidth={1.5} />
                <span className="truncate font-light text-[#EDE8DF]/90">
                  {selectedJourney.subtitle}
                </span>
              </div>
              <span className="tabular-meta shrink-0 text-[10px] tracking-[0.14em] text-[#C9A66B]">
                Mùa đẹp: {selectedJourney.bestSeason}
              </span>
            </div>
          )}

          {/* 4 Curated Journeys Selector */}
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
            {journeys.map((journey, idx) => {
              const isSelected = journey.id === selectedJourney?.id;
              return (
                <button
                  key={journey.id}
                  type="button"
                  onClick={() => {
                    playShutterClick();
                    onSelectJourney?.(journey.id);
                  }}
                  className={`group flex flex-col items-start justify-between border px-3 py-2 text-left transition-all duration-300 ${
                    isSelected
                      ? 'border-[#C9A66B] bg-[#C9A66B]/14 text-[#EDE8DF]'
                      : 'border-white/8 bg-[#0B0A09]/45 text-[#968E82] hover:border-[#C9A66B]/40 hover:text-[#EDE8DF]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="tabular-meta text-[9.5px] tracking-[0.18em] text-[#C9A66B] uppercase">
                      Tuyến 0{idx + 1}
                    </span>
                    <span className="tabular-meta text-[9.5px] text-[#968E82]">
                      {journey.totalKm.toLocaleString('vi-VN')} km
                    </span>
                  </div>
                  <p className="font-editorial mt-1 line-clamp-1 text-sm font-normal text-[#EDE8DF]">
                    {journey.title}
                  </p>
                  <div className="mt-1 flex w-full items-center justify-between text-[10px] text-[#968E82]">
                    <span>{journey.stops.length} điểm di sản</span>
                    {journey.id === 'di-san-xuyen-viet' && (
                      <span className="inline-flex items-center gap-1 text-[9.5px] text-[#C9A66B]">
                        <Sparkles className="h-2.5 w-2.5" />
                        Mặc định
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
