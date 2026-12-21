export const gateCopy = {
  "title": "Rani ki Vav",
  "subtitle": "A descent into the Queen's Stepwell.",
  "hint": "Best with sound. Scroll to descend.",
  "note": "A stylized 3D reconstruction. Depths are illustrative.",
  "descend": "Descend",
  "preparing": "Preparing the descent…",
  "reading": "Reading mode",
  "quality": "Quality",
  "readingProgress": "Reading progress",
  "lite": "Lite"
} as const

export const hudCopy = {
  "wordmark": "RANI KI VAV",
  "auto": "Auto",
  "sound": "Sound",
  "illustrativeDepth": "ILLUSTRATIVE DEPTH",
  "tank": "TANK 23 M",
  "shaft": "SHAFT 30 M",
  "slider": "CHASE THE LIGHT (ILLUSTRATIVE)",
  "sunHint": "Move the sun. Watch the light travel the stairs."
} as const

export const premiumCopy = {
  more: 'More',
  section: 'Cross-section',
  sectionSummary: 'Seven flights · four pavilions',
  east: 'EAST',
  west: 'WEST',
  tank: 'TANK · ABOUT 23 M',
  shaft: 'SHAFT · ABOUT 30 M',
  photo: 'Photo mode',
  film: 'Film mode',
  photoTitle: 'Rani ki Vav, {depth} m',
  hashtag: '#DeployWithEmbarko',
} as const

export const statusCopy = {
  "readingFallback": "The 3D scene is unavailable.",
  "noWebgl": "This browser could not start WebGL2.",
  "contextLost": "The browser lost its connection to the 3D scene."
} as const

export const captions = [
  {
    "id": "C1",
    "start": 0.01,
    "end": 0.04,
    "text": "Patan, Gujarat. The eleventh century."
  },
  {
    "id": "C2",
    "start": 0.045,
    "end": 0.08,
    "text": "Built as a memorial to a king, and attributed to his queen, Udayamati."
  },
  {
    "id": "C3",
    "start": 0.085,
    "end": 0.12,
    "text": "It doesn't rise from the ground. It drops into it."
  },
  {
    "id": "C4",
    "start": 0.15,
    "end": 0.2,
    "text": "Seven levels of stairs."
  },
  {
    "id": "C5",
    "start": 0.22,
    "end": 0.28,
    "text": "Designed as an inverted temple, honouring the sanctity of water."
  },
  {
    "id": "C6",
    "start": 0.3,
    "end": 0.36,
    "text": "Four pillared pavilions, each with more storeys than the last as you go west."
  },
  {
    "id": "H3",
    "start": 0.44,
    "end": 0.48,
    "text": "Every wall is a story.",
    "hint": "Tap the glowing niches."
  },
  {
    "id": "C7",
    "start": 0.66,
    "end": 0.7,
    "text": "The corridor ends at a tank, twenty-three metres down."
  },
  {
    "id": "C8",
    "start": 0.72,
    "end": 0.78,
    "text": "Beyond it, the well: a shaft ten metres across and thirty metres deep."
  },
  {
    "id": "C9",
    "start": 0.8,
    "end": 0.85,
    "text": "Then the river moved. Flood silt buried the stepwell for over seven centuries."
  },
  {
    "id": "C10",
    "start": 0.86,
    "end": 0.9,
    "text": "Excavated in the 1940s. Restored in the 1980s."
  }
] as const

export const nicheCards = [
  {
    "title": "The ten avatars.",
    "body": "The Dashavatara, the ten incarnations of Vishnu, is carved along the walls. Panels include Varaha, Vamana, Parashurama and Kalki.",
    "source": "Source"
  },
  {
    "title": "On the cosmic serpent.",
    "body": "Vishnu reclines on the thousand-hooded snake Shesha, afloat on the celestial ocean.",
    "source": "Source"
  },
  {
    "title": "The cosmic form.",
    "body": "Vishwarupa, the cosmic form of Vishnu, appears here too. Vishnu's sculptures outnumber those of any other deity.",
    "source": "Source"
  },
  {
    "title": "The goddess.",
    "body": "Durga is shown killing the demon Mahishasura.",
    "source": "Source"
  },
  {
    "title": "Celestial beings.",
    "body": "One apsara applies lip paint or chews an aromatic twig. Another wards off a monkey clinging to her leg.",
    "source": "Source"
  },
  {
    "title": "Serpent princess and dancers.",
    "body": "A nagakanya stands with long hair and a swan. Celestial dancers hold classical poses.",
    "source": "Source"
  },
  {
    "title": "Everyday life.",
    "body": "A woman combs her hair and looks in a mirror. Another writes a letter. A mother points at the moon to distract her child.",
    "source": "Source"
  },
  {
    "title": "Patterns and beasts.",
    "body": "Lattice designs resembling Patola textiles appear on the northern entrance wall. Kirtimukhas and makaras decorate the pillars, with horses, elephants and lions along the mouldings.",
    "source": "Source"
  }
] as const

export const closingCopy = {
  "heading": "Rani ki Vav today.",
  "body": "More than 500 principal sculptures and over a thousand minor ones. A UNESCO World Heritage Site since 2014, and on the back of India's ₹100 note since 2018.",
  "finePrint": "Our model shows a complete, idealised structure. The real monument is missing some pavilion storeys, and its reconstructed parts are smooth and undecorated.",
  "buttons": [
    "Share my depth",
    "Sources",
    "About",
    "Replay"
  ]
} as const

export const aboutCopy = "Built by Jeet Prajapati for the Embarko Student Challenge. Everything you see and hear is generated in your browser, with no stock images or audio files. Facts come from the sources listed. This is an educational reconstruction, not an official representation, and is not affiliated with UNESCO or the Archaeological Survey of India." as const

export const metaCopy = {
  "title": "Rani ki Vav: a descent into an 11th-century stepwell",
  "description": "Scroll down into Rani ki Vav, the Queen's Stepwell of Patan, Gujarat, in a cinematic 3D experience."
} as const

export const shareText = "I just descended {N} m into Rani ki Vav, a stepwell from the 11th century. Try it: {url} #DeployWithEmbarko" as const

export const readingActs = [
  { name: 'Threshold', lines: ['C1', 'C2', 'C3'], facts: ['F1', 'F5'] },
  { name: 'Descent', lines: ['C4', 'C5', 'C6'], facts: ['F2', 'F4'] },
  { name: 'Carvings', lines: ['H3'], facts: ['F8'] },
  { name: 'Tank and shaft', lines: ['C7', 'C8', 'C9', 'C10'], facts: ['F3', 'F6'] },
  { name: 'Ascent', lines: [], facts: ['F7', 'F9'] },
] as const

export const shareCopy = {
  share: 'Share',
  save: 'Save image',
  copy: 'Copy link',
  copied: 'Link copied.',
  selectLink: 'Select and copy the link.',
  imageUnavailable: 'The share image is unavailable.',
} as const
