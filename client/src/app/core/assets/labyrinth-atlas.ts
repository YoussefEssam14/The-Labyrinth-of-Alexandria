/**
 * Layout of public/assets/pharonic/labyrinth_atlas.png (generated from atlas.json).
 * One animation per row; frames run left to right; every frame is `tile` px square.
 * Sprites stand on y = anchor.y of the cell, centred on x = anchor.x.
 */
export const LABYRINTH_ATLAS = {
  "imageUrl": "/assets/pharonic/labyrinth_atlas.png",
  "tile": 128,
  "sheetWidth": 1024,
  "sheetHeight": 3456,
  "theme": "pharaonic",
  "smooth": true,
  "anchor": {
    "x": 0.5,
    "y": 0.9609375
  },
  "anims": {
    "hero_idle": {
      "row": 0,
      "frames": 8,
      "fps": 6,
      "loop": true
    },
    "hero_walk": {
      "row": 1,
      "frames": 8,
      "fps": 10,
      "loop": true
    },
    "hero_run": {
      "row": 2,
      "frames": 8,
      "fps": 14,
      "loop": true
    },
    "hero_jump": {
      "row": 3,
      "frames": 8,
      "fps": 10,
      "loop": false
    },
    "hero_attack_melee": {
      "row": 4,
      "frames": 8,
      "fps": 16,
      "loop": false
    },
    "hero_attack_range": {
      "row": 5,
      "frames": 8,
      "fps": 14,
      "loop": false
    },
    "hero_hurt": {
      "row": 6,
      "frames": 8,
      "fps": 10,
      "loop": false
    },
    "hero_die": {
      "row": 7,
      "frames": 8,
      "fps": 8,
      "loop": false
    },
    "mummy": {
      "row": 8,
      "frames": 4,
      "fps": 6,
      "loop": true
    },
    "skeleton": {
      "row": 9,
      "frames": 4,
      "fps": 7,
      "loop": true
    },
    "anubis_guard": {
      "row": 10,
      "frames": 3,
      "fps": 6,
      "loop": true
    },
    "scarab": {
      "row": 11,
      "frames": 4,
      "fps": 8,
      "loop": true
    },
    "sphinx": {
      "row": 12,
      "frames": 3,
      "fps": 5,
      "loop": true
    },
    "snake": {
      "row": 13,
      "frames": 4,
      "fps": 7,
      "loop": true
    },
    "scorpion": {
      "row": 14,
      "frames": 3,
      "fps": 7,
      "loop": true
    },
    "falcon": {
      "row": 15,
      "frames": 3,
      "fps": 8,
      "loop": true
    },
    "tomb_guard": {
      "row": 16,
      "frames": 3,
      "fps": 5,
      "loop": true
    },
    "priest": {
      "row": 17,
      "frames": 3,
      "fps": 5,
      "loop": true
    },
    "pharaoh_warrior": {
      "row": 18,
      "frames": 3,
      "fps": 6,
      "loop": true
    },
    "giant_spider_a": {
      "row": 19,
      "frames": 3,
      "fps": 8,
      "loop": true
    },
    "giant_spider_b": {
      "row": 20,
      "frames": 3,
      "fps": 8,
      "loop": true
    },
    "ghost_pharaoh": {
      "row": 21,
      "frames": 3,
      "fps": 5,
      "loop": true
    },
    "djinn": {
      "row": 22,
      "frames": 3,
      "fps": 6,
      "loop": true
    },
    "boss_anubis": {
      "row": 23,
      "frames": 2,
      "fps": 3,
      "loop": true
    },
    "gem": {
      "row": 24,
      "frames": 8,
      "fps": 10,
      "loop": true
    },
    "heart": {
      "row": 25,
      "frames": 2,
      "fps": 0,
      "loop": true
    },
    "loophole": {
      "row": 26,
      "frames": 8,
      "fps": 10,
      "loop": true
    }
  }
} as const;

/** Atlas row groups, handy for pickers and tests. */
export const SPRITE_GROUPS = {
  "hero": [
    "hero_idle",
    "hero_walk",
    "hero_run",
    "hero_jump",
    "hero_attack_melee",
    "hero_attack_range",
    "hero_hurt",
    "hero_die"
  ],
  "enemy": [
    "mummy",
    "skeleton",
    "anubis_guard",
    "scarab",
    "sphinx",
    "snake",
    "scorpion",
    "falcon",
    "tomb_guard",
    "priest",
    "pharaoh_warrior",
    "giant_spider_a",
    "giant_spider_b",
    "ghost_pharaoh",
    "djinn",
    "boss_anubis"
  ],
  "item": [
    "gem"
  ],
  "ui": [
    "heart"
  ],
  "tile": [
    "loophole"
  ]
} as const;

