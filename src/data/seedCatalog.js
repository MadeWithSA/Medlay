// Стартовые данные. Цены, веса и характеристики камней демонстрационные: замените на реальные в /admin.

export const COLLECTIONS = [
  { slug: 'botanical', name: 'Botanical', sort: 1, bg: '/assets/backgrounds/panoramas/botanical-world.jpg',
    tagline_ru: 'Сады, птицы и медовые соты', tagline_uz: 'Bog‘lar, qushlar va asal mumi', tagline_en: 'Gardens, birds and honeycomb' },
  { slug: 'mafia-noir', name: 'Mafia Noir', sort: 2, bg: '/assets/backgrounds/panoramas/mafia-noir-world.jpg',
    tagline_ru: 'Рубин, оникс и тяжёлое золото', tagline_uz: 'Yoqut, oniks va og‘ir oltin', tagline_en: 'Ruby, onyx and heavy gold' },
  { slug: 'royal-baroque', name: 'Royal Baroque', sort: 3, bg: '/assets/backgrounds/panoramas/royal-baroque-world.jpg',
    tagline_ru: 'Короны, филигрань, изумруды', tagline_uz: 'Tojlar, filigran, zumradlar', tagline_en: 'Crowns, filigree, emeralds' },
  { slug: 'midnight-glacier', name: 'Midnight Glacier', sort: 4, bg: '/assets/backgrounds/panoramas/midnight-glacier-world.jpg',
    tagline_ru: 'Платина и холодный свет', tagline_uz: 'Platina va sovuq nur', tagline_en: 'Platinum and cold light' },
  { slug: 'tropical', name: 'Tropical', sort: 5, bg: '/assets/backgrounds/scenes/scene-be-free.jpg',
    tagline_ru: 'Изумрудная листва и розовые сапфиры', tagline_uz: 'Zumrad barglar va pushti sapfirlar', tagline_en: 'Emerald leaves and pink sapphires' },
];

// id нужен для сохранения из админки, panorama: сменный фон интерактивной панорамы
COLLECTIONS.forEach((c) => {
  c.id = c.slug;
  c.panorama = c.slug === 'botanical' || c.slug === 'tropical' ? null : `/assets/backgrounds/panoramas/${c.slug}-panorama-hd.jpg`;
});

