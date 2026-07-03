const path = require('path');
const fs = require('fs');

const VOICELINES_DIR = path.join(__dirname, 'voicelines');
const GREETING_VOICELINE = path.join(VOICELINES_DIR, 'flins_greeting.mp3');
const OPENING_VOICELINE = path.join(VOICELINES_DIR, 'flins_opening.mp3');

const DIALOGUE_LINES = {
  greeting: 'Greetings, I am Kyryll Chudomirovich Flins. \n( ◠‿◠ )',
  opening: 'Greetings. \n( ◠‿◠ )',
  patience: 'Let us have a modicum of patience for the richness and complexity of humanity. The wanton cruelty of the few is not worth our ire.',
  wild_hunt: 'He who wishes to peer into the Abyss needs simply to wander through Nod-Krai on a misty night. The march of the Wild Hunt will be sure to drag him into the darkness.',
  ghosts: 'People ought not be so frightened of ghosts. They are merely talking shadows, chattering away endlessly about their past affairs.',
  good_morning: ' Ah, good morning. The sun illuminates the land as another day dawns in Nod-Krai... Many centuries have gone by, yet each day begins just like the last. \n( ◠‿◠ )',
  good_morning_teapot: 'Good morning to you too. I wish you a smooth journey ahead, and the fulfillment of all that you may desire \n( ◠‿◠ )',
  good_afternoon: 'Afternoon. I\'m not personally in the habit of taking an afternoon nap, but don\'t let that stop you, should you feel so inclined. \n( ◠‿◠ )',
  good_evening: 'I prefer to be active during the night. The purpose of a lamp is to shine light into the darkness, is it not? \n( ◠‿◠ )',
  good_night: 'Midnight is when I come into my own. Since you aren\'t ready to retire, and the moon has not yet assumed its position in the sky, perhaps I could tell you some ancient stories to pass the time? ( ◠‿◠ )',
  good_night_teapot: 'Good night. Do enjoy a restful night of sweet dreams. ( ◠‿◠ )',
  wind_blowing: '"The winds awaken, the leaves whirl round"...',
  favorite_food: 'Have you ever seen water boiling under an open flame? No? Ah, what a pity. There\'s a kind of liquor in Snezhnaya called Fire-Water, and when you light it, the flame burns on the surface of the liquid. Goes down quite smoothly, too. It\'ll warm you up from the very depths of your soul. Maybe I\'ll get to treat you to a Fire-Water one day.',
  hobbies: 'Do you have any interest in old coins or ancient gemstones? Not only are they valuable items, but the marks and scratches they accumulate over the years add a certain character which I find makes them all the more charming... Much like a well-aged wine.',
  troubles: 'A colleague of mine in Piramida City often writes to me, expressing his concern for my wellbeing. He\'s a kind old man, and I know he means well. But it\'s perfectly cozy where I live already. And I am in no need of home improvement suggestions, and I certainly don\'t need him to get me a cat or a dog.',
  receiving_gift: 'I\'ve never doubted your talent. ( ◠‿◠ )',
  joining_party: 'Shall I show you the way？ \n( ◠‿◠ )',
  virtues: 'Prudence, modesty, and loyalty. These are the three cardinal virtues of the Lightkeepers, and I highly approve.',
  illuga: 'Members of the Lightkeepers are under no obligation to stay — and many do, in fact, leave shortly after joining. Only the most determined persevere, and Illuga is one such example. It is common to admire those who display wit and cunning, but to me, determination is a far more valuable quality.',
  us_fae_and_humans: 'We seem to have covered quite some distance together... I am reminded of an age when both the fae and humans roamed free in Snezhnaya. Our races share many things in common, and I once presumed that we must share a similar ancestry. Now, I believe that what truly unites us is a common spirit — the spirit that gives rise to all things good and kind.',
};

const CHAT_TOPIC_BY_FRAGMENT = [
  ['about flins_virtues', 'virtues'],
  ['about illuga', 'illuga'],
  ['about us_fae and humans', 'us_fae_and_humans'],
  ['when the wind is blowing', 'wind_blowing'],
  ['favorite food', 'favorite_food'],
  ['good afternoon', 'good_afternoon'],
  ['good morning', 'good_morning'],
  ['good evening', 'good_evening'],
  ['good night', 'good_night'],
  ['receiving a gift', 'receiving_gift'],
  ['joining party', 'joining_party'],
  ['wild hunt', 'wild_hunt'],
  ['patience', 'patience'],
  ['ghosts', 'ghosts'],
  ['hobbies', 'hobbies'],
  ['troubles', 'troubles'],
];

