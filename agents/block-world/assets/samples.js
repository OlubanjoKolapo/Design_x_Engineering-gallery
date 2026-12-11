// Sample content for the demos. All made up for this gallery: swap any of it for your own.

/** A made-up mark: a sun setting behind two bars. Not anyone's logo. */
export const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <circle cx="100" cy="84" r="52" fill="#ff7a3d"/>
  <rect x="22" y="128" width="156" height="22" rx="11" fill="#1f2a5c"/>
  <rect x="48" y="160" width="104" height="22" rx="11" fill="#2f45e8"/>
</svg>`;

/** A second made-up mark, used by the playgrounds: a ring with a notch. */
export const RING_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <path d="M100 20a80 80 0 1 0 80 80h-40a40 40 0 1 1-40-40z" fill="#111"/>
  <rect x="120" y="20" width="60" height="60" rx="14" fill="#111"/>
</svg>`;

/** Seeded random numbers, so the sample data is the same on every visit. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rolling hills: a made-up height map (not real data), rows × cols. */
export function hills(rows = 34, cols = 34, seed = 4) {
  const r = seeded(seed);
  const bumps = Array.from({ length: 7 }, () => [r() * cols, r() * rows, 3 + r() * 7, 0.4 + r()]);
  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => bumps.reduce((h, [bx, by, w, a]) => h + a * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * w * w)), 0) + 0.04 * Math.sin(x * 0.9) * Math.cos(y * 0.7)),
  );
}

/** Made-up monthly figures for the chart demos. */
export function series(n = 48, seed = 9) {
  const r = seeded(seed);
  let v = 100;
  return Array.from({ length: n }, () => (v = Math.max(20, v + (r() - 0.44) * 9)));
}

/** Some of the world's large cities: [latitude, longitude, name]. Positions are approximate. */
export const CITIES = [
  [35.68, 139.69, 'Tokyo'], [28.61, 77.21, 'Delhi'], [31.23, 121.47, 'Shanghai'], [-23.55, -46.63, 'São Paulo'],
  [19.43, -99.13, 'Mexico City'], [30.04, 31.24, 'Cairo'], [19.08, 72.88, 'Mumbai'], [39.9, 116.4, 'Beijing'],
  [23.81, 90.41, 'Dhaka'], [34.69, 135.5, 'Osaka'], [40.71, -74.01, 'New York'], [24.86, 67.0, 'Karachi'],
  [-34.6, -58.38, 'Buenos Aires'], [41.01, 28.98, 'Istanbul'], [6.52, 3.38, 'Lagos'], [-4.44, 15.27, 'Kinshasa'],
  [14.6, 120.98, 'Manila'], [-22.91, -43.17, 'Rio de Janeiro'], [23.13, 113.26, 'Guangzhou'], [34.05, -118.24, 'Los Angeles'],
  [55.76, 37.62, 'Moscow'], [48.86, 2.35, 'Paris'], [-6.21, 106.85, 'Jakarta'], [51.51, -0.13, 'London'],
  [-12.05, -77.04, 'Lima'], [13.76, 100.5, 'Bangkok'], [37.57, 126.98, 'Seoul'], [4.71, -74.07, 'Bogotá'],
  [35.69, 51.39, 'Tehran'], [-1.29, 36.82, 'Nairobi'], [-33.87, 151.21, 'Sydney'], [41.88, -87.63, 'Chicago'],
  [-26.2, 28.05, 'Johannesburg'], [1.35, 103.82, 'Singapore'], [43.65, -79.38, 'Toronto'], [52.52, 13.4, 'Berlin'],
  [40.42, -3.7, 'Madrid'], [33.89, 35.5, 'Beirut'], [-37.81, 144.96, 'Melbourne'], [64.15, -21.94, 'Reykjavík'],
];
