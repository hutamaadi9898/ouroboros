export type Rarity = 'Starter' | 'Common' | 'Uncommon' | 'Rare' | 'Mythic';
export type BlindType = 'small' | 'big' | 'boss';

export interface LadderDef {
  id: string;
  name: string;
  rarity: Rarity;
  cost: number;
  min_span: number;
  max_span: number;
  base_rate: number;
  trigger: string;
  effect_type: string;
  params: Record<string, number | string | boolean>;
  stacking: string;
  effect: string;
  synergy: string[];
  edge_cases: string;
}

export interface SnakeDef {
  id: string;
  name: string;
  rarity: Rarity;
  cost: number;
  min_drop: number;
  max_drop: number;
  mult: number;
  mult_type: 'xMult' | 'Special';
  trigger: string;
  effect_type: string;
  params: Record<string, number | string | boolean>;
  stacking: string;
  effect: string;
  synergy: string[];
  edge_cases: string;
}

export interface DieDef {
  id: string;
  name: string;
  rarity: Rarity;
  cost: number;
  faces: Array<number | string>;
  trigger: string;
  effect_type: string;
  params: Record<string, number | string | boolean>;
  special: string;
  archetype: string;
}

export interface BossDef {
  id: string;
  name: string;
  tier: 'Standard' | 'Final Boss (Ante 8)';
  min_ante: number;
  max_ante: number;
  hook_phase: string;
  ward_blockable: boolean;
  conflict_ids: string[];
  params: Record<string, number | string | boolean | number[]>;
  rule: string;
  counterplay: string;
  visual_tell: string;
}

export interface TotemDef {
  id: string;
  name: string;
  rarity: Rarity;
  cost: number;
  slot: 'Board Totem';
  trigger: string;
  params: Record<string, number | string | boolean | number[]>;
  effect: string;
}

export interface GlyphDef {
  id: string;
  name: string;
  cost: number;
  trigger: string;
  params: Record<string, number | string | boolean>;
  effect: string;
}

export interface PlacedLadder {
  instanceId: string;
  defId: string;
  from: number;
  to: number;
  toAlt?: number;
  bonusFlatPts: number;
  bonusRate: number;
  frozenTurns: number;
  lockedTop: boolean;
  storedCharge: number;
}

export interface PlacedSnake {
  instanceId: string;
  defId: string;
  from: number;
  fromAlt?: number;
  to: number;
  bonusMult: number;
  frozenTurns: number;
  usedHeadA: boolean;
  usedHeadB: boolean;
}

export interface PlacedGlyph {
  tile: number;
  defId: string;
  pairedTile?: number;
  brakeActive?: boolean;
  triggersUsedThisRound: number;
}

export interface BigNum {
  mantissa: number;
  exponent: number;
}

export interface RunState {
  schemaVersion: 1;
  seed: string;
  rngCounters: Record<'dice' | 'shop' | 'boss' | 'events', number>;
  boardId: string;
  gridSize: 8 | 10;
  goalTile: number;
  coilRank: number;
  ante: number;
  blindType: BlindType;
  gold: number;
  rollsLeft: number;
  maxRolls: number;
  nudgesLeft: number;
  maxNudges: number;
  tile: number;
  roundTotal: BigNum;
  quota: BigNum;
  ladders: PlacedLadder[];
  snakes: PlacedSnake[];
  diceBag: Array<{ instanceId: string; defId: string; faces: Array<number | string> }>;
  activeDieIndex: number;
  totems: string[];
  glyphs: PlacedGlyph[];
  activeBossIds: string[];
  defeatedBossIds: string[];
  shopSpentLastVisit: number;
  lastRollEffectiveValue: number;
}

export type ResolutionEvent =
  | { type: 'DIE_ROLLED'; dieId: string; rawValue: number | string; candidateValues?: Array<number | string> }
  | { type: 'NUDGE_PROMPT'; rawValue: number; nudgesAvailable: number; freeNudge: boolean }
  | { type: 'TOKEN_STEP'; from: number; to: number; walkPtsAdded: number; glyphId?: string }
  | { type: 'MAGNET_PULL'; from: number; to: number; linkInstanceId: string }
  | { type: 'SPLIT_CHOICE_REQUIRED'; ladderInstanceId: string; options: [number, number] }
  | { type: 'PHASED_SKIP_PROMPT'; tile: number; linkInstanceId: string }
  | { type: 'LADDER_CLIMB'; instanceId: string; from: number; to: number; ptsAdded: number; chainIndex: number; chargesLeft: number }
  | { type: 'SNAKE_SLIDE'; instanceId: string; from: number; to: number; multApplied: number; chainIndex: number; chargesLeft: number; shattered?: boolean }
  | { type: 'OVERDRIVE_TRIGGERED'; chainCount: number; multApplied: number }
  | { type: 'ROLL_BANKED'; rollPts: number; rollMult: number; rollScore: BigNum; newRoundTotal: BigNum }
  | { type: 'BOSS_POST_ROLL'; bossId: string; summary: string }
  | { type: 'ROUND_ENDED'; cleared: boolean; totalScore: BigNum; quota: BigNum; goldEarned: number; overkillGold: number };