// [id, collection, line, file, type, ru, uz, en, alloy, weight_g, usd, old_usd, stones, carat, bestseller]
const ROWS = [
  ['bot-01','botanical','Be Free','01-toucan-brooch','brooch','Брошь Toucan','Toucan broshi','Toucan Brooch','w750',14,3680,4250,['diamond','onyx','sapphire'],2.1,true],
  ['bot-02','botanical','Be Free','02-flamingo-brooch','brooch','Брошь Flamingo','Flamingo broshi','Flamingo Brooch','r750',11,3290,3800,['diamond','sapphire'],1.8,true],
  ['bot-03','botanical','Be Free','03-hummingbird-brooch','brooch','Брошь Hummingbird','Kolibri broshi','Hummingbird Brooch','w750',12,3450,3990,['diamond','sapphire','emerald'],2.3,true],
  ['bot-04','botanical','Be True','04-sapphire-pear-earrings','earrings','Серьги Sapphire Pear','Sapphire Pear sirg‘asi','Sapphire Pear Earrings','pt950',9,4120,4750,['diamond','sapphire'],4.6,true],
  ['bot-05','botanical','Be True','05-diamond-leaf-stud-earrings','earrings','Серьги Diamond Leaf','Olmos barg sirg‘asi','Marquise Leaf Studs','w750',5,1950,2300,['diamond'],1.6,false],
  ['bot-06','botanical','Kohana','06-hydrangea-floral-pendant-necklace','necklace','Кулон Hydrangea Floral','Gortenziya kuloni','Hydrangea Cluster Pendant','y750',7,2890,3350,['diamond'],1.2,true],
  ['bot-07','botanical','Kohana','07-hydrangea-floral-stud-earrings','earrings','Серьги Hydrangea Studs','Gortenziya sirg‘asi','Floral Cluster Studs','y750',4,1780,2100,['diamond'],0.9,false],
  ['bot-08','botanical','Just Bee','08-honeycomb-pendant-necklace','necklace','Колье Honeycomb','Honeycomb marjoni','Honeycomb Necklace','y750',10,3180,3690,['diamond'],1.1,false],
  ['bot-09','botanical','Just Bee','09-honeycomb-triple-drop-earrings','earrings','Серьги Triple Hexagon','Uch katakli sirg‘a','Honeycomb Drop Earrings','y750',8,2640,3100,['diamond'],1.3,false],
  ['bot-10','botanical','Just Bee','10-honeycomb-floral-ring','ring','Кольцо Honeycomb Flower','Honeycomb gulli uzuk','Honeycomb Flower Ring','y750',5,2450,2890,['diamond'],0.8,false],
  ['bot-11','botanical','Kohana','extra:botanical-floral-pendant-hd','necklace','Кулон Hydrangea Grand','Gortenziya Grand kuloni','Hydrangea Grand Pendant','y750',11,4150,4700,['diamond'],2.0,false],
  ['bot-12','botanical','Kohana','orig:ring-kohana','ring','Кольцо Kohana Bloom','Kohana Bloom uzugi','Kohana Bloom Ring','y750',5,2450,2890,['diamond'],0.9,false],

  ['maf-01','mafia-noir','Mafia Noir','01-diamond-brass-knuckles','art','Кастет Diamond Knuckles','Olmosli kastet (art-obyekt)','Diamond Brass Knuckles','y750',60,14500,16800,['diamond'],7.5,true],
  ['maf-02','mafia-noir','Mafia Noir','02-cuban-link-diamond-chain','necklace','Цепь Cuban Link Pavé','Cuban Link olmosli zanjiri','Cuban Link Diamond Chain','y750',70,9800,11200,['diamond'],6.2,true],
  ['maf-03','mafia-noir','Mafia Noir','03-onyx-diamond-signet-ring-left','ring','Перстень Onyx Signet I','Oniks muhr uzuk I','Onyx Signet Ring I','y750',13,3400,3900,['diamond','onyx'],1.1,false],
  ['maf-04','mafia-noir','Mafia Noir','04-onyx-diamond-signet-ring-right','ring','Перстень Onyx Signet II','Oniks muhr uzuk II','Onyx Signet Ring II','y750',13,3400,3900,['diamond','onyx'],1.1,false],
  ['maf-05','mafia-noir','Mafia Noir','05-dagger-diamond-pendant','necklace','Кулон Diamond Dagger','Xanjar kuloni','Diamond Dagger Pendant','y750',18,4250,4950,['diamond','onyx'],1.7,false],
  ['maf-06','mafia-noir','Mafia Noir','06-square-diamond-cufflinks','cufflinks','Запонки Noir Square','Noir Square zaponkalari','Square Diamond Cufflinks','y750',12,2950,3400,['diamond'],1.4,false],
  ['maf-07','mafia-noir','Mafia Noir','extra:mafia-ruby-black-diamond-earrings','earrings','Серьги Noir Ruby Drops','Noir yoqut sirg‘alari','Ruby & Black Diamond Drops','y585',12,5200,5900,['ruby','diamond'],5.4,true],
  ['maf-08','mafia-noir','Mafia Noir','extra:mafia-panther-brooch','brooch','Брошь Noir Panther','Noir qoplon broshi','Noir Panther Brooch','w750',16,6400,7300,['diamond','onyx'],3.2,true],
  ['maf-09','mafia-noir','Mafia Noir','extra:mafia-halo-solitaire-ring','ring','Кольцо Noir Halo Solitaire','Noir Halo solitaire uzugi','Halo Solitaire Ring','y750',5,5900,6700,['diamond'],2.4,false],

  ['bar-01','royal-baroque','Royal Baroque','01-royal-ruby-diamond-crown','art','Корона Ruby Imperial','Yoqutli imperator toji','Imperial Ruby Crown','w750',45,11800,13500,['ruby','diamond'],9.0,true],
  ['bar-02','royal-baroque','Royal Baroque','02-baroque-crest-pendant','necklace','Подвеска Royal Crest','Royal Crest kuloni','Baroque Crest Pendant','y750',16,4600,5200,['diamond'],1.9,false],
  ['bar-03','royal-baroque','Royal Baroque','03-gold-lion-head-ring','ring','Перстень Lion Sovereign','Sher boshli uzuk','Gold Lion-Head Ring','y750',18,4100,4700,['diamond'],0.3,false],
  ['bar-04','royal-baroque','Royal Baroque','04-emerald-chandelier-necklace','necklace','Колье Emerald Chandelier','Zumradli marjon','Emerald Chandelier Necklace','y750',48,16400,18900,['emerald','diamond'],22.0,true],
  ['bar-05','royal-baroque','Royal Baroque','05-ruby-chandelier-earrings','earrings','Серьги Ruby Chandelier','Yoqutli osma sirg‘alar','Ruby Chandelier Earrings','w750',14,5800,6600,['ruby','diamond'],6.1,true],
  ['bar-06','royal-baroque','Royal Baroque','06-gilded-filigree-diamond-cuff','bracelet','Браслет Gilded Filigree','Filigran bilaguzuk','Filigree Diamond Cuff','y750',38,6900,7800,['diamond'],3.0,false],
  ['bar-07','royal-baroque','Royal Baroque','07-baroque-diamond-cross-pendant','necklace','Крест Baroque Diamond','Barokko olmosli xoch','Baroque Diamond Cross','y585',12,3950,4550,['diamond'],2.2,false],
  ['bar-08','royal-baroque','Royal Baroque','08-ruby-cluster-stud-earrings','earrings','Серьги Ruby Cluster','Yoqut to‘plamli sirg‘a','Ruby Cluster Studs','y750',6,2850,3300,['ruby'],3.4,false],
  ['bar-09','royal-baroque','Royal Baroque','09-pear-cut-diamond-cocktail-ring','ring','Кольцо Pear Cocktail','Nok shaklli olmosli uzuk','Pear Diamond Cocktail Ring','y750',7,8400,9600,['diamond'],4.0,false],
  ['bar-10','royal-baroque','Royal Baroque','10-cushion-cut-diamond-solitaire-ring','ring','Кольцо Cushion Heirloom','Cushion Heirloom uzugi','Cushion Solitaire Ring','y750',7,7600,8800,['diamond'],3.6,false],

  ['glac-01','midnight-glacier','Midnight Glacier','01-ice-crystal-diamond-brooch','brooch','Брошь Ice Crystal','Muz kristali broshi','Ice Crystal Brooch','pt950',15,5100,5900,['diamond'],4.1,false],
  ['glac-02','midnight-glacier','Midnight Glacier','02-baguette-diamond-ear-cuff','earrings','Кафф Baguette Ice','Baguette Ice kaffi','Baguette Diamond Ear Cuff','w750',4,2150,2500,['diamond'],1.5,false],
  ['glac-03','midnight-glacier','Midnight Glacier','03-platinum-tennis-diamond-necklace','necklace','Колье Tennis Platinum','Platina tennis marjoni','Platinum Tennis Necklace','pt950',34,12900,14800,['diamond'],14.0,true],
  ['glac-04','midnight-glacier','Midnight Glacier','04-sapphire-pear-drop-earrings','earrings','Серьги Glacial Sapphire','Muzlik sapfir sirg‘asi','Sapphire Pear Drop Earrings','w750',10,4650,5300,['sapphire','diamond'],6.8,false],
  ['glac-05','midnight-glacier','Midnight Glacier','05-emerald-cut-diamond-ring','ring','Кольцо Emerald Cut','Emerald Cut uzugi','Emerald-Cut Solitaire Ring','pt950',6,6200,7100,['diamond'],3.0,true],
  ['glac-06','midnight-glacier','Midnight Glacier','06-starburst-diamond-pendant','necklace','Кулон Frozen Starburst','Muz yulduzi kuloni','Starburst Diamond Pendant','w750',8,3150,3650,['diamond'],1.4,false],
  ['glac-07','midnight-glacier','Midnight Glacier','07-white-gold-diamond-cufflinks','cufflinks','Запонки Glacier Octagon','Glacier Octagon zaponkalari','White Gold Cufflinks','w750',12,2790,3200,['diamond'],0.9,false],
  ['glac-08','midnight-glacier','Midnight Glacier','08-aquamarine-chandelier-earrings','earrings','Серьги Aquamarine Drops','Akvamarin sirg‘alari','Aquamarine Chandelier Earrings','w750',11,4380,5050,['aquamarine','diamond'],7.2,false],
  ['glac-09','midnight-glacier','Midnight Glacier','09-diamond-panther-link-bracelet','bracelet','Браслет Panther-Link','Panther-Link bilaguzugi','Diamond Panther-Link Bracelet','pt950',42,9200,10600,['diamond'],8.0,false],
  ['glac-10','midnight-glacier','Midnight Glacier','10-brilliant-halo-diamond-ring','ring','Кольцо Midnight Halo','Midnight Halo uzugi','Brilliant Halo Ring','pt950',6,5400,6200,['diamond'],2.2,false],

  ['trop-01','tropical','Tropical','01-emerald-diamond-leaf-necklace','necklace','Колье Emerald Leaf','Zumrad barg marjoni','Emerald Leaf Necklace','w750',40,7200,8400,['emerald','diamond'],16.0,true],
  ['trop-02','tropical','Tropical','02-pink-cockatoo-brooch','brooch','Брошь Pink Cockatoo','Pushti kakadu broshi','Pink Cockatoo Brooch','r750',13,3850,4400,['sapphire','emerald','diamond'],2.6,false],
  ['trop-03','tropical','Tropical','03-flamingo-tropical-brooch','brooch','Брошь Flamingo Tropica','Flamingo Tropica broshi','Flamingo Tropica Brooch','r750',14,3590,4100,['sapphire','onyx','diamond'],2.4,false],
  ['trop-04','tropical','Tropical','04-tropical-flower-brooch-small','brooch','Брошь Orchid Spark','Orchid Spark broshi','Orchid Spark Brooch','w750',8,2150,2500,['emerald','sapphire','diamond'],1.5,false],
  ['trop-05','tropical','Tropical','05-tropical-flower-cluster-brooch','brooch','Брошь Twin Orchids','Qo‘sh orxideya broshi','Twin Orchid Brooch','w750',15,3120,3650,['emerald','diamond'],2.8,false],
  ['trop-06','tropical','Tropical','06-emerald-diamond-leaf-bracelet','bracelet','Браслет Emerald Vine','Zumrad novda bilaguzugi','Emerald Leaf Bracelet','w750',26,5400,6200,['emerald','diamond'],9.4,false],
];

