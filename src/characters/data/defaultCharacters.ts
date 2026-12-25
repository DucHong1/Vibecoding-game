import type { CharacterConfig } from '../types/CharacterConfig'

export const DEFAULT_CHARACTER_CONFIGS: readonly CharacterConfig[] = [
  {
    id: 'default_fighter_red',
    name: 'Rumble Red',
    description: 'A spirited training-ground brawler.',
    maxHealth: 100,
    walkSpeed: 260,
    jumpVelocity: 590,
    width: 38,
    height: 72,
    scale: 1,
    assetKey: 'default_fighter_red',
    placeholderColor: 0xff6b62,
    animations: {},
  },
  {
    id: 'default_fighter_blue',
    name: 'Bolt Blue',
    description: 'A quick-footed challenger in blue.',
    maxHealth: 100,
    walkSpeed: 260,
    jumpVelocity: 590,
    width: 38,
    height: 72,
    scale: 1,
    assetKey: 'default_fighter_blue',
    placeholderColor: 0x4e8cff,
    animations: {},
  },
]
