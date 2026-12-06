const escapeXml = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const makeArtworkDataUri = ({ title, tag, width, height, bg1, bg2, accent }) => {
  const safeTitle = escapeXml(title);
  const safeTag = escapeXml(tag);
  const isWide = width > height;
  const titleSize = isWide ? 64 : 34;
  const tagSize = isWide ? 24 : 16;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="75%" cy="25%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  <circle cx="${Math.round(width * 0.78)}" cy="${Math.round(height * 0.28)}" r="${Math.round(Math.min(width, height) * 0.22)}" fill="${accent}" fill-opacity="0.18"/>
  <circle cx="${Math.round(width * 0.2)}" cy="${Math.round(height * 0.75)}" r="${Math.round(Math.min(width, height) * 0.16)}" fill="#ffffff" fill-opacity="0.06"/>
  ${
    isWide
      ? ''
      : `<rect x="28" y="28" rx="14" ry="14" width="${Math.min(width - 56, safeTag.length * 12 + 32)}" height="32" fill="${accent}" fill-opacity="0.85"/>
         <text x="44" y="50" font-family="sans-serif" font-size="${tagSize}" font-weight="700" fill="#ffffff">${safeTag}</text>
         <text x="28" y="${height - 56}" font-family="sans-serif" font-size="${titleSize}" font-weight="700" fill="#ffffff">${safeTitle}</text>`
  }
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const makeMediaItem = ({ name, description, tag, bg1, bg2, accent }, { width, height }) => ({
  name,
  description,
  images: [
    {
      imageInstances: [
        {
          imageInfo: {
            width,
            height,
            fullPath: makeArtworkDataUri({
              title: name,
              tag,
              width,
              height,
              bg1,
              bg2,
              accent,
            }),
          },
        },
      ],
    },
  ],
});

const ROTATOR_ITEMS = [
  {
    name: 'Astral Horizon',
    description:
      'A drifting salvage crew uncovers an ancient orbital relay that rewrites the map of the outer colonies.',
    tag: 'FEATURED',
    bg1: '#12072b',
    bg2: '#2d0b59',
    accent: '#ff4ecd',
  },
  {
    name: 'Neon Shogun',
    description:
      'In a rain-soaked megacity, a lone courier guards the last analog archive from corporate syndicates.',
    tag: 'PREMIERE',
    bg1: '#081c2e',
    bg2: '#143d59',
    accent: '#00e5ff',
  },
  {
    name: 'Clockwork Orchard',
    description:
      'Two apprentice botanists tend floating glasshouses powered by forgotten brass automata.',
    tag: 'SIMULCAST',
    bg1: '#1a2612',
    bg2: '#2e4721',
    accent: '#a3e635',
  },
  {
    name: 'Crimson Tidebreak',
    description:
      'When the sea level freezes overnight, rival harbor guilds race across the ice shelf.',
    tag: 'NEW SEASON',
    bg1: '#2b0912',
    bg2: '#5c1427',
    accent: '#fb7185',
  },
  {
    name: 'Echoes of Kestrel',
    description:
      'A glider pilot decodes radio transmissions echoing from a mountain range that vanished a century ago.',
    tag: 'POPULAR',
    bg1: '#17172e',
    bg2: '#2f2f66',
    accent: '#fbbf24',
  },
];

const SHOWS_RECENT = [
  { name: 'Astral Horizon', tag: 'EP 12', bg1: '#1b0b3b', bg2: '#43127a', accent: '#e879f9' },
  { name: 'Paper Lanterns', tag: 'EP 08', bg1: '#2b1208', bg2: '#612a11', accent: '#fb923c' },
  { name: 'Zero Meridian', tag: 'EP 04', bg1: '#071f2e', bg2: '#0e4361', accent: '#38bdf8' },
  { name: 'Velvet Static', tag: 'EP 19', bg1: '#240b29', bg2: '#52145e', accent: '#f472b6' },
  { name: 'Iron Kites', tag: 'EP 06', bg1: '#18212b', bg2: '#334155', accent: '#94a3b8' },
  { name: 'Saffron Express', tag: 'EP 11', bg1: '#2e2007', bg2: '#6b470c', accent: '#facc15' },
  { name: 'Moonlit Relay', tag: 'EP 03', bg1: '#0f172a', bg2: '#1e293b', accent: '#818cf8' },
  { name: 'Glass Harbor', tag: 'EP 09', bg1: '#092622', bg2: '#114d44', accent: '#2dd4bf' },
];

const SHOWS_POPULAR = [
  { name: 'Neon Shogun', tag: 'TOP 1', bg1: '#091b2e', bg2: '#113a63', accent: '#22d3ee' },
  { name: 'Echoes of Kestrel', tag: 'TOP 2', bg1: '#1c1836', bg2: '#392f70', accent: '#fbbf24' },
  { name: 'Crimson Tidebreak', tag: 'TOP 3', bg1: '#2e0814', bg2: '#63122c', accent: '#fb7185' },
  { name: 'Silver Circuit', tag: 'TOP 4', bg1: '#141d26', bg2: '#293b4d', accent: '#60a5fa' },
  { name: 'Bramble & Brass', tag: 'TOP 5', bg1: '#1d2612', bg2: '#3b4d24', accent: '#a3e635' },
  { name: 'Starlight Diner', tag: 'TOP 6', bg1: '#291224', bg2: '#57224b', accent: '#f472b6' },
  { name: 'Cipher Academy', tag: 'TOP 7', bg1: '#122429', bg2: '#214954', accent: '#34d399' },
  { name: 'Solaris Drift', tag: 'TOP 8', bg1: '#2b1608', bg2: '#5c2e0e', accent: '#f97316' },
];

const FILMS_RECENT = [
  {
    name: 'The Seventh Observatory',
    tag: 'FILM',
    bg1: '#0f1029',
    bg2: '#262863',
    accent: '#c084fc',
  },
  {
    name: 'Summer of Paper Cranes',
    tag: 'FILM',
    bg1: '#291418',
    bg2: '#5e2933',
    accent: '#fda4af',
  },
  { name: 'Submarine Nocturne', tag: 'FILM', bg1: '#071b24', bg2: '#0d394d', accent: '#38bdf8' },
  { name: 'City Above the Clouds', tag: 'FILM', bg1: '#172133', bg2: '#2c4166', accent: '#fde047' },
  { name: 'The Last Tramway', tag: 'FILM', bg1: '#211a14', bg2: '#473729', accent: '#fb923c' },
  { name: 'Winter in Cobalt', tag: 'FILM', bg1: '#0d1b2a', bg2: '#1b3a59', accent: '#93c5fd' },
  { name: 'Garden of Sparks', tag: 'FILM', bg1: '#1b2615', bg2: '#364f29', accent: '#86efac' },
  { name: 'Mirage Station', tag: 'FILM', bg1: '#2b1026', bg2: '#5c1f50', accent: '#f0abfc' },
];

const SIMULCASTS_RECENT = [
  { name: 'Clockwork Orchard', tag: 'NEW', bg1: '#182610', bg2: '#314d20', accent: '#a3e635' },
  { name: 'Orbital Courier', tag: 'NEW', bg1: '#0e1a2e', bg2: '#1d3761', accent: '#60a5fa' },
  { name: 'ember.exe', tag: 'NEW', bg1: '#2e0d0d', bg2: '#611b1b', accent: '#f87171' },
  { name: 'Tea House Ghosts', tag: 'NEW', bg1: '#1e162b', bg2: '#3e2d59', accent: '#c4b5fd' },
  { name: 'Valkyrie Courier', tag: 'NEW', bg1: '#12232e', bg2: '#214459', accent: '#2dd4bf' },
  { name: 'Prism Foundry', tag: 'NEW', bg1: '#291529', bg2: '#592b59', accent: '#f472b6' },
  { name: 'Dune Cartographer', tag: 'NEW', bg1: '#2b1f0c', bg2: '#5c4116', accent: '#fbbf24' },
  { name: 'Raincoat Detective', tag: 'NEW', bg1: '#141d24', bg2: '#283b4a', accent: '#38bdf8' },
];

const MOCK_ROUTES = {
  '/api/racks/1': {
    panels: [
      {
        data: {
          items: ROTATOR_ITEMS.map((item) => makeMediaItem(item, { width: 1920, height: 1080 })),
        },
      },
    ],
  },
  '/api/shows/recent': {
    list: SHOWS_RECENT.map((item) =>
      makeMediaItem({ description: '', ...item }, { width: 400, height: 600 }),
    ),
  },
  '/api/shows/popular': {
    list: SHOWS_POPULAR.map((item) =>
      makeMediaItem({ description: '', ...item }, { width: 400, height: 600 }),
    ),
  },
  '/api/films/recent': {
    list: FILMS_RECENT.map((item) =>
      makeMediaItem({ description: '', ...item }, { width: 400, height: 600 }),
    ),
  },
  '/api/simulcasts/recent': {
    list: SIMULCASTS_RECENT.map((item) =>
      makeMediaItem({ description: '', ...item }, { width: 400, height: 600 }),
    ),
  },
};

export const getMockJSON = (url) => {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'tv.animelab.com' && MOCK_ROUTES[parsed.pathname]) {
      return MOCK_ROUTES[parsed.pathname];
    }
  } catch {
    return null;
  }
  return null;
};
