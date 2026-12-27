// =============================================================
// villagers.js: who lives in the village and what they say.
//
// This is pure data, so it's the easiest file to edit: add a new
// villager by copying one entry. Positions are in TILES (tx, ty),
// not pixels; the map is 80 x 60 tiles.
//
// We only generated one villager sprite (an old farmer), so each
// villager gets a different `tint` colour to tell them apart.
// =============================================================

export const VILLAGERS = [
  {
    id: 'elder',
    name: 'Elder Rahim',
    tx: 20, ty: 25,
    tint: null,
    lines: [
      'Assalamu alaikum, young traveller! Welcome to Shapla village.',
      'That blue cap and orange gamchha... you look just like the hero from my grandfather\'s stories.',
      'He told of a merchant\'s boat that sank in the Padma river. Its treasure chest washed up on the little island in the middle of the water.',
      'No boat can land there, the current is too strong. But he always said: "Where the river whispers over stones, a brave walker may cross."',
      'Grow stronger first. A guardian of the river watches over that chest. The frogs in the rice fields will make good practice.',
    ],
  },
  {
    id: 'healer',
    name: 'Amena khala',
    tx: 25, ty: 30,
    tint: 0xffc9a8,
    heals: true, // talking to her restores your health
    lines: [
      'Come, sit with me. Have some warm cha and a pitha.',
      'There, your wounds are healed. Come back whenever you are hurt.',
    ],
  },
  {
    id: 'farmer',
    name: 'Fatema',
    tx: 15, ty: 39,
    tint: 0xf7a8c8,
    lines: [
      'Those paddy frogs are eating our rice before the harvest!',
      'Hit them with your stick: press Space, or the Hit button on a phone.',
      'Every frog you chase away makes you a little stronger.',
    ],
  },
  {
    id: 'boatman',
    name: 'Karim the boatman',
    tx: 41, ty: 22,
    tint: 0xa8c8ff,
    lines: [
      'I used to row people across the Padma. Now we have this bamboo bridge.',
      'East of the river is the jungle. The toads there are tougher, so train in the rice fields first.',
      'Strange thing... once I saw a heron standing in the river just west of the island, as if on solid ground.',
    ],
  },
  {
    id: 'child',
    name: 'Little Mina',
    tx: 30, ty: 15,
    tint: 0xd8f0a0,
    lines: [
      'I climbed toward the misty hills and saw purple rock toads up there!',
      'Mother says only heroes of level 4 or more should go up the mountain.',
      'If you go, bring me back a story!',
    ],
  },
];
