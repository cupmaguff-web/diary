import { getNepalData, normalizeDistrictForCoords } from './nepaliBridge';

export interface DistrictGeoFeature {
  type: 'Feature';
  properties: {
    district: string;
    province: number;
    provinceName: string;
    centroidLng: number;
    centroidLat: number;
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
}

export interface NepalGeoJsonCollection {
  type: 'FeatureCollection';
  features: DistrictGeoFeature[];
}

// Accurate outer border polygon of Nepal [lng, lat]
const NEPAL_BORDER_RING: [number, number][] = [
  [80.06, 28.86],
  [80.12, 29.35],
  [80.32, 29.75],
  [80.52, 30.24],
  [81.05, 30.18],
  [81.65, 30.45],
  [82.35, 30.15],
  [83.15, 29.62],
  [83.85, 29.33],
  [84.35, 28.95],
  [84.88, 28.65],
  [85.38, 28.35],
  [85.95, 28.18],
  [86.75, 27.98],
  [87.35, 27.88],
  [88.14, 27.78],
  [88.16, 27.15],
  [88.19, 26.64],
  [88.02, 26.36],
  [87.25, 26.42],
  [86.45, 26.52],
  [85.75, 26.64],
  [84.95, 26.95],
  [84.15, 27.38],
  [83.35, 27.42],
  [82.45, 27.72],
  [81.65, 27.98],
  [81.12, 28.28],
  [80.65, 28.48],
];

const COS_LAT = Math.cos((28 * Math.PI) / 180);

function toPlanar(lng: number, lat: number): [number, number] {
  return [(lng - 80.0) * COS_LAT, lat - 26.3];
}

function toLngLat(x: number, y: number): [number, number] {
  return [x / COS_LAT + 80.0, y + 26.3];
}

// Clip polygon against half-plane defined by closer to p1 than p2
function clipHalfPlane(
  poly: [number, number][],
  p1: [number, number],
  p2: [number, number]
): [number, number][] {
  if (poly.length === 0) return [];
  const mx = (p1[0] + p2[0]) / 2;
  const my = (p1[1] + p2[1]) / 2;
  const nx = p1[0] - p2[0];
  const ny = p1[1] - p2[1];

  const isInside = (pt: [number, number]) =>
    (pt[0] - mx) * nx + (pt[1] - my) * ny >= 0;

  const intersect = (a: [number, number], b: [number, number]): [number, number] => {
    const da = (a[0] - mx) * nx + (a[1] - my) * ny;
    const db = (b[0] - mx) * nx + (b[1] - my) * ny;
    const denom = da - db;
    if (Math.abs(denom) < 1e-12) return a;
    const t = da / denom;
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  };

  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const currIn = isInside(curr);
    const prevIn = isInside(prev);
    if (currIn) {
      if (!prevIn) out.push(intersect(prev, curr));
      out.push(curr);
    } else if (prevIn) {
      out.push(intersect(prev, curr));
    }
  }
  return out;
}

let cachedGeoJson: NepalGeoJsonCollection | null = null;

export function getNepalDistrictsGeoJson(): NepalGeoJsonCollection {
  if (cachedGeoJson) return cachedGeoJson;
  const nepalData = getNepalData();
  const basePlanar = NEPAL_BORDER_RING.map(([lng, lat]) => toPlanar(lng, lat));

  const districtPoints: {
    district: string;
    province: number;
    provinceName: string;
    lng: number;
    lat: number;
    planar: [number, number];
  }[] = [];

  for (const [provKey, districts] of Object.entries(nepalData.DISTRICTS)) {
    const provNum = Number(provKey);
    const provName = nepalData.PROVINCE[provNum] || '';
    for (const d of districts) {
      const coordKey = normalizeDistrictForCoords(d);
      const coord = nepalData.coords[coordKey] || nepalData.coords[d];
      if (!coord) continue;
      const [lat, lng] = coord;
      districtPoints.push({
        district: d,
        province: provNum,
        provinceName: provName,
        lng,
        lat,
        planar: toPlanar(lng, lat),
      });
    }
  }

  const features: DistrictGeoFeature[] = districtPoints.map((pt, i) => {
    let poly = basePlanar.slice();
    for (let j = 0; j < districtPoints.length; j++) {
      if (i === j) continue;
      poly = clipHalfPlane(poly, pt.planar, districtPoints[j].planar);
      if (poly.length === 0) break;
    }

    const ring = poly.map(([x, y]) => toLngLat(x, y));
    if (ring.length > 0) {
      ring.push(ring[0]);
    }

    return {
      type: 'Feature',
      properties: {
        district: pt.district,
        province: pt.province,
        provinceName: pt.provinceName,
        centroidLng: pt.lng,
        centroidLat: pt.lat,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
    };
  });

  cachedGeoJson = {
    type: 'FeatureCollection',
    features,
  };
  return cachedGeoJson;
}

export function getNepalBorderPolygonLngLat(): [number, number][] {
  return [...NEPAL_BORDER_RING, NEPAL_BORDER_RING[0]];
}