const TIME_SLOT_TOPICS = {
  morning: ['good_morning', 'good_morning_teapot'],
  afternoon: ['good_afternoon'],
  night: ['good_evening', 'good_night', 'good_night_teapot'],
};

const ALL_TIME_TOPICS = new Set([
  ...TIME_SLOT_TOPICS.morning,
  ...TIME_SLOT_TOPICS.afternoon,
  ...TIME_SLOT_TOPICS.night,
]);

const IDLE_SPRITE = 'flins_idle.png';
const STICKER_FALLBACK_SPRITES = ['flins_bow.png', 'flins_night.png', 'flins_think.png'];

const SPRITE_BY_TOPIC = {
  greeting: 'flins_bow.png',
  opening: 'flins_bow.png',
  receiving_gift: 'flins_bow.png',
  patience: 'flins_think.png',
  wild_hunt: 'flins_night.png',
  ghosts: 'flins_angry.png',
  good_evening: 'flins_night.png',
  good_night: 'flins_night.png',
  good_night_teapot: 'flins_night.png',
};

const VOLUME_GAIN_BY_BASENAME = {
  'flins_teapot_good night': 1.85,
};

function getVolumeGainForFile(filePath) {
  const base = path.basename(filePath, '.mp3').toLowerCase();
  return VOLUME_GAIN_BY_BASENAME[base] ?? 1;
}

let lastChatVoicelinePath = null;
let lastOyaVoicelinePath = null;
let lastStickerFallbackSprite = null;

function getTimeSlot(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 3 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'night';
}

function getTopicForFile(filePath) {
  const base = path.basename(filePath, '.mp3').toLowerCase();
  if (base.startsWith('oya_')) return null;
  if (base === 'flins_greeting') return 'greeting';
  if (base === 'flins_opening') return 'opening';
  if (base.startsWith('flins_teapot_')) {
    const teapotPart = base.slice('flins_teapot_'.length);
    if (teapotPart === 'good morning') return 'good_morning_teapot';
    if (teapotPart === 'good night') return 'good_night_teapot';
    return null;
  }
  if (!base.startsWith('flins_chat_')) return null;

  const chatPart = base.slice('flins_chat_'.length);
  for (const [fragment, topic] of CHAT_TOPIC_BY_FRAGMENT) {
    if (chatPart === fragment) return topic;
  }
  return null;
}

function isTimeSpecificTopic(topic) {
  return ALL_TIME_TOPICS.has(topic);
}

function isChatFileAllowedForSlot(filePath, slot = getTimeSlot()) {
  const topic = getTopicForFile(filePath);
  if (!topic) return false;
  if (!isTimeSpecificTopic(topic)) return true;
  return TIME_SLOT_TOPICS[slot]?.includes(topic) ?? false;
}

function getDialogueForFile(filePath) {
  const base = path.basename(filePath, '.mp3').toLowerCase();
  if (base === 'oya_oya') return 'オヤ〜 オヤ〜';
  if (/^oya_\d+$/.test(base)) return 'オヤ';

  const topic = getTopicForFile(filePath);
  return topic ? DIALOGUE_LINES[topic] : '';
}

function pickStickerFallbackSprite() {
  if (STICKER_FALLBACK_SPRITES.length === 1) {
    return STICKER_FALLBACK_SPRITES[0];
  }
  let pick = STICKER_FALLBACK_SPRITES[Math.floor(Math.random() * STICKER_FALLBACK_SPRITES.length)];
  let guard = 0;
  while (pick === lastStickerFallbackSprite && guard < 8) {
    pick = STICKER_FALLBACK_SPRITES[Math.floor(Math.random() * STICKER_FALLBACK_SPRITES.length)];
    guard += 1;
  }
  lastStickerFallbackSprite = pick;
  return pick;
}

