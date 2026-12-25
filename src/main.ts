import Phaser from 'phaser'
import { BattleScene } from './scenes/BattleScene'
import { AIDifficultySelectionScene } from './scenes/AIDifficultySelectionScene'
import { BootScene } from './scenes/BootScene'
import { CharacterSelectScene } from './scenes/CharacterSelectScene'
import { GameModeSelectionScene } from './scenes/GameModeSelectionScene'
import { MenuScene } from './scenes/MenuScene'
import { PauseScene } from './scenes/PauseScene'
import { SettingsScene } from './scenes/SettingsScene'
import './style.css'

const GAME_WIDTH = 960
const GAME_HEIGHT = 540
const gameRoot = document.getElementById('game-root')

if (!gameRoot) {
  throw new Error('Unable to start Cartoon Fighter: #game-root was not found.')
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: gameRoot,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#172653',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 1000 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    MenuScene,
    GameModeSelectionScene,
    AIDifficultySelectionScene,
    CharacterSelectScene,
    BattleScene,
    SettingsScene,
    PauseScene,
  ],
})
