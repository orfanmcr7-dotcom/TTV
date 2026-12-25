// Nine rooms on the mansion's ground floor, each furnished to start with. Positions are metres from the room's centre.
export const ROOMS = [
  { id: 'living', name: 'Living room', x0: -18, x1: -10, z0: 0.7, z1: 7.5, floor: 'plank', tint: '#a57b50', wants: ['Seating', 'Tables', 'Decor', 'Lighting', 'Storage', 'Fun'] },
  { id: 'kitchen', name: 'Kitchen', x0: -10, x1: -3, z0: -4.2, z1: 0, floor: 'tile', tint: '#c9c5bd', wants: ['Kitchen', 'Chairs', 'Lighting', 'Decor', 'Tables'] },
  { id: 'dining', name: 'Dining room', x0: -10, x1: -3, z0: 0, z1: 4.2, floor: 'parquet', tint: '#8f6844', wants: ['Tables', 'Chairs', 'Lighting', 'Storage', 'Decor'] },
  { id: 'bedroom', name: 'Main bedroom', x0: 10, x1: 18, z0: 0.7, z1: 7.5, floor: 'plank', tint: '#b18f69', wants: ['Beds', 'Storage', 'Lighting', 'Seating', 'Decor'] },
  { id: 'bath', name: 'Bathroom', x0: 10, x1: 18, z0: -5.5, z1: 0.7, floor: 'tile', tint: '#d6d3cc', wants: ['Bath', 'Decor', 'Storage', 'Lighting', 'Seating'] },
  { id: 'kids', name: 'Kids’ room', x0: 3, x1: 10, z0: -4.2, z1: 0, floor: 'plank', tint: '#c7a67e', wants: ['Beds', 'Storage', 'Fun', 'Tables', 'Chairs', 'Decor'] },
  { id: 'office', name: 'Office', x0: 3, x1: 10, z0: 0, z1: 4.2, floor: 'parquet', tint: '#7c5638', wants: ['Tables', 'Chairs', 'Storage', 'Seating', 'Lighting', 'Decor'] },
  { id: 'theater', name: 'Theater', x0: -18, x1: -10, z0: -5.5, z1: 0.7, floor: 'carpet', tint: '#3a3f55', wants: ['Seating', 'Fun', 'Lighting', 'Decor', 'Storage'] },
  { id: 'foyer', name: 'Foyer', x0: -3, x1: 3, z0: -4.2, z1: 4.2, floor: 'marble', tint: '#dedad2', blocked: [[-3, -4.2, 1.35, 4.4]], wants: ['Tables', 'Decor', 'Lighting', 'Seating', 'Storage'] },
];
for (const r of ROOMS) { r.cx = (r.x0 + r.x1) / 2; r.cz = (r.z0 + r.z1) / 2; r.hw = (r.x1 - r.x0) / 2; r.hd = (r.z1 - r.z0) / 2; }
// openings: [axis the wall runs along, its position, from, to, sill, head, kind]
export const OPENINGS = [
  ['x', 4.2, -0.8, 0.8, 0, 2.4, 'front'], ['x', -4.2, -0.4, 1.9, 0, 2.4, 'glass'],
  ['z', -10, 1.4, 2.8, 0, 2.3, 'gap'], ['x', 0.7, -17.5, -16.3, 0, 2.3, 'gap'], ['z', -3, 1.2, 3, 0, 2.3, 'gap'], ['x', 0, -4.6, -3.4, 0, 2.3, 'gap'], ['z', 3, 1.4, 2.7, 0, 2.3, 'gap'], ['z', 3, -2.7, -1.5, 0, 2.3, 'gap'], ['z', 10, 2.7, 3.9, 0, 2.3, 'gap'], ['x', 0.7, 16.4, 17.5, 0, 2.3, 'gap'],
  ['x', 7.5, -16.6, -11.4, 0.4, 2.45, 'glass'], ['z', -18, 2.2, 6, 0.6, 2.4, 'glass'], ['x', 4.2, -8.4, -4.6, 0.5, 2.4, 'glass'], ['x', -4.2, -7.6, -5.4, 1.1, 2.3, 'glass'], ['x', 4.2, 4.6, 8.4, 0.5, 2.4, 'glass'], ['x', -4.2, 5, 8, 0.9, 2.3, 'glass'],
  ['x', 7.5, 11.4, 16.6, 0.4, 2.45, 'glass'], ['z', 18, 2.2, 6, 0.6, 2.4, 'glass'], ['x', -5.5, 12.4, 15.6, 1.2, 2.4, 'glass'],
];
// type, x, z, turn in degrees, then optional colour and finish
export const START = {
  living: [['rugbig', 0, -0.3, 0, 0, 4], ['fireplace', 0, -3.05, 0], ['art', 0, -3.3, 0], ['bust', -0.55, -3, 0], ['vase', 0.6, -3, 0], ['sofa', 0, 1.35, 180, 14], ['coffee', 0, -0.2, 0], ['bowl', 0.3, -0.2, 0], ['books', -0.3, -0.2, 20], ['armchair', -2.1, -0.3, 90], ['armchair', 2.1, -0.3, 270], ['sidetall', 1.65, 1.35, 0], ['floorlamp', -1.7, 1.4, 0], ['console', 0, 2.2, 180], ['succulent', 0.4, 2.2, 0], ['piano', 2.85, -2.05, 315], ['tree', -3.4, 2.8, 0], ['lounge', 3.1, 2.3, 225], ['plant', 1.4, -3, 0], ['clock', -2.2, -3.1, 0], ['chandelier', 0, -0.2, 0]],
  kitchen: [['fridge', -2.85, -1.6, 0], ['counter', -1.35, -1.68, 0], ['range', 0.15, -1.65, 0], ['counter', 1.65, -1.68, 0], ['pantry', 3.1, -0.7, 270, 0], ['island', 0, 0.35, 0], ['bowl', -0.1, 0.25, 0], ['succulent', 2.2, -1.7, 0], ['vase', -1.9, -1.7, 0], ['stool', -0.65, 1.2, 180], ['stool', 0, 1.2, 180], ['stool', 0.65, 1.2, 180], ['globe', -0.65, 0.3, 0], ['globe', 0.65, 0.3, 0], ['sinkunit', -3.1, 0.6, 90, 0], ['tree', 3, 1.4, 0]],
  dining: [['rugbig', 0, -0.05, 0, 0, 1], ['dining', 0, -0.05, 0], ['dchair', -0.7, 0.75, 180], ['dchair', 0, 0.75, 180], ['dchair', 0.7, 0.75, 180], ['dchair', -0.7, -0.85, 0], ['dchair', 0, -0.85, 0], ['dchair', 0.7, -0.85, 0], ['carver', -1.6, -0.05, 90], ['carver', 1.6, -0.05, 270], ['chandelier', 0, -0.05, 0], ['sideboard', -1.3, -1.75, 0], ['mirror', -1.3, -2, 0], ['vase', -2, -1.75, 0], ['bust', -0.6, -1.75, 0], ['tree', -2.95, 1.5, 0], ['barcart', 1, -1.8, 0]],
  bedroom: [['rugbig', 0, 0, 0, 0, 1], ['bed', 0, -2.2, 0], ['nightstand', -1.45, -3.1, 0], ['nightstand', 1.45, -3.1, 0], ['desklamp', -1.45, -3.1, 0], ['succulent', 1.45, -3.1, 0], ['bench', 0, -0.7, 0], ['wardrobe', -3.6, -2.2, 90, 0], ['dresser', 3.7, 0.1, 270], ['books', 3.7, 0.1, 90], ['mirror', -2.55, -3.3, 0], ['loveseat', -1.8, 2.7, 180], ['coffeemod', -1.8, 1.6, 0], ['easy', -3.2, 1.3, 90], ['floorlamp', -3.55, 2.9, 0], ['tree', 3.4, 2.8, 0], ['chandelier', 0, 0.2, 0]],
  bath: [['tub', 0, -2.3, 0], ['vanity', -3.65, 0, 90], ['vase', -3.65, 0, 0], ['toilet', 3.55, -0.2, 270], ['shower', 3.2, -2.5, 0], ['towels', 1.6, 2.8, 180], ['ruground', 0, 0, 0, 0, 3], ['plant', -1.5, -2.6, 0], ['bench', -0.4, 2.7, 180], ['tree', -3.3, -2.4, 0], ['chandelier', 0, 0, 0], ['sidetall', 1.25, -2.4, 0], ['succulent', 1.25, -2.4, 0]],
  kids: [['ruground', 0.2, 0.3, 0, 5], ['bunk', -2.8, -0.95, 0], ['single', 2.75, -0.95, 0, 11], ['toybox', 0.1, -1.75, 0, 10], ['tent', -0.7, 0.3, 0, 0], ['desk', 1.4, 1.65, 0, 0, 3], ['officechair', 1.4, 1, 180, 5, 3], ['lowshelf', -0.8, 1.85, 180], ['rocker', 1.55, -1.5, 330], ['pillows', 0.6, -0.4, 30], ['prints', 3.4, 0.9, 270, 9]],
  office: [['rugbig', 0, 0.1, 0, 4, 4], ['desk', 0, -0.1, 180], ['desklamp', -0.55, -0.1, 180], ['officechair', 0, -0.85, 0, 13], ['bookcase', -1.3, -1.9, 0], ['bookcase', 0, -1.9, 0], ['bookcase', 1.3, -1.9, 0], ['easy', -0.95, 1.3, 180], ['easy', 0.95, 1.3, 180], ['floorlamp', 2.9, -1.6, 0], ['tree', 3, 1.65, 0], ['drawers', 3, -0.05, 270], ['bust', 3, -0.05, 270]],
  theater: [['screen', 0, -3, 0], ['speaker', -2.1, -2.7, 0], ['speaker', 2.1, -2.7, 0], ['recliner', -1.5, -0.2, 180], ['recliner', -0.5, -0.2, 180], ['recliner', 0.5, -0.2, 180], ['recliner', 1.5, -0.2, 180], ['pool', 1.9, 2, 0], ['barcart', -3.6, 1, 90], ['sofa', -1.2, 1.75, 180, 12], ['floorlamp', -3.5, -2.6, 0], ['tree', 3.5, -2.6, 0], ['prints', 3.9, 0.3, 270, 9]],
  foyer: [['ruground', 0.5, 1.2, 0, 4, 4], ['dininground', 0.5, 1.2, 0], ['vase', 0.5, 1.2, 0], ['chandelier', 0.5, 1.2, 0], ['console', 2.65, 0.2, 270], ['bust', 2.65, 0.2, 270], ['mirror', 2.95, 0.2, 270], ['tree', -2.4, 3.6, 0], ['tree', 2.4, 3.6, 0], ['bench', -2.7, 0.9, 90, 13], ['armchair', 2.3, -3.5, 315]],
};
export const LOOKS = [ // whole-room colour stories: main, second, light, accent, finish, metal
  ['Heritage', [4, 13, 0, 9], 1, 4], ['Coastal', [0, 5, 1, 4], 0, 5], ['Garden', [6, 7, 0, 10], 1, 4], ['Modern', [2, 3, 0, 3], 2, 5], ['Desert', [8, 1, 0, 10], 0, 4], ['Jewel box', [12, 4, 11, 10], 2, 4],
];
