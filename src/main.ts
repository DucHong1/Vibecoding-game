import Phaser from 'phaser'
import { BattleScene } from './scenes/BattleScene'
import { BootScene } from './scenes/BootScene'
import { MenuScene } from './scenes/MenuScene'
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
  scene: [BootScene, MenuScene, BattleScene],
})
