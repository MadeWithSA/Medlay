// Четыре мира каталога. slug совпадает с коллекцией и панорамой.
const BG = '/assets/backgrounds';
export const WORLDS = [
  { slug: 'botanical', key: 'world_botanical', brand: 'Botanical', bg: `${BG}/panoramas/botanical-world.jpg`, particle: 'petal' },
  { slug: 'mafia-noir', key: 'world_mafia', brand: 'Mafia Noir', bg: `${BG}/panoramas/mafia-noir-world.jpg`, particle: 'ember' },
  { slug: 'royal-baroque', key: 'world_rome', brand: 'Royal Baroque', bg: `${BG}/panoramas/royal-baroque-world.jpg`, particle: 'gold' },
  { slug: 'midnight-glacier', key: 'world_ice', brand: 'Midnight Glacier', bg: `${BG}/panoramas/midnight-glacier-world.jpg`, particle: 'snow' },
];