const DESC = {
  ru: (n, c) => `${n} из коллекции ${c}. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.`,
  uz: (n, c) => `${c} to‘plamidan ${n}. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.`,
  en: (n, c) => `${n} from the ${c} collection. Hand-set stones, lab-grown diamonds, gift box included.`,
};

export const PRODUCTS = ROWS.map(([id, collection, line, file, type, name_ru, name_uz, name_en, alloy, weight_g, base_price_usd, old_price_usd, stones, carat, is_bestseller], i) => {
  const extra = file.startsWith('extra:') ? file.slice(6) : null;
  const orig = file.startsWith('orig:') ? file.slice(5) : null;
  const col = COLLECTIONS.find((c) => c.slug === collection).name;
  return {
    id,
    slug: extra || orig || file.replace(/^\d+-/, '') + (collection === 'midnight-glacier' ? '-glacier' : ''),
    collection, line, type, name_ru, name_uz, name_en,
    desc_ru: DESC.ru(name_ru, col), desc_uz: DESC.uz(name_uz, col), desc_en: DESC.en(name_en, col),
    image: extra ? `/assets/collections/extra/${extra}.png` : orig ? `/assets/products-original/${orig}.png` : `/assets/collections/${collection}/${file}.png`,
    alloy, weight_g, base_price_usd, old_price_usd, stones, carat,
    clarity: 'VS1', color: 'F', cut: 'Excellent', cert_no: null,
    is_bestseller, in_stock: true, related_ids: [], sort: i + 1,
  };
});