function getSpriteForFile(filePath, { petForm, forceSprite } = {}) {
  if (forceSprite) return forceSprite;

  const topic = getTopicForFile(filePath);
  if (!topic) {
    return petForm === 'sticker' ? pickStickerFallbackSprite() : IDLE_SPRITE;
  }
  if (SPRITE_BY_TOPIC[topic]) return SPRITE_BY_TOPIC[topic];
  if (petForm === 'sticker') return pickStickerFallbackSprite();
  return IDLE_SPRITE;
}

function listVoicelines(prefix) {
  if (!fs.existsSync(VOICELINES_DIR)) return [];
  return fs.readdirSync(VOICELINES_DIR)
    .filter((file) => file.startsWith(prefix) && file.toLowerCase().endsWith('.mp3'))
    .map((file) => path.join(VOICELINES_DIR, file))
    .sort();
}

function listChatVoicelines() {
  if (!fs.existsSync(VOICELINES_DIR)) return [];
  return fs.readdirSync(VOICELINES_DIR)
    .filter((file) => {
      const lower = file.toLowerCase();
      return lower.endsWith('.mp3')
        && (lower.startsWith('flins_chat_') || lower.startsWith('flins_teapot_'));
    })
    .map((file) => path.join(VOICELINES_DIR, file))
    .sort();
}

function getGreetingVoiceline() {
  return fs.existsSync(GREETING_VOICELINE) ? GREETING_VOICELINE : null;
}

function getOpeningVoiceline() {
  return fs.existsSync(OPENING_VOICELINE) ? OPENING_VOICELINE : null;
}

function getReceivingGiftVoiceline() {
  const files = listChatVoicelines().filter((filePath) => getTopicForFile(filePath) === 'receiving_gift');
  return files.length ? getVoicelinePayload(files[0]) : null;
}

function listOyaVoicelines() {
  return listVoicelines('oya_');
}

function pickRandomFile(files, lastPathRef) {
  if (!files.length) return null;
  if (files.length === 1) return files[0];
  let pick = files[Math.floor(Math.random() * files.length)];
  let guard = 0;
  while (pick === lastPathRef && guard < 16) {
    pick = files[Math.floor(Math.random() * files.length)];
    guard += 1;
  }
  return pick;
}

function getRandomOyaVoiceline(options = {}) {
  const filePath = pickRandomFile(listOyaVoicelines(), lastOyaVoicelinePath);
  if (!filePath) return null;
  lastOyaVoicelinePath = filePath;
  return getVoicelinePayload(filePath, { petForm: options.petForm });
}

function getRandomOyaTriple(options = {}) {
  const oyaFiles = listOyaVoicelines();
  if (!oyaFiles.length) return null;
  return Array.from({ length: 3 }, () => {
    const filePath = oyaFiles[Math.floor(Math.random() * oyaFiles.length)];
    return getVoicelinePayload(filePath, { petForm: options.petForm });
  });
}

function shouldPlayOyaTriple() {
  return Math.random() < 0.1;
}

function getRandomChatVoiceline(options = {}) {
  const slot = options.timeSlot || getTimeSlot();
  const petForm = options.petForm || null;
  const chats = listChatVoicelines().filter((filePath) => isChatFileAllowedForSlot(filePath, slot));
  const pool = [...chats, ...listOyaVoicelines()];

  const filePath = pickRandomFile(pool, lastChatVoicelinePath);
  if (!filePath) return null;
  lastChatVoicelinePath = filePath;
  return getVoicelinePayload(filePath, { petForm });
}

function getVoicelinePayload(filePath, options = {}) {
  return {
    filePath,
    text: getDialogueForFile(filePath),
    sprite: getSpriteForFile(filePath, options),
    volumeGain: getVolumeGainForFile(filePath),
  };
}

module.exports = {
  VOICELINES_DIR,
  GREETING_VOICELINE,
  OPENING_VOICELINE,
  IDLE_SPRITE,
  STICKER_FALLBACK_SPRITES,
  getTimeSlot,
  getGreetingVoiceline,
  getOpeningVoiceline,
  getReceivingGiftVoiceline,
  getRandomChatVoiceline,
  getRandomOyaVoiceline,
  getRandomOyaTriple,
  shouldPlayOyaTriple,
  getVoicelinePayload,
  getDialogueForFile,
  getSpriteForFile,
  getTopicForFile,
  getVolumeGainForFile,
};
