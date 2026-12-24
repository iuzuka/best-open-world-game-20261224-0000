// Aurelia Reach — Lantern Courier: world constants, landmarks, and the quest route.
// An original open-world courier adventure: cross one island on foot, horseback,
// and by sailboat, relighting five great lanterns before the festival night.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3600;
export const WORLD_H = 2600;
export const TILE = 40;
export const COLS = Math.ceil(WORLD_W / TILE);
export const ROWS = Math.ceil(WORLD_H / TILE);

// Isometric projection: world (x east, y south) -> screen offsets from camera.
export const ISO_X = 0.74;
export const ISO_Y = 0.37;

export const LANDMARKS = [
  { id: 'village', name: 'Lantern Village', x: 640, y: 1680, icon: '⌂', color: '#ffb454',
    blurb: 'Home of the courier guild. Elder Maren keeps the festival ledger.' },
  { id: 'windmill', name: 'Windmill Hill', x: 1240, y: 860, icon: '✦', color: '#f2e3a1',
    blurb: 'Old Tomas grinds amber wheat above the pinewood.' },
  { id: 'shrine', name: 'Crystal Shrine', x: 2080, y: 560, icon: '◆', color: '#9be7ff',
    blurb: 'Sky crystals hum where the ridge wind pours through the arch.' },
  { id: 'observatory', name: 'Star Observatory', x: 2920, y: 640, icon: '☾', color: '#c9b8ff',
    blurb: 'Astronomer Vale charts the lantern stars from the brass dome.' },
  { id: 'lighthouse', name: 'Lighthouse Point', x: 3220, y: 1680, icon: '♜', color: '#ff8a7a',
    blurb: 'Keeper Bram tends the great lamp over the eastern shoals.' },
  { id: 'harbor', name: 'Ember Harbor', x: 560, y: 2280, icon: '⚓', color: '#7ad0c3',
    blurb: 'Fishing boats, salt crates, and the fastest sail in the Reach.' },
  { id: 'ruins', name: 'Sunken Ruins', x: 2620, y: 2220, icon: '♆', color: '#ffd97a',
    blurb: 'A drowned temple island. The last lantern sleeps in its court.' },
  { id: 'castle', name: 'Thornkeep Castle', x: 1820, y: 1460, icon: '♞', color: '#e8e3d8',
    blurb: 'The old keep watches the crossroads at the heart of the island.' },
  { id: 'camp', name: 'Pinewood Camp', x: 980, y: 1320, icon: '▲', color: '#a8d08d',
    blurb: 'Woodcutters rest here between the village and the hill.' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Roads connect the island: each route is walked, ridden, or sailed in the story.
export const ROADS = [
  ['village', 'camp'], ['camp', 'windmill'], ['windmill', 'shrine'],
  ['shrine', 'observatory'], ['observatory', 'lighthouse'],
  ['village', 'harbor'], ['village', 'castle'], ['castle', 'shrine'],
  ['castle', 'lighthouse'], ['camp', 'castle'],
];

// The festival route: six deliveries, each unlocking a new way to travel.
export const QUESTS = [
  { target: 'windmill', title: 'Oil for the Windmill',
    text: 'Carry lantern oil north to Windmill Hill. Follow the gold route.',
    done: 'Tomas lights the hill lantern. "Take my mare, courier — she knows every road."',
    reward: 'Horse unlocked — press F beside the mare to ride.' },
  { target: 'shrine', title: 'A Crystal for the Shrine',
    text: 'Ride east to the Crystal Shrine and set the sky crystal in its arch.',
    done: 'The arch sings. A pillar of blue light marks the shrine for all the Reach.',
    reward: 'Shrine lantern lit · +2 star shards' },
  { target: 'observatory', title: 'Charts for Astronomer Vale',
    text: 'Cross the high ridge to the Star Observatory before the stars turn.',
    done: 'Vale aligns the dome. "The lighthouse keeper waits for your signal."',
    reward: 'Observatory lantern lit · stamina up' },
  { target: 'lighthouse', title: 'Signal the Shoals',
    text: 'Descend to Lighthouse Point and wake the great lamp with Keeper Bram.',
    done: 'The beam sweeps the shoals. Bram points south: "Ember Harbor, quick now."',
    reward: 'Lighthouse lit · the sea route is safe' },
  { target: 'harbor', title: 'The Fastest Sail',
    text: 'Return across the island to Ember Harbor and claim the courier sailboat.',
    done: 'Captain Sella hands you the tiller. "The Sunken Ruins, east across the bay."',
    reward: 'Sailboat unlocked — press F at the dock to sail.' },
  { target: 'ruins', title: 'The Last Lantern',
    text: 'Sail east to the Sunken Ruins and light the last festival lantern.',
    done: 'Gold fire blooms over the drowned court. Every lantern in the Reach answers.',
    reward: 'All six lanterns lit!' },
  { target: 'village', title: 'Home for the Festival',
    text: 'Sail and ride home to Lantern Village. The festival begins at dusk.',
    done: 'Maren opens the ledger and smiles. "The Reach is lit, courier. Dance."',
    reward: 'Festival night — you win. Free roam unlocked.' },
];

export const NPCS = [
  { name: 'Elder Maren', home: 'village', dx: 60, dy: 30, color: '#8e5ea2',
    line: 'Six lanterns, one courier. The festival ledger believes in you.' },
  { name: 'Old Tomas', home: 'windmill', dx: 90, dy: 60, color: '#c98a4b',
    line: 'Wind is good today. The mare is faster than the wind, mind.' },
  { name: 'Astronomer Vale', home: 'observatory', dx: -80, dy: 70, color: '#5a6fc9',
    line: 'I charted your route in the stars. It looked… scenic.' },
  { name: 'Keeper Bram', home: 'lighthouse', dx: -90, dy: 40, color: '#c94b4b',
    line: 'Mind the shoals, courier. The lamp will mind the rest.' },
  { name: 'Captain Sella', home: 'harbor', dx: 80, dy: -20, color: '#2e8b7a',
    line: 'That sail has outrun three storms and one very rude gull.' },
  { name: 'Woodcutter Fen', home: 'camp', dx: 40, dy: 50, color: '#6a9a4f',
    line: 'Star shards hide where the grass sparkles. Twelve in the Reach, they say.' },
  { name: 'Guard Ivo', home: 'castle', dx: 100, dy: 80, color: '#7a7f8a',
    line: 'Thornkeep stands. Mostly. The east tower leans with character.' },
];

export const CONTROLS = [
  ['W A S D / arrows', 'walk · ride · sail'],
  ['Shift', 'sprint (stamina)'],
  ['E', 'talk · deliver · light lantern'],
  ['F', 'mount horse · board boat'],
  ['M or Tab', 'world map'],
  ['Mouse', 'click to walk there'],
  ['Space', 'hop'],
  ['T', 'wait — pass time to dusk/dawn'],
  ['N', 'sound on/off'],
];