const BG = '/assets/backgrounds';
// Кадры каталога. Ботанический мир состоит из четырёх сцен, остальные из одной высокой картины:
// на широком экране её половины (split) стоят рядом, на телефоне друг под другом.
// Координаты точек всегда считаются от всей картины.
export const PANORAMAS = [
  ...['be-free', 'be-true', 'kohana', 'just-bee'].map((n) => ({
    id: `botanical-${n}`, collection: 'botanical', label: n.replace('-', ' '), image: `${BG}/scenes/scene-${n}.jpg`, width: 1376, height: 768,
  })),
  { id: 'mafia-noir', collection: 'mafia-noir', image: `${BG}/panoramas/mafia-noir-panorama-hd.jpg`, width: 1536, height: 6144, split: true },
  { id: 'royal-baroque', collection: 'royal-baroque', image: `${BG}/panoramas/royal-baroque-panorama-hd.jpg`, width: 1536, height: 6144, split: true },
  { id: 'midnight-glacier', collection: 'midnight-glacier', image: `${BG}/panoramas/midnight-glacier-panorama-hd.jpg`, width: 1536, height: 6144, split: true },
];

const SPOTS = {
  'botanical-be-free': [['bot-01',29,49.4,23.6],['bot-02',56.3,45.8,22.8],['bot-03',80.1,55.1,21.4]],
  'botanical-be-true': [['bot-04',25.4,48.9,23.1],['bot-05',50.7,48.1,16]],
  'botanical-kohana': [['bot-12',24.4,50.1,10],['bot-06',52.6,50,21],['bot-07',77.4,54.7,10]],
  'botanical-just-bee': [['bot-08',31.4,50.6,29.2],['bot-09',62.8,39.1,16.2],['bot-10',77,63.5,12.2]],
  'mafia-noir': [['maf-01',52.0,13.4,67.3],['maf-02',57.0,35.0,85.9],['maf-03',50.5,34.9,20.3],['maf-04',69.4,37.9,22.6],['maf-06',29.5,58.0,33.9],['maf-05',34.4,68.4,31.9],['maf-08',68.5,83.6,46.9],['maf-07',31.4,87.2,39.3],['maf-09',72.7,92.4,25.0]],
  'royal-baroque': [['bar-01',31.8,15.8,34.4],['bar-02',68.4,15.7,24.3],['bar-03',26.6,36.9,22.6],['bar-04',70.1,41.0,55.7],['bar-06',70.4,58.9,43.2],['bar-05',34.2,64.2,37.8],['bar-09',72.4,68.0,26.6],['bar-07',34.7,89.3,39.8],['bar-08',65.2,84.7,26.6],['bar-10',72.7,92.5,25.0]],
  'midnight-glacier': [['glac-01',36.1,13.3,37.8],['glac-02',71.0,8.9,21.6],['glac-03',30.2,33.1,60.4],['glac-04',69.6,40.6,29.7],['glac-05',27.1,58.5,23.4],['glac-06',49.9,64.8,19.1],['glac-07',78.3,68.8,30.9],['glac-08',32.6,86.8,38.0],['glac-09',51.0,90.2,59.7],['glac-10',76.4,93.2,19.4]],
};
export const HOTSPOTS = Object.entries(SPOTS).flatMap(([panorama, list]) =>
  list.map(([product_id, x, y, size]) => ({ id: `${panorama}:${product_id}`, panorama, product_id, x, y, size }))
);

