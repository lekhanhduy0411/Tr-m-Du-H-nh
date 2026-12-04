import * as THREE from 'three';

const DMS_REGEX =
  /(\d+(?:\.\d+)?)°(?:(\d+(?:\.\d+)?)[′'])?(?:(\d+(?:\.\d+)?)[″"])?\s*([NS])[\s,]+(\d+(?:\.\d+)?)°(?:(\d+(?:\.\d+)?)[′'])?(?:(\d+(?:\.\d+)?)[″"])?\s*([EW])/i;

/**
 * Parses Vietnamese / standard DMS coordinate strings (e.g. `9°55'27"N 106°18'12"E` or `21°01'N, 105°51'E`)
 * into decimal `{ lat, lon }`. Returns null if unparseable.
 */
export function parseDMSCoordinates(coordStr) {
  if (!coordStr || typeof coordStr !== 'string') return null;
  const match = coordStr.match(DMS_REGEX);
  if (!match) return null;

  const latDeg = parseFloat(match[1]) || 0;
  const latMin = parseFloat(match[2]) || 0;
  const latSec = parseFloat(match[3]) || 0;
  const latHem = match[4].toUpperCase();

  const lonDeg = parseFloat(match[5]) || 0;
  const lonMin = parseFloat(match[6]) || 0;
  const lonSec = parseFloat(match[7]) || 0;
  const lonHem = match[8].toUpperCase();

  let lat = latDeg + latMin / 60 + latSec / 3600;
  let lon = lonDeg + lonMin / 60 + lonSec / 3600;

  if (latHem === 'S') lat = -lat;
  if (lonHem === 'W') lon = -lon;

  return { lat, lon };
}

/**
 * Converts geographic (lat, lon) in degrees to a 3D point on a Three.js SphereGeometry
 * matching standard equirectangular UV projection (u = (lon + 180) / 360, v = (lat + 90) / 180).
 */
export function latLonToVector3(lat, lon, radius = 2.4) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);

  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);

  return new THREE.Vector3(x, y, z);
}

/**
 * Converts a 3D direction/point on the sphere back into `{ lat, lon }` in degrees.
 */
export function vector3ToLatLon(vec) {
  const n = vec.clone().normalize();
  const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)));
  const theta = Math.atan2(n.z, -n.x);
  let lon = THREE.MathUtils.radToDeg(theta) - 180;
  if (lon < -180) lon += 360;
  if (lon > 180) lon -= 360;
  return { lat, lon };
}

/**
 * Computes angular separation in degrees between two `{ lat, lon }` points.
 */
export function angularDistanceDeg(a, b) {
  if (!a || !b) return 0;
  const va = latLonToVector3(a.lat, a.lon, 1);
  const vb = latLonToVector3(b.lat, b.lon, 1);
  const dot = THREE.MathUtils.clamp(va.dot(vb), -1, 1);
  return THREE.MathUtils.radToDeg(Math.acos(dot));
}

/**
 * Builds an elevated 3D QuadraticBezierCurve3 between two surface points on the globe.
 */
export function buildGlobeArcCurve(startVec, endVec, radius = 2.4, minElevation = 0.24) {
  const dist = startVec.distanceTo(endVec);
  const mid = startVec.clone().add(endVec).multiplyScalar(0.5);
  if (mid.lengthSq() < 1e-6) {
    mid.set(0, 1, 0);
  }
  const elevation = Math.max(minElevation, Math.min(0.82, dist * 0.42));
  mid.normalize().multiplyScalar(radius + elevation);
  return new THREE.QuadraticBezierCurve3(startVec.clone(), mid, endVec.clone());
}
