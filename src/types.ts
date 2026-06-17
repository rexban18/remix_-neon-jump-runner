/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GameState = 'START' | 'PLAYING' | 'GAMEOVER' | 'PAUSED' | 'CASHOUT_SCREEN';

export interface Block {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  isPerfect: boolean;
  blockIndex: number; // to identify heights and gradients
  blockType: 'log_cabin' | 'hex_cabin';
  theme?: {
    primary: string;
    secondary: string;
    door: string;
    curtain: string;
  };
}

export interface SlicedPiece {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  color: string;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  life: number;
  maxLife: number;
  type?: 'ember' | 'dust' | 'puff';
}

export interface GameStats {
  score: number;
  highScore: number;
  height: number;
  blocksStacked: number;
  perfectCount: number;
  combo: number;
  maxCombo: number;
  balance: number;
  currentBet: number;
  multiplier: number;
}