export const HERO_VIDEOS = [
  { id: 'v1', sort: 1, active: true, src: '/assets/videos/hero-01-mafia-noir.mp4', poster: `${BG}/panoramas/mafia-noir-world.jpg`, world: 'mafia-noir', link: '/catalog/mafia-noir',
    title_ru: 'Ночь принадлежит смелым', title_uz: 'Tun jasurlarniki', title_en: 'The night belongs to the bold',
    subtitle_ru: 'Красное платье, чёрные бриллианты и рубины', subtitle_uz: 'Qizil libos, qora olmos va yoqut', subtitle_en: 'A red dress, black diamonds and rubies' },
  { id: 'v2', sort: 2, active: true, src: '/assets/videos/hero-02-royal-baroque.mp4', poster: `${BG}/panoramas/royal-baroque-world.jpg`, world: 'royal-baroque', link: '/catalog/royal-baroque',
    title_ru: 'Наследие императриц', title_uz: 'Malikalar merosi', title_en: 'The heritage of empresses',
    subtitle_ru: 'Корона, изумрудное колье и золотой свет', subtitle_uz: 'Toj, zumrad marjon va oltin nur', subtitle_en: 'A crown, an emerald necklace and golden light' },
  { id: 'v3', sort: 3, active: true, src: '/assets/videos/hero-03-midnight-glacier.mp4', poster: `${BG}/panoramas/midnight-glacier-world.jpg`, world: 'midnight-glacier', link: '/catalog/midnight-glacier',
    title_ru: 'Платина и холодный свет', title_uz: 'Platina va sovuq nur', title_en: 'Platinum and cold light',
    subtitle_ru: 'Ледяной дворец, сапфиры и чистейшие бриллианты', subtitle_uz: 'Muz saroyi, sapfir va sof olmoslar', subtitle_en: 'An ice palace, sapphires and pure diamonds' },
];

