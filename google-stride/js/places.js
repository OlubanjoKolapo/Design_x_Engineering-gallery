// Real places and positions (OpenStreetMap). The starting point is a public landmark, used as a simulated location.
export const START = { name: 'Your location', area: 'Kimihurura', at: [30.09345, -1.95395] }; // by Kigali Heights

export const PLACES = [
  { id: 'norrsken', name: 'Norrsken House Kigali', kind: 'Coworking space', icon: 'work', address: '1 KN 78 St, Kigali', area: 'Nyarugenge', at: [30.06001, -1.95119], aka: ['norrsken', 'norsken', 'nosken', 'noskin', 'norskin', 'norse ken', 'north ken', 'northern house', 'nosken house'] },
  { id: 'nyandungu', name: 'Nyandungu Eco-Park', kind: 'Park', icon: 'park', address: 'KG 5 Ave, Kigali', area: 'Nyandungu', at: [30.14486, -1.95427], aka: ['nyandungu', 'eco park', 'wetland', 'the park'] },
  { id: 'kimironko', name: 'Kimironko Market', kind: 'Market', icon: 'storefront', address: 'KG 153 St, Kigali', area: 'Kimironko', at: [30.12629, -1.94977], aka: ['kimironko', 'market'] },
  { id: 'amahoro', name: 'Amahoro Stadium', kind: 'Stadium', icon: 'stadium', address: 'KG 17 Ave, Kigali', area: 'Remera', at: [30.11442, -1.95502], aka: ['amahoro', 'stadium'] },
  { id: 'question', name: 'Question Coffee', kind: 'Coffee shop', icon: 'local_cafe', address: '8 KG 8 Ave, Kigali', area: 'Gishushu', at: [30.10465, -1.95449], aka: ['question coffee', 'question', 'coffee'] },
  { id: 'inema', name: 'Inema Arts Center', kind: 'Art gallery', icon: 'palette', address: 'KG 563 St, Kigali', area: 'Kacyiru', at: [30.09083, -1.94429], aka: ['inema', 'arts center', 'art gallery', 'gallery'] },
];

// Where the Home chip goes. A made-up address on a public road, so nobody's real home is in the demo.
export const HOME = { id: 'home', name: 'Home', kind: 'Sample address', icon: 'home_f', address: 'Kacyiru, Kigali (sample)', area: 'Kacyiru', at: [30.0789, -1.9402], aka: ['home', 'my house'] };

// Loops: "via" is start, waypoints, start.
const S = START.at;
export const LOOPS = [
  { id: 'lake', name: 'Golf course loop', note: 'Around the golf course lake', via: [S, [30.0985, -1.9405], [30.0945, -1.9355], [30.0915, -1.9435], S] },
  { id: 'stadium', name: 'Stadium and back', note: 'Past Amahoro and BK Arena', via: [S, [30.1147, -1.9560], [30.1150, -1.9500], [30.1010, -1.9500], S] },
  { id: 'kiyovu', name: 'Kiyovu hills', note: 'Two long climbs through town', via: [S, [30.0700, -1.9590], [30.0725, -1.9485], S] },
  { id: 'easy', name: 'Easy loop', note: 'Short and close to home', via: [S, [30.0865, -1.9560], [30.0880, -1.9490], S] },
];