/**
 * Layout of public/assets/pharonic/sprite-sheet.png, generated from atlas.json.
 * Frames have different sizes; each entry is its pixel rectangle on the sheet.
 */
export const PHARAONIC_TILES = {
  imageUrl: '/assets/pharonic/sprite-sheet.png',
  sheetWidth: 1024,
  sheetHeight: 1507,
  frames: {
    brazier: { x: 774, y: 294, w: 99, h: 186 },
    chest_scarab: { x: 313, y: 865, w: 179, h: 157 },
    columns_pair: { x: 504, y: 683, w: 127, h: 180 },
    doorway_scarab_a: { x: 798, y: 2, w: 199, h: 201 },
    doorway_scarab_b: { x: 580, y: 2, w: 216, h: 202 },
    floor_ankh: { x: 2, y: 1180, w: 140, h: 144 },
    floor_ankh_small: { x: 738, y: 1031, w: 145, h: 144 },
    floor_cat: { x: 144, y: 1180, w: 136, h: 144 },
    floor_cracked: { x: 282, y: 1180, w: 144, h: 143 },
    floor_eye: { x: 428, y: 1180, w: 138, h: 143 },
    floor_eye_small: { x: 2, y: 1326, w: 138, h: 142 },
    floor_mosaic: { x: 594, y: 1031, w: 142, h: 145 },
    floor_sand: { x: 457, y: 1031, w: 135, h: 146 },
    obelisk: { x: 126, y: 2, w: 90, h: 266 },
    palms: { x: 218, y: 2, w: 129, h: 205 },
    pillar_ankh: { x: 387, y: 683, w: 115, h: 180 },
    pit_a: { x: 633, y: 683, w: 157, h: 165 },
    pit_b: { x: 2, y: 865, w: 151, h: 164 },
    pit_c: { x: 792, y: 683, w: 152, h: 165 },
    pit_d: { x: 155, y: 865, w: 156, h: 164 },
    pit_small_a: { x: 652, y: 1326, w: 126, h: 118 },
    pit_small_b: { x: 493, y: 1326, w: 157, h: 120 },
    pit_small_c: { x: 142, y: 1326, w: 139, h: 123 },
    pit_wide: { x: 283, y: 1326, w: 208, h: 121 },
    rocks_a: { x: 896, y: 1326, w: 106, h: 64 },
    rocks_b: { x: 2, y: 1470, w: 61, h: 35 },
    rocks_c: { x: 780, y: 1326, w: 114, h: 72 },
    sarcophagus: { x: 2, y: 2, w: 122, h: 290 },
    wall_banded_long: { x: 568, y: 1180, w: 453, h: 143 },
    wall_corner_a: { x: 2, y: 683, w: 189, h: 180 },
    wall_corner_b: { x: 193, y: 683, w: 192, h: 180 },
    wall_corner_c: { x: 317, y: 496, w: 200, h: 182 },
    wall_corner_d: { x: 188, y: 496, w: 127, h: 183 },
    wall_corner_e: { x: 519, y: 496, w: 268, h: 182 },
    wall_cross: { x: 349, y: 2, w: 229, h: 203 },
    wall_end_slot: { x: 624, y: 865, w: 129, h: 148 },
    wall_frieze_anubis: { x: 2, y: 1031, w: 453, h: 147 },
    wall_niche_ankh: { x: 789, y: 496, w: 109, h: 182 },
    wall_t_junction: { x: 175, y: 294, w: 279, h: 199 },
    wall_t_side: { x: 2, y: 294, w: 171, h: 200 },
    wall_window: { x: 494, y: 865, w: 128, h: 148 },
    well_bucket: { x: 2, y: 496, w: 184, h: 185 },
    well_bucket_b: { x: 456, y: 294, w: 153, h: 193 },
    well_dry: { x: 611, y: 294, w: 161, h: 190 },
  },
} as const;

export type TileName = keyof typeof PHARAONIC_TILES.frames;

export type SpriteName = keyof typeof LABYRINTH_ATLAS.anims;