export const PROMOS = [{ id: 'MEDLAY10', code: 'MEDLAY10', percent: 10, active: true }];

export const LOOKS = [
  { id: 'mafia-evening', collection: 'mafia-noir', name: 'Mafia Evening Set', items: ['maf-07', 'maf-01', 'maf-08'] },
  { id: 'garden', collection: 'botanical', name: 'Kohana Garden Set', items: ['bot-06', 'bot-07', 'bot-10'] },
  { id: 'empress', collection: 'royal-baroque', name: 'Empress Set', items: ['bar-04', 'bar-05', 'bar-06'] },
];

export const SCENES = [
  { line: 'Be Free', image: `${BG}/scenes/scene-be-free.jpg`, collection: 'botanical' },
  { line: 'Be True', image: `${BG}/scenes/scene-be-true.jpg`, collection: 'botanical' },
  { line: 'Kohana', image: `${BG}/scenes/scene-kohana.jpg`, collection: 'botanical' },
  { line: 'Just Bee', image: `${BG}/scenes/scene-just-bee.jpg`, collection: 'botanical' },
];

// Все фоны для галереи (новые HD-фоны сверху)
export const GALLERY = [
  ['panoramas/botanical-world.jpg', 'botanical'], ['panoramas/mafia-noir-world.jpg', 'mafia-noir'], ['panoramas/royal-baroque-world.jpg', 'royal-baroque'], ['panoramas/midnight-glacier-world.jpg', 'midnight-glacier'],
  ['hero/hero-hydrangea.jpg', 'botanical'], ['hero/hero-hummingbird.jpg', 'botanical'], ['hero/hero-canopy.jpg', 'botanical'], ['hero/forest-moss-finale.jpg', 'tropical'],
  ['panoramas/botanical-panorama-tall-v2.jpg', 'botanical'], ['panoramas/botanical-panorama-vertical.jpg', 'botanical'], ['panoramas/botanical-panorama-vertical-v1.jpg', 'botanical'],
  ['panoramas/botanical-panorama-horizontal.jpg', 'botanical'], ['panoramas/mafia-noir-panorama.jpg', 'mafia-noir'], ['panoramas/royal-baroque-panorama.jpg', 'royal-baroque'],
  ['panoramas/midnight-glacier-panorama.jpg', 'midnight-glacier'], ['scenes/scene-be-free.jpg', 'botanical'], ['scenes/scene-be-true.jpg', 'botanical'],
  ['scenes/scene-kohana.jpg', 'botanical'], ['scenes/scene-just-bee.jpg', 'botanical'],
].map(([file, collection]) => ({ image: `${BG}/${file}`, collection, title: file.split('/')[1].replace('.jpg', '') }));
