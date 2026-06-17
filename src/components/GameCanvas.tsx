/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameState, Block, SlicedPiece, Particle } from '../types';
import { sound } from '../utils/audio';
import { Volume2, VolumeX, Pause, Info, Award, CircleHelp, Coins, Plus, Minus, RotateCcw, AlertTriangle, MoreVertical, X, Shield, User, Mail } from 'lucide-react';

const DESIGN_WIDTH = 450;
const DESIGN_HEIGHT = 800;
const BLOCK_HEIGHT = 110; // Detailed cartoon house cabins
const BLOCK_WIDTH = 200;
const PENDULUM_LENGTH = 160;

type GameThemeId = 'sunny' | 'moonlight' | 'sunset' | 'cyber';

interface GameThemeConfig {
  id: GameThemeId;
  name: string;
  emoji: string;
  description: string;
  skyColors: [string, string, string];
  mountainsBack: string;
  mountainsFront: string;
  balloonColor: string;
  balloonTextColor: string;
  balloonLabel: string;
  balloonIsDrone?: boolean;
  cabinWoodTheme: { primary: string; secondary: string; door: string; curtain: string }[];
  accentColor: string;
  themeBg: string;
  buttonPrimaryGrad: string;
  hudClass: string;
}

const GAME_THEMES: GameThemeConfig[] = [
  {
    id: 'sunny',
    name: 'Day Mode',
    emoji: '☀️',
    description: 'Beautiful crisp sky, green valleys & cozy wood cabins',
    skyColors: ['#0284c7', '#38bdf8', '#bae6fd'],
    mountainsBack: '#0284c7',
    mountainsFront: '#0369a1',
    balloonColor: '#10b981',
    balloonTextColor: '#065f46',
    balloonLabel: 'Betify',
    cabinWoodTheme: [
      { primary: '#e28743', secondary: '#21130d', door: '#3399ff', curtain: '#a855f7' },
      { primary: '#d97706', secondary: '#1e1b4b', door: '#0ea5e9', curtain: '#ec4899' },
      { primary: '#ca8a04', secondary: '#311042', door: '#10b981', curtain: '#ef4444' },
      { primary: '#f97316', secondary: '#0f172a', door: '#facc15', curtain: '#3b82f6' },
    ],
    accentColor: 'text-amber-400',
    themeBg: 'bg-slate-900/70 border-slate-800/80',
    buttonPrimaryGrad: 'from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950',
    hudClass: 'border-slate-800/80 text-white',
  },
];

// High-fidelity cyclic pastel color palette for local typescript definitions
const HOUSE_THEMES = [
  { primary: '#e28743', secondary: '#21130d', door: '#3399ff', curtain: '#a855f7' },
  { primary: '#d97706', secondary: '#1e1b4b', door: '#0ea5e9', curtain: '#ec4899' },
  { primary: '#ca8a04', secondary: '#311042', door: '#10b981', curtain: '#ef4444' },
  { primary: '#f97316', secondary: '#0f172a', door: '#facc15', curtain: '#3b82f6' },
  { primary: '#5b6a7d', secondary: '#131924', door: '#fbbf24', curtain: '#f43f5e' },
  { primary: '#475569', secondary: '#0f172a', door: '#10b981', curtain: '#8b5cf6' },
  { primary: '#64748b', secondary: '#1e1b4b', door: '#38bdf8', curtain: '#ec4899' },
  { primary: '#334155', secondary: '#030712', door: '#facc15', curtain: '#10b981' },
  { primary: '#b45309', secondary: '#21130d', door: '#f97316', curtain: '#a855f7' },
  { primary: '#ea580c', secondary: '#311042', door: '#e11d48', curtain: '#eab308' },
  { primary: '#c2410c', secondary: '#030712', door: '#10b981', curtain: '#ffffff' },
  { primary: '#1e1b4b', secondary: '#03001a', door: '#f43f5e', curtain: '#22c55e' },
  { primary: '#0f172a', secondary: '#020617', door: '#06b6d4', curtain: '#d946ef' },
  { primary: '#111827', secondary: '#030712', door: '#10b981', curtain: '#fbbf24' },
  { primary: '#311042', secondary: '#05020c', door: '#a855f7', curtain: '#38bdf8' },
];

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Core Game State
  const [gameState, setGameState] = useState<GameState>('START');
  const [balance, setBalance] = useState<number>(1000);
  const [currentBet, setCurrentBet] = useState<number>(50);
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [highScore, setHighScore] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuteState());
  const [showHowTo, setShowHowTo] = useState<boolean>(false);
  const [cashoutWin, setCashoutWin] = useState<number>(0);
  const [activeThemeId, setActiveThemeId] = useState<GameThemeId>('sunny');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [roundId, setRoundId] = useState<string>('');
  const [transientCashout, setTransientCashout] = useState<{ multiplier: number; win: number } | null>(null);
  const [transientLoss, setTransientLoss] = useState<{ multiplier: number; lost: number } | null>(null);
  const [showSettingsMenu, setShowSettingsMenu] = useState<boolean>(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);
  const [winRate, setWinRate] = useState<number>(50);

  const generateNewRoundId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '#TS-';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Dynamic canvas sizing state
  const [canvasSize, setCanvasSize] = useState({ width: 450, height: 800 });

  // Physics & loop variables stored in refs to avoid React re-render lags
  const stateRef = useRef<{
    gameState: GameState;
    blocks: Block[];
    slicedPieces: SlicedPiece[];
    particles: Particle[];
    balance: number;
    currentBet: number;
    multiplier: number;
    highScore: number;
    activeThemeId: GameThemeId;
    winRate: number;

    // Crane/Pendulum swing details
    craneX: number;
    swingAngle: number;
    swingSpeed: number;
    swingDir: number;
    craneSpeed: number;

    // Current target/falling block details
    activeBlock: {
      x: number;
      y: number;
      width: number;
      height: number;
      color: string;
      vx: number;
      vy: number;
      isFalling: boolean;
      blockType: 'log_cabin' | 'hex_cabin';
      theme: typeof HOUSE_THEMES[0];
      isSlipping?: boolean;
      rotation?: number;
    } | null;

    // Rendering offsets (Smooth camera)
    cameraY: number;
    targetCameraY: number;
    screenShake: number;

    // Hot Air Green Balloon state
    balloonX: number;
    balloonY: number;
    balloonSpeed: number;

    // Float alerts (e.g. "+0.50x Multiplier", "+Perfect!", "+15 FUN")
    floatTexts: { id: string; x: number; y: number; text: string; color: string; life: number; type?: 'text' | 'multiplier' }[];
    multiplierShockwaves: { id: string; radius: number; maxRadius: number; speed: number; opacity: number; color: string }[];

    // Internal loop tickers
    tick: number;
    perfectMultiplierBounce: number; // For scaling multiplier display
    multiplierShowTimer: number; // Timer for multiplier fade in/out animation
  }>({
    gameState: 'START',
    blocks: [],
    slicedPieces: [],
    particles: [],
    multiplierShockwaves: [],
    balance: 1000,
    currentBet: 50,
    multiplier: 1.0,
    highScore: 0,
    activeThemeId: 'sunny',
    winRate: 50,
    craneX: DESIGN_WIDTH / 2,
    swingAngle: 0,
    swingSpeed: 0.045,
    swingDir: 1,
    craneSpeed: 0.02,
    activeBlock: null,
    cameraY: 0,
    targetCameraY: 0,
    screenShake: 0,
    balloonX: 80,
    balloonY: 220,
    balloonSpeed: 0.5,
    floatTexts: [],
    tick: 0,
    perfectMultiplierBounce: 1.0,
    multiplierShowTimer: 0,
  });

  // Keep Syncing State to Refs
  useEffect(() => {
    stateRef.current.gameState = gameState;
  }, [gameState]);

  useEffect(() => {
    stateRef.current.balance = balance;
  }, [balance]);

  useEffect(() => {
    stateRef.current.currentBet = currentBet;
  }, [currentBet]);

  useEffect(() => {
    stateRef.current.activeThemeId = activeThemeId;
  }, [activeThemeId]);

  useEffect(() => {
    stateRef.current.winRate = winRate;
  }, [winRate]);

  useEffect(() => {
    try {
      const savedScore = localStorage.getItem('tower_stack_hs');
      if (savedScore) {
        const hs = parseInt(savedScore, 10);
        setHighScore(hs);
        stateRef.current.highScore = hs;
      }
      const savedBal = localStorage.getItem('tower_stack_balance');
      if (savedBal) {
        const bal = parseInt(savedBal, 10);
        setBalance(bal);
        stateRef.current.balance = bal;
      }
      const savedTheme = localStorage.getItem('tower_stack_theme');
      if (savedTheme && ['sunny', 'moonlight', 'sunset', 'cyber'].includes(savedTheme)) {
        setActiveThemeId(savedTheme as GameThemeId);
        stateRef.current.activeThemeId = savedTheme as GameThemeId;
      }
      const savedWinRate = localStorage.getItem('tower_stack_winrate');
      if (savedWinRate) {
        const wr = parseInt(savedWinRate, 10);
        setWinRate(wr);
        stateRef.current.winRate = wr;
      } else {
        setWinRate(50);
        stateRef.current.winRate = 50;
      }
      setRoundId(generateNewRoundId());
    } catch {}
  }, []);

  // Set up ResizeObserver to scale container dynamically
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({
          width: rect.width || 450,
          height: rect.height || 800,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const observer = new ResizeObserver(() => {
      handleResize();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, []);

  // Update mute setting changes
  const handleMuteToggle = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
    sound.playClick();
  };

  // Keyboard Desktop Control Hook (Space, Enter, ArrowDown)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const currentST = stateRef.current.gameState;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') {
        e.preventDefault();
        if (currentST === 'PLAYING') {
          triggerDrop();
        } else if (currentST === 'START' || currentST === 'GAMEOVER' || currentST === 'CASHOUT_SCREEN') {
          startGame();
        }
      } else if (e.code === 'KeyP') {
        togglePause();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Triggered when clicking to pause
  const togglePause = () => {
    sound.playClick();
    if (gameState === 'PLAYING') {
      setGameState('PAUSED');
    } else if (gameState === 'PAUSED') {
      setGameState('PLAYING');
    }
  };

  // Start a fresh, clean betting round
  const startGame = () => {
    sound.playClick();
    setTransientCashout(null);
    setTransientLoss(null);
    if (balance < currentBet) {
      sound.playMiss();
      setToastMessage("Insufficient Balance! Tap 'Recharge Wallet' or lower your bet.");
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    // Spend chips from player's balance
    const nextBalance = balance - currentBet;
    setBalance(nextBalance);
    localStorage.setItem('tower_stack_balance', nextBalance.toString());

    // Generate new Round ID
    setRoundId(generateNewRoundId());

    // Reset loop variables
    setMultiplier(1.0);
    setCashoutWin(0);

    const ref = stateRef.current;
    ref.balance = nextBalance;
    ref.multiplier = 1.0;
    ref.cameraY = 0;
    ref.targetCameraY = 0;
    ref.screenShake = 0;
    ref.slicedPieces = [];
    ref.particles = [];
    ref.floatTexts = [{
      id: 'start-hint',
      x: DESIGN_WIDTH / 2,
      y: DESIGN_HEIGHT - 320,
      text: 'DROP AT THE CENTER PERFECTLY!',
      color: '#facc15',
      life: 140,
    }];

    const activeTheme = GAME_THEMES.find(t => t.id === ref.activeThemeId) || GAME_THEMES[0];
    const baseTheme = activeTheme.cabinWoodTheme[3] || activeTheme.cabinWoodTheme[0];

    // Base concrete support cabin stacked at bottom
    const baseBlock: Block = {
      id: 'base',
      x: (DESIGN_WIDTH - BLOCK_WIDTH) / 2,
      y: DESIGN_HEIGHT - 120, // baseline sits perfectly above bottom hazard container
      width: BLOCK_WIDTH,
      height: BLOCK_HEIGHT,
      color: baseTheme.primary,
      isPerfect: true,
      blockIndex: 0,
      blockType: 'hex_cabin',
      theme: baseTheme,
    };

    ref.blocks = [baseBlock];
    spawnNextBlock();
    setGameState('PLAYING');
  };

  // Create next cabin hanging from crane
  const spawnNextBlock = () => {
    const ref = stateRef.current;
    const topBlock = ref.blocks[ref.blocks.length - 1];

    // Pick dynamic randomized themes from our active theme
    const activeTheme = GAME_THEMES.find(t => t.id === ref.activeThemeId) || GAME_THEMES[0];
    const themeIdx = ref.blocks.length % activeTheme.cabinWoodTheme.length;
    const currentTheme = activeTheme.cabinWoodTheme[themeIdx];

    // Align sways with faster rates the higher the stack goes
    const speedMultiplier = 1 + Math.min(ref.blocks.length * 0.08, 1.25);
    ref.craneSpeed = 0.015 * speedMultiplier;
    ref.swingSpeed = 0.043 * speedMultiplier;

    ref.activeBlock = {
      x: ref.craneX,
      y: -50,
      width: topBlock.width, // takes width of the previous stacked chunk!
      height: BLOCK_HEIGHT,
      color: currentTheme.primary,
      vx: 0,
      vy: 0,
      isFalling: false,
      blockType: ref.blocks.length % 2 === 0 ? 'hex_cabin' : 'log_cabin',
      theme: currentTheme,
    };
  };

  // Launch drop of block
  const triggerDrop = () => {
    const ref = stateRef.current;
    if (ref.gameState !== 'PLAYING' || !ref.activeBlock || ref.activeBlock.isFalling) return;

    // Sound alert
    sound.playClick();

    // Release block with angular inertia momentum
    const angle = ref.swingAngle;
    ref.activeBlock.isFalling = true;
    ref.activeBlock.vx = Math.sin(angle) * (ref.swingSpeed * 105);
    ref.activeBlock.vy = 2.5; // starting vertical push
  };

  // Bank accumulated FUN earnings securely
  const triggerCashout = () => {
    const ref = stateRef.current;
    if (ref.gameState !== 'PLAYING') return;

    const winAmount = Math.round(ref.currentBet * ref.multiplier);
    const finalBalance = ref.balance + winAmount;

    setBalance(finalBalance);
    setCashoutWin(winAmount);
    localStorage.setItem('tower_stack_balance', finalBalance.toString());

    sound.playNewRecord();

    // High Score verification
    if (winAmount > highScore) {
      setHighScore(winAmount);
      localStorage.setItem('tower_stack_hs', winAmount.toString());
    }

    // Set beautifully styled transient auto-expiring notification!
    setTransientCashout({ multiplier: ref.multiplier, win: winAmount });
    setTimeout(() => {
      setTransientCashout(null);
    }, 3200);

    // Return game loop straight to START state so lobby controls are unlocked instantly
    ref.gameState = 'START';
    ref.activeBlock = null;
    setGameState('START');
  };

  // Collapse the building and record score loss
  const triggerCrash = () => {
    sound.playMiss();
    sound.playGameOver();
    const ref = stateRef.current;
    ref.screenShake = 18;

    // Explode current falling block into a gorgeous array of high-quality realistic particles
    if (ref.activeBlock) {
      const bx = ref.activeBlock.x + ref.activeBlock.width / 2;
      const by = ref.activeBlock.y + BLOCK_HEIGHT / 2;
      
      // 1. Spawning 15 heavy, expanding wood and mortar dust puffs
      for (let i = 0; i < 15; i++) {
        ref.particles.push({
          id: Math.random().toString(),
          x: bx + (Math.random() - 0.5) * ref.activeBlock.width,
          y: by + (Math.random() - 0.5) * BLOCK_HEIGHT,
          size: 14 + Math.random() * 18, // larger billowing puffs
          color: i % 2 === 0 ? 'rgba(217, 119, 6, 0.45)' : 'rgba(120, 113, 108, 0.35)', // sawdust yellow vs rock dust
          vx: (Math.random() - 0.5) * 7,
          vy: -3 - Math.random() * 4,
          opacity: 0.95,
          type: 'puff',
          life: 0,
          maxLife: 100,
        });
      }

      // 2. Spawning 20 sharp wooden splinters and flying tree logs chunks
      for (let i = 0; i < 20; i++) {
        ref.particles.push({
          id: Math.random().toString(),
          x: bx + (Math.random() - 0.5) * ref.activeBlock.width,
          y: by + (Math.random() - 0.5) * BLOCK_HEIGHT,
          size: 4 + Math.random() * 7, // length / thickness
          color: i % 3 === 0 ? '#b45309' : (i % 3 === 1 ? '#d97706' : '#78350f'), // cedar, pine and bark shades
          vx: (Math.random() - 0.5) * 14,
          vy: -5 - Math.random() * 8,
          opacity: 1,
          type: 'splinter',
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.35,
          life: 0,
          maxLife: 100,
        });
      }

      // 3. Spawning 15 high-friction glittering orange/gold fire sparks
      for (let i = 0; i < 15; i++) {
        ref.particles.push({
          id: Math.random().toString(),
          x: bx + (Math.random() - 0.5) * ref.activeBlock.width,
          y: by + (Math.random() - 0.5) * BLOCK_HEIGHT,
          size: 2.5 + Math.random() * 3,
          color: i % 2 === 0 ? '#fbbf24' : '#ef4444',
          vx: (Math.random() - 0.5) * 10,
          vy: -6 - Math.random() * 5,
          opacity: 1,
          type: 'ember',
          life: 0,
          maxLife: 100,
        });
      }
    }

    // Crumble tower slowly
    ref.blocks.forEach((b, index) => {
      if (index === 0) return; // Keep base anchored
      setTimeout(() => {
        ref.slicedPieces.push({
          id: Math.random().toString(),
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          color: b.color,
          vx: (Math.random() - 0.5) * 10,
          vy: -4 - Math.random() * 6,
          rotation: 0,
          rotationSpeed: (Math.random() - 0.5) * 0.15,
          opacity: 1,
        });
      }, index * 100);
    });

    setGameState('GAMEOVER');
    setTransientLoss({ multiplier: ref.multiplier, lost: ref.currentBet });

    setTimeout(() => {
      setTransientLoss(null);
      if (stateRef.current.gameState === 'GAMEOVER') {
        stateRef.current.gameState = 'START';
        stateRef.current.activeBlock = null;
        setGameState('START');
      }
    }, 3200);
  };

  // Spawn sparkling magical particles around the giant multiplier sky coordinates (DESIGN_WIDTH / 2, 175)
  const spawnMultiplierSparkles = (isPerfect: boolean) => {
    const ref = stateRef.current;
    const count = isPerfect ? 20 : 10;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (isPerfect ? 3.5 : 2.0) + Math.random() * (isPerfect ? 6.5 : 4.0);
      ref.particles.push({
        id: Math.random().toString(),
        // Spawn around absolute sky center (DESIGN_WIDTH/2, 175)
        // Since particle drawing adds cameraY inside state, subtract it here
        x: DESIGN_WIDTH / 2 + (Math.random() - 0.5) * 60,
        y: 175 - ref.cameraY + (Math.random() - 0.5) * 30,
        size: (isPerfect ? 5.5 : 3.5) + Math.random() * (isPerfect ? 7.0 : 4.5),
        color: i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#fbbf24' : '#ffffff', // Radiant gold, amber, and crisp white
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (Math.random() * 1.8), // slight upward thermal float
        opacity: 1.0,
        life: 0,
        maxLife: isPerfect ? 75 : 45,
      });
    }
  };

  // Circular clouds puff outward on stacking
  const spawnDustPuffs = (cx: number, cy: number, color?: string) => {
    const ref = stateRef.current;
    
    // 1. Billowing wood pine sawdust and rock dust puffs shooting left/right (Dense atmospheric dust clouds)
    for (let i = 0; i < 12; i++) {
      const isLeft = i % 2 === 0;
      const spreadX = (Math.random() - 0.5) * 20;
      ref.particles.push({
        id: Math.random().toString(),
        x: cx + (isLeft ? -15 : 15) + spreadX,
        y: cy + (Math.random() - 0.5) * 6,
        size: 10 + Math.random() * 15,
        color: i % 3 === 0 ? 'rgba(235, 215, 195, 0.48)' : 'rgba(214, 211, 209, 0.4)', // Warm sawdust and stone particulate dust mix
        vx: (isLeft ? -1.8 : 1.8) * (1.2 + Math.random() * 2.8),
        vy: -0.2 - Math.random() * 1.5,
        opacity: 0.95,
        type: 'puff',
        life: 0,
        maxLife: 100,
      });
    }

    // 2. Flying tiny wooden splinters/shavings from the physical impact!
    for (let i = 0; i < 14; i++) {
      ref.particles.push({
        id: Math.random().toString(),
        x: cx + (Math.random() - 0.5) * 60,
        y: cy,
        size: 3 + Math.random() * 4,
        color: i % 3 === 0 ? '#d97706' : (i % 3 === 1 ? '#78350f' : '#b45309'), // Wood timber, pine, cedar brown shades
        vx: (Math.random() - 0.5) * 9,
        vy: -3 - Math.random() * 5,
        opacity: 1,
        type: 'splinter',
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 0.25,
        life: 0,
        maxLife: 100,
      });
    }

    // 3. Glowing neon spark friction embers matching the block's current color!
    const sparkColor = color || '#fbbf24';
    for (let i = 0; i < 10; i++) {
      ref.particles.push({
        id: Math.random().toString(),
        x: cx + (Math.random() - 0.5) * 45,
        y: cy + (Math.random() - 0.5) * 4,
        size: 1.8 + Math.random() * 2.5,
        color: i % 2 === 0 ? sparkColor : '#ffffff',
        vx: (Math.random() - 0.5) * 7.5,
        vy: -2.8 - Math.random() * 4,
        opacity: 1,
        type: 'ember',
        life: 0,
        maxLife: 100,
      });
    }

    // 4. Double ground impact shockwave ring particles shooting extremely fast horizontally
    for (let i = 0; i < 6; i++) {
      ref.particles.push({
        id: Math.random().toString(),
        x: cx,
        y: cy,
        size: 5 + Math.random() * 4,
        color: 'rgba(255, 255, 255, 0.6)',
        vx: (i % 2 === 0 ? -1 : 1) * (4.5 + Math.random() * 3), // high-speed outward ejecta
        vy: -0.1 - Math.random() * 0.5,
        opacity: 0.8,
        type: 'dust',
        life: 0,
        maxLife: 45,
      });
    }
  };

  // Refill balance to continue betting
  const handleRefillBalance = () => {
    sound.playNewRecord();
    setBalance(1000);
    localStorage.setItem('tower_stack_balance', '1000');
  };

  // High Performance Canvas Rendering
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderLoop = () => {
      const ref = stateRef.current;
      ref.tick++;

      // Hot air balloon wind drift logic
      ref.balloonY = 190 + Math.sin(ref.tick * 0.015) * 35;
      ref.balloonX = 75 + Math.cos(ref.tick * 0.008) * 15;

      if (ref.gameState === 'PLAYING') {
        const topBlock = ref.blocks[ref.blocks.length - 1];

        // Frame crane rails horizontal pacing sway back & forth
        ref.craneX = DESIGN_WIDTH / 2 + Math.sin(ref.tick * ref.craneSpeed) * 125;
        ref.swingAngle = Math.sin(ref.tick * ref.swingSpeed) * 0.52; // pendulum angle

        if (ref.activeBlock) {
          if (ref.activeBlock.isSlipping) {
            // physics for slipping - realistic sliding off rounded shapes
            ref.activeBlock.vx += ref.activeBlock.vx > 0 ? 0.38 : -0.38; // slide acceleration
            ref.activeBlock.vy += 0.40; // drop gravity
            ref.activeBlock.x += ref.activeBlock.vx; // Slide with full horizontal speed instead of 0.15 multiplier!
            ref.activeBlock.y += ref.activeBlock.vy;
            if (ref.activeBlock.rotation === undefined) ref.activeBlock.rotation = 0;
            ref.activeBlock.rotation += ref.activeBlock.vx > 0 ? 0.12 : -0.12; // Realistic tumbling spin

            if (ref.activeBlock.y > DESIGN_HEIGHT + 100) {
              triggerCrash();
            }
          } else if (!ref.activeBlock.isFalling) {
            // Anchor block onto ropes suspension hanging hook
            const px = ref.craneX;
            const py = 25; // fixed anchor line
            
            ref.activeBlock.x = px + PENDULUM_LENGTH * Math.sin(ref.swingAngle) - ref.activeBlock.width / 2;
            ref.activeBlock.y = py + PENDULUM_LENGTH * Math.cos(ref.swingAngle) - BLOCK_HEIGHT / 2;
          } else {
            // Drop physics
            ref.activeBlock.vy += 0.42; // acceleration
            ref.activeBlock.x += ref.activeBlock.vx * 0.07;
            ref.activeBlock.y += ref.activeBlock.vy;

            // Touch top of active tower stack
            const collisionY = topBlock.y;
            if (ref.activeBlock.y + BLOCK_HEIGHT >= collisionY) {
              const ax = ref.activeBlock.x;
              const aw = ref.activeBlock.width;
              const tx = topBlock.x;
              const tw = topBlock.width;

              const wrSetting = ref.winRate !== undefined ? ref.winRate : 50;

              // Proximity checks
              const origOverlapMin = Math.max(ax, tx);
              const origOverlapMax = Math.min(ax + aw, tx + tw);
              const origOverlapW = origOverlapMax - origOverlapMin;

              let adjustedAx = ax;

              // Apply Win Rate (Snapping Assist) if touching or god mode is active
              if (origOverlapW > 0 || wrSetting === 100) {
                const origOffset = ax - tx;
                let snapStrength = 0;

                if (wrSetting === 100) {
                  snapStrength = 1.0; // Perfect snapping guarantees 100% win perfectly aligned
                } else if (wrSetting === 50) {
                  snapStrength = 0.45; // Relaxes offset by 45%
                } else if (wrSetting === 20) {
                  snapStrength = 0.15; // Relaxes offset by 15%
                } else if (wrSetting === 10) {
                  snapStrength = 0.0; // Raw unmodified skill physics
                } else {
                  snapStrength = Math.min(1.0, Math.max(0.0, (wrSetting - 10) / 90 * 0.70));
                }

                adjustedAx = tx + origOffset * (1 - snapStrength);
                ref.activeBlock.x = adjustedAx;
              }

              // Recalculate overlaps with the adjusted/snapped block position
              const overlapMin = Math.max(adjustedAx, tx);
              const overlapMax = Math.min(adjustedAx + aw, tx + tw);
              const overlapW = overlapMax - overlapMin;

              if (overlapW > 12) {
                // Check if landing matches rounded/sloped shoulders of the target block
                const centerDist = Math.abs((adjustedAx + aw / 2) - (tx + tw / 2));
                
                // Allow broader center zone cushion or tighter depending on Admin win rate selection
                let centerFactor = 0.32; // Default standard
                if (wrSetting === 10) centerFactor = 0.12; // 10% winrate: extreme high precision
                else if (wrSetting === 20) centerFactor = 0.22; // 20% winrate: narrow safe shoulder
                else if (wrSetting === 50) centerFactor = 0.35; // 50% winrate: generous center zone
                else if (wrSetting === 100) centerFactor = 0.98; // 100% winrate: virtually entire block safe

                const maxCenterDist = tw * centerFactor;

                if (centerDist > maxCenterDist) {
                  // SLIP OFF COLD SLIDE!
                  const isLeft = (adjustedAx + aw / 2) < (tx + tw / 2);
                  ref.activeBlock.isSlipping = true;
                  ref.activeBlock.vx = isLeft ? -4.5 : 4.5;
                  ref.activeBlock.vy = 1.5;
                  ref.activeBlock.rotation = 0;

                  ref.floatTexts.push({
                    id: Math.random().toString(),
                    x: adjustedAx + aw / 2,
                    y: collisionY - 15,
                    text: 'SLIPPED OFF SHIELD! ⚠️',
                    color: '#f43f5e',
                    life: 110,
                  });

                  sound.playSlice();
                  sound.playMiss();
                } else {
                  // SUCCESS STACK!
                  const alignedY = collisionY - BLOCK_HEIGHT;
                  ref.activeBlock.y = alignedY;

                  const errorDist = Math.abs((adjustedAx + aw / 2) - (tx + tw / 2));
                  const isPerfect = errorDist < 12;

                  // Play the ultra-satisfying dual "dab-dab" thud block attach sound!
                  sound.playAttach();

                  // Dust clouds puff outward with active block colored sparks!
                  spawnDustPuffs(overlapMin + overlapW / 2, alignedY + BLOCK_HEIGHT, ref.activeBlock?.color);

                // Slice cutoffs
                if (!isPerfect) {
                  sound.playSlice();
                  ref.screenShake = 7;

                  // Number animations floating up
                  const slicedAmt = Math.round((overlapW / BLOCK_WIDTH) * 100);
                  ref.floatTexts.push({
                    id: Math.random().toString(),
                    x: overlapMin + overlapW / 2,
                    y: alignedY - 10,
                    text: `+${slicedAmt}% FIT`,
                    color: '#38bdf8',
                    life: 80,
                  });

                  if (ax < tx) {
                    // fall off left side
                    ref.slicedPieces.push({
                      id: Math.random().toString(),
                      x: ax,
                      y: alignedY,
                      width: tx - ax,
                      height: BLOCK_HEIGHT,
                      color: ref.activeBlock.theme.primary,
                      vx: -3.2 - Math.random() * 2,
                      vy: -2,
                      rotation: 0,
                      rotationSpeed: -0.07,
                      opacity: 1,
                    });
                  } else if (ax + aw > tx + tw) {
                    // fall off right side
                    ref.slicedPieces.push({
                      id: Math.random().toString(),
                      x: tx + tw,
                      y: alignedY,
                      width: (ax + aw) - (tx + tw),
                      height: BLOCK_HEIGHT,
                      color: ref.activeBlock.theme.primary,
                      vx: 3.2 + Math.random() * 2,
                      vy: -2,
                      rotation: 0,
                      rotationSpeed: 0.07,
                      opacity: 1,
                    });
                  }
                } else {
                  // Perfect Stacking Bonus triggers
                  sound.playCombo(ref.blocks.length);
                  ref.screenShake = 3;
                  ref.perfectMultiplierBounce = 1.6; // multiplier scale bounce!

                  // Staggered combo text float
                  ref.floatTexts.push({
                    id: Math.random().toString(),
                    x: DESIGN_WIDTH / 2,
                    y: alignedY - 12,
                    text: '⭐ PERFECT ALIGN! ⭐',
                    color: '#facc15',
                    life: 90,
                  });
                }

                // Add to stack blocks list
                const newlyStackedBlock: Block = {
                  id: Math.random().toString(),
                  x: overlapMin,
                  y: alignedY,
                  width: overlapW,
                  height: BLOCK_HEIGHT,
                  color: ref.activeBlock.color,
                  isPerfect: isPerfect,
                  blockIndex: ref.blocks.length,
                  blockType: ref.activeBlock.blockType,
                  theme: ref.activeBlock.theme,
                };

                ref.blocks.push(newlyStackedBlock);

                // Multiplier increments based on alignment precision!
                const multiplierGained = isPerfect ? 0.50 : parseFloat((0.25 * (overlapW / BLOCK_WIDTH)).toFixed(2));
                const nextMult = parseFloat((ref.multiplier + multiplierGained).toFixed(2));
                ref.multiplier = nextMult;
                setMultiplier(nextMult);

                // High-excitement dramatic scaling pop!
                ref.perfectMultiplierBounce = isPerfect ? 2.2 : 1.7;
                ref.multiplierShowTimer = 110;

                // Spawn glittering magical celestial star particles around the sky text
                spawnMultiplierSparkles(isPerfect);

                // Trigger circular glowing color shockwave expanding boundaries
                if (ref.multiplierShockwaves) {
                  ref.multiplierShockwaves.push({
                    id: Math.random().toString(),
                    radius: 20,
                    maxRadius: isPerfect ? 180 : 120,
                    speed: isPerfect ? 7 : 5,
                    opacity: 0.95,
                    color: isPerfect ? '#fbbf24' : '#f59e0b',
                  });
                  if (isPerfect) {
                    ref.multiplierShockwaves.push({
                      id: Math.random().toString(),
                      radius: 5,
                      maxRadius: 130,
                      speed: 9,
                      opacity: 0.75,
                      color: '#ffffff',
                    });
                  }
                }

                // Floating score gain text
                ref.floatTexts.push({
                  id: Math.random().toString(),
                  x: overlapMin + overlapW / 2 + 30,
                  y: alignedY - 35,
                  text: `+${multiplierGained.toFixed(2)}x`,
                  color: '#22c55e',
                  life: 70,
                });

                // Recenter camera tracking on vertical elevation
                const currentHeight = ref.blocks.length * BLOCK_HEIGHT;
                const horizonLimit = DESIGN_HEIGHT - 320;
                if (currentHeight > horizonLimit) {
                  ref.targetCameraY = currentHeight - horizonLimit;
                }

                spawnNextBlock();
                } // Close inner else of center guidance safe zone
              } else {
                // TOWER CRASH CRITICAL SLIP OFF!
                // Rather than calling triggerCrash() immediately which freezes the block on the screen,
                // set isSlipping to true with realistic slide velocity so it slips and tumbles down beautifully,
                // and then triggers the game over off-screen!
                const isLeft = (ax + aw / 2) < (tx + tw / 2);
                ref.activeBlock.isSlipping = true;
                ref.activeBlock.vx = isLeft ? -5.5 : 5.5;
                ref.activeBlock.vy = 1.0;
                ref.activeBlock.rotation = 0;

                ref.floatTexts.push({
                  id: Math.random().toString(),
                  x: ax + aw / 2,
                  y: collisionY - 15,
                  text: 'MISSED EDGE! ⚠️',
                  color: '#f43f5e',
                  life: 110,
                });

                sound.playSlice();
                sound.playMiss();
              }
            }
          }
        }

        // Camera slide translation
        ref.cameraY += (ref.targetCameraY - ref.cameraY) * 0.08;
      }

      // Decrement perfect banner animations bounce
      ref.perfectMultiplierBounce += (1.0 - ref.perfectMultiplierBounce) * 0.12;

      if (ref.multiplierShowTimer > 0) {
        ref.multiplierShowTimer--;
      }

      // Handle sliced block physics
      ref.slicedPieces.forEach((piece, idx) => {
        piece.vy += 0.45; // gravity
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.rotation += piece.rotationSpeed;
        piece.opacity -= 0.02;

        if (piece.y > DESIGN_HEIGHT + 200 || piece.opacity <= 0) {
          ref.slicedPieces.splice(idx, 1);
        }
      });

      // Handle smoke/dust sparks with realistic physics (4K grade)
      ref.particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.type === 'puff' || p.type === 'dust') {
          // Billowing dust/smoke clouds: rapid deceleration, slow upward float, and volume expansion
          p.vx *= 0.94; // high drag
          p.vy = p.vy * 0.94 - 0.08; // float upward!
          p.size += 0.22; // expand over time to mimic organic dispersion
          p.opacity -= 0.018; // soft fadeout
        } else if (p.type === 'splinter') {
          // Sharp wood splinters: fast tumble down with gravity
          p.vy += 0.45; // fall weight
          p.vx *= 0.98; // light drag
          if (p.rotation !== undefined && p.rotationSpeed !== undefined) {
            p.rotation += p.rotationSpeed;
          }
          p.opacity -= 0.018;
        } else {
          // Standard glowing ember friction sparks
          p.vx *= 0.96;
          p.vy += 0.04; // light drop weight
          p.opacity -= 0.024; // fast spark decay
          p.size = Math.max(0, p.size - 0.08);
        }

        if (p.opacity <= 0 || p.size <= 0) {
          ref.particles.splice(idx, 1);
        }
      });

      // Update float text lifespans
      ref.floatTexts.forEach((ft, idx) => {
        ft.life--;
        ft.y -= 0.85; // slide upward
        if (ft.life <= 0) {
          ref.floatTexts.splice(idx, 1);
        }
      });

      // Update multiplier shockwaves expansion and fading
      if (ref.multiplierShockwaves) {
        for (let idx = ref.multiplierShockwaves.length - 1; idx >= 0; idx--) {
          const sw = ref.multiplierShockwaves[idx];
          sw.radius += sw.speed;
          sw.opacity -= 0.035; // fade out with radius growth
          if (sw.opacity <= 0 || sw.radius >= sw.maxRadius) {
            ref.multiplierShockwaves.splice(idx, 1);
          }
        }
      }

      // =========================================================================
      // RENDERING SECTION - SCALE FROM DESIGN 450x800 TO ACTUAL CANVAS BUFFER SIZE
      // =========================================================================
      
      // Setup dynamic crisp DPI
      const scaleX = canvas.width / DESIGN_WIDTH;
      const scaleY = canvas.height / DESIGN_HEIGHT;

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scaleX, scaleY);

      // Handle screenshake
      if (ref.screenShake > 0) {
        const dx = (Math.random() - 0.5) * ref.screenShake;
        const dy = (Math.random() - 0.5) * ref.screenShake;
        ctx.translate(dx, dy);
        ref.screenShake *= 0.88;
        if (ref.screenShake < 0.2) ref.screenShake = 0;
      }

      // ==========================================
      // DRAW 1. PARALLAX SKY BACKGROUND & MOUNTAINS
      // ==========================================
      const themeConfig = GAME_THEMES.find(t => t.id === ref.activeThemeId) || GAME_THEMES[0];

      // Draw active sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, DESIGN_HEIGHT);
      skyGrad.addColorStop(0, themeConfig.skyColors[0]);
      skyGrad.addColorStop(0.5, themeConfig.skyColors[1]);
      skyGrad.addColorStop(1, themeConfig.skyColors[2]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

      // Theme-specific Background details
      if (themeConfig.id === 'cyber') {
        // Draw Retro Synthwave Striped Sun
        ctx.save();
        const sunX = DESIGN_WIDTH / 2;
        const sunY = DESIGN_HEIGHT - 170;
        const sunR = 60;
        ctx.globalAlpha = 0.85;
        for (let sy = sunY - sunR; sy < sunY + sunR; sy += 3) {
          const distFromCenter = Math.abs(sy - sunY);
          if (distFromCenter < sunR) {
            const chW = Math.sqrt(sunR * sunR - distFromCenter * distFromCenter);
            const relativeYPercent = (sy - (sunY - sunR)) / (sunR * 2);
            // Retro slots pattern
            const stripeGap = Math.max(1, Math.round(relativeYPercent * 8));
            if (Math.floor(sy / stripeGap) % 2 === 0) {
              const grad = ctx.createLinearGradient(sunX - chW, 0, sunX + chW, 0);
              grad.addColorStop(0, '#ec4899'); // Fuchsia
              grad.addColorStop(1, '#06b6d4'); // Cyan
              ctx.fillStyle = grad;
              ctx.fillRect(sunX - chW, sy, chW * 2, 2.5);
            }
          }
        }
        ctx.restore();

        // Wireframe Perspective Neon Grid on base floor
        ctx.save();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)'; // vivid lavender wireframe
        ctx.lineWidth = 1;
        const groundY = DESIGN_HEIGHT - 60;
        for (let gx = -120; gx <= DESIGN_WIDTH + 120; gx += 35) {
          ctx.beginPath();
          ctx.moveTo(gx, groundY);
          ctx.lineTo(DESIGN_WIDTH / 2 + (gx - DESIGN_WIDTH / 2) * 0.12, groundY - 140);
          ctx.stroke();
        }
        for (let gy = groundY - 140; gy <= groundY; gy += 15) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(DESIGN_WIDTH, gy);
          ctx.stroke();
        }
        ctx.restore();

        // City skyline profile
        ctx.save();
        ctx.fillStyle = '#090514';
        ctx.globalAlpha = 0.95;
        const cyberSkylineY = ref.cameraY * 0.24; // Parallax city background
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(35, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(35, DESIGN_HEIGHT - 130 + cyberSkylineY);
        ctx.lineTo(70, DESIGN_HEIGHT - 130 + cyberSkylineY);
        ctx.lineTo(70, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(90, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(90, DESIGN_HEIGHT - 90 + cyberSkylineY);
        ctx.lineTo(110, DESIGN_HEIGHT - 90 + cyberSkylineY);
        ctx.lineTo(110, DESIGN_HEIGHT - 165 + cyberSkylineY);
        ctx.lineTo(135, DESIGN_HEIGHT - 165 + cyberSkylineY);
        ctx.lineTo(135, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(175, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(175, DESIGN_HEIGHT - 110 + cyberSkylineY);
        ctx.lineTo(205, DESIGN_HEIGHT - 110 + cyberSkylineY);
        ctx.lineTo(205, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(245, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(245, DESIGN_HEIGHT - 120 + cyberSkylineY);
        ctx.lineTo(275, DESIGN_HEIGHT - 120 + cyberSkylineY);
        ctx.lineTo(275, DESIGN_HEIGHT - 180 + cyberSkylineY);
        ctx.lineTo(305, DESIGN_HEIGHT - 180 + cyberSkylineY);
        ctx.lineTo(305, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(340, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(340, DESIGN_HEIGHT - 95 + cyberSkylineY);
        ctx.lineTo(370, DESIGN_HEIGHT - 95 + cyberSkylineY);
        ctx.lineTo(370, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 40 + cyberSkylineY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.fill();

        // Skyline outline glow
        ctx.strokeStyle = '#06b6d4'; // glowing electric blue
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

      } else if (themeConfig.id === 'moonlight') {
        // Draw soft glowing lunar moon
        ctx.save();
        const moonX = DESIGN_WIDTH - 85;
        const moonY = 150 + ref.cameraY * 0.05; // Astro parallax
        const moonHalo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 50);
        moonHalo.addColorStop(0, 'rgba(254, 244, 199, 0.45)');
        moonHalo.addColorStop(0.3, 'rgba(254, 244, 199, 0.15)');
        moonHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = moonHalo;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 52, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a'; // Pale yellow lunar core
        ctx.beginPath();
        ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Glistening stars
        ctx.save();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 20; i++) {
          const sx = (i * 31 + 45) % DESIGN_WIDTH;
          const sy = (i * 17 + 25 + Math.sin(ref.tick * 0.012 + i) * 6 + ref.cameraY * 0.08) % 320; // slow star drift
          ctx.globalAlpha = 0.25 + Math.abs(Math.sin(ref.tick * 0.022 + i)) * 0.65;
          ctx.fillRect(sx, sy, 1.8, 1.8);
        }
        ctx.restore();

        // Mountain silhouettes
        ctx.save();
        const backMountY = ref.cameraY * 0.16; // Far mountain parallax
        ctx.fillStyle = themeConfig.mountainsBack;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 60 + backMountY);
        ctx.lineTo(90, DESIGN_HEIGHT - 170 + backMountY);
        ctx.lineTo(210, DESIGN_HEIGHT - 80 + backMountY);
        ctx.lineTo(330, DESIGN_HEIGHT - 200 + backMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 60 + backMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.closePath();
        ctx.fill();

        const frontMountY = ref.cameraY * 0.32; // Near mountain parallax
        ctx.fillStyle = themeConfig.mountainsFront;
        ctx.globalAlpha = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 40 + frontMountY);
        ctx.lineTo(130, DESIGN_HEIGHT - 120 + frontMountY);
        ctx.lineTo(270, DESIGN_HEIGHT - 60 + frontMountY);
        ctx.lineTo(380, DESIGN_HEIGHT - 100 + frontMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 40 + frontMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

      } else if (themeConfig.id === 'sunset') {
        // Draw huge blazing setting Sun
        ctx.save();
        const sunX = DESIGN_WIDTH / 2 + 60;
        const sunY = DESIGN_HEIGHT - 160 + ref.cameraY * 0.05; // Sun parallax
        const sunHalo = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 80);
        sunHalo.addColorStop(0, 'rgba(249, 115, 22, 0.45)');
        sunHalo.addColorStop(0.5, 'rgba(239, 68, 68, 0.15)');
        sunHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sunHalo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 80, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a'; // Blazing amber sun
        ctx.beginPath();
        ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Sunset mountain ridges
        ctx.save();
        const backMountY = ref.cameraY * 0.16; // Far mountain parallax
        ctx.fillStyle = themeConfig.mountainsBack;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 60 + backMountY);
        ctx.lineTo(80, DESIGN_HEIGHT - 150 + backMountY);
        ctx.lineTo(200, DESIGN_HEIGHT - 80 + backMountY);
        ctx.lineTo(310, DESIGN_HEIGHT - 180 + backMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 60 + backMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.closePath();
        ctx.fill();

        const frontMountY = ref.cameraY * 0.32; // Near mountain parallax
        ctx.fillStyle = themeConfig.mountainsFront;
        ctx.globalAlpha = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 40 + frontMountY);
        ctx.lineTo(140, DESIGN_HEIGHT - 110 + frontMountY);
        ctx.lineTo(260, DESIGN_HEIGHT - 65 + frontMountY);
        ctx.lineTo(395, DESIGN_HEIGHT - 95 + frontMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 40 + frontMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

      } else {
        // Classic Sunny Theme Back mountains
        ctx.save();
        const backMountY = ref.cameraY * 0.16; // Far mountain parallax
        ctx.fillStyle = themeConfig.mountainsBack;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 60 + backMountY);
        ctx.lineTo(80, DESIGN_HEIGHT - 160 + backMountY);
        ctx.lineTo(210, DESIGN_HEIGHT - 70 + backMountY);
        ctx.lineTo(320, DESIGN_HEIGHT - 190 + backMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 60 + backMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.closePath();
        ctx.fill();

        // Front closer dark mountain ridges
        const frontMountY = ref.cameraY * 0.32; // Near mountain parallax
        ctx.fillStyle = themeConfig.mountainsFront;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(0, DESIGN_HEIGHT - 40 + frontMountY);
        ctx.lineTo(130, DESIGN_HEIGHT - 110 + frontMountY);
        ctx.lineTo(270, DESIGN_HEIGHT - 55 + frontMountY);
        ctx.lineTo(390, DESIGN_HEIGHT - 90 + frontMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT - 40 + frontMountY);
        ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT + 100);
        ctx.lineTo(0, DESIGN_HEIGHT + 100);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Draw horizontal atmospheric clouds (unless Cyber theme which is cloudless)
      if (themeConfig.id !== 'cyber') {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = themeConfig.id === 'sunset' ? 0.25 : 0.4;
        const cloudsY = ref.cameraY * 0.22; // Parallax clouds
        for (let i = 0; i < 5; i++) {
          const cx = 50 + i * 90;
          const cy = DESIGN_HEIGHT - 130 + Math.sin(ref.tick * 0.005 + i) * 10 + cloudsY;
          ctx.beginPath();
          ctx.arc(cx, cy, 30, 0, Math.PI * 2);
          ctx.arc(cx - 15, cy + 5, 20, 0, Math.PI * 2);
          ctx.arc(cx + 20, cy + 5, 22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ==========================================
      // DRAW 2. FLOATING ATMOSPHERIC VEHICLE
      // ==========================================
      ctx.save();
      ctx.translate(ref.balloonX, ref.balloonY);

      if (themeConfig.id === 'cyber') {
        // Glowing science-fiction cyber drone capsule
        ctx.save();
        ctx.fillStyle = '#334155'; // metallic fuselage
        ctx.beginPath();
        ctx.ellipse(0, -10, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#06b6d4'; // bright electric cyan
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Spark engine thruster glow
        const driftThruster = 5 + Math.sin(ref.tick * 0.22) * 5;
        const gp = ctx.createLinearGradient(-24, -10, -24 - driftThruster, -10);
        gp.addColorStop(0, 'rgba(236, 72, 153, 0.9)');
        gp.addColorStop(1, 'rgba(236, 72, 153, 0)');
        ctx.fillStyle = gp;
        ctx.beginPath();
        ctx.moveTo(-24, -5);
        ctx.lineTo(-24 - 15 - driftThruster, -10);
        ctx.lineTo(-24, -15);
        ctx.closePath();
        ctx.fill();

        // Main glass dome
        ctx.fillStyle = '#0891b2';
        ctx.beginPath();
        ctx.ellipse(8, -11, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cyber Rotor props
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-6, -22, 12, 3);
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 1;
        const bladeW = Math.sin(ref.tick * 0.45) * 22;
        ctx.beginPath();
        ctx.moveTo(-bladeW, -22);
        ctx.lineTo(bladeW, -22);
        ctx.stroke();

        // Digital label
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Drone-X', 0, 11);
        ctx.restore();

      } else if (themeConfig.id === 'moonlight') {
        // Glowing celestial wishing paper lantern
        ctx.save();
        ctx.fillStyle = '#eab308'; // radiating golden core
        ctx.beginPath();
        ctx.moveTo(-15, -35);
        ctx.lineTo(15, -35);
        ctx.lineTo(11, 6);
        ctx.lineTo(-11, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Struts
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.42)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-14, -15); ctx.lineTo(14, -15);
        ctx.moveTo(-13, -2); ctx.lineTo(13, -2);
        ctx.stroke();

        // Candle flame glow
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, -6, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Hanging tassels
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(0, 24);
        ctx.stroke();

        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 8px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LUCK', 0, -22);
        ctx.restore();

      } else {
        // Teardrop balloon
        ctx.fillStyle = themeConfig.balloonColor;
        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.bezierCurveTo(45, -60, 45, -5, 0, 15);
        ctx.bezierCurveTo(-45, -5, -45, -60, 0, -60);
        ctx.closePath();
        ctx.fill();

        // Vertical white lines
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, -22, 18, 38, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, -22, 5, 38, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-22, -28, 44, 13);
        ctx.fillStyle = themeConfig.balloonTextColor;
        ctx.font = 'bold 9px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(themeConfig.balloonLabel, 0, -21.5);

        // Strings
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-10, 15);
        ctx.lineTo(-6, 31);
        ctx.moveTo(10, 15);
        ctx.lineTo(6, 31);
        ctx.stroke();

        // Basket
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-6, 31, 12, 10);
      }
      ctx.restore();

      // ==========================================
      // DRAW 3. STACKED TOWER BLOCKS
      // ==========================================
      ref.blocks.forEach((block, idx) => {
        const renderY = block.y + ref.cameraY;
        if (renderY > DESIGN_HEIGHT + 150) return;

        if (idx === 0) {
          // Concrete 3D Launch Pad Stack Base
          const baseLeft = block.x - 30;
          const baseRight = block.x + block.width + 30;
          const baseWidth = baseRight - baseLeft;
          const baseCenter = baseLeft + baseWidth / 2;
          const baseHeight = BLOCK_HEIGHT + 140; // Anchors deep to screen bottom
          const slant = 14;
          
          const yLeftT = renderY - slant;
          const yCenterT = renderY;
          const yRightT = renderY - slant;

          const yLeftB = renderY + baseHeight - slant;
          const yCenterB = renderY + baseHeight;
          const yRightB = renderY + baseHeight - slant;

          // Left 3D concrete wall
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(baseLeft, yLeftT);
          ctx.lineTo(baseCenter, yCenterT);
          ctx.lineTo(baseCenter, yCenterB);
          ctx.lineTo(baseLeft, yLeftB);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3.5;
          ctx.stroke();

          // Right 3D concrete wall
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.moveTo(baseCenter, yCenterT);
          ctx.lineTo(baseRight, yRightT);
          ctx.lineTo(baseRight, yRightB);
          ctx.lineTo(baseCenter, yCenterB);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Left grass top trim
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.moveTo(baseLeft, yLeftT);
          ctx.lineTo(baseCenter, yCenterT);
          ctx.lineTo(baseCenter, yCenterT + 12);
          ctx.lineTo(baseLeft, yLeftT + 12);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#15803d';
          ctx.stroke();

          // Right grass top trim
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.moveTo(baseCenter, yCenterT);
          ctx.lineTo(baseRight, yRightT);
          ctx.lineTo(baseRight, yRightT + 12);
          ctx.lineTo(baseCenter, yCenterT + 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          return;
        }

        const activeTheme = GAME_THEMES.find(t => t.id === ref.activeThemeId) || GAME_THEMES[0];
        const bTheme = block.theme || activeTheme.cabinWoodTheme[idx % activeTheme.cabinWoodTheme.length];
        if (block.blockType === 'hex_cabin') {
          drawIllustrativeHexCabin(ctx, block.x, renderY, block.width, block.height, bTheme);
        } else {
          drawIllustrativeLogCabin(ctx, block.x, renderY, block.width, block.height, bTheme);
        }
      });

      // ==========================================
      // DRAW 4. SUSPENDED OR ACTIVE SWINGING PAYLOAD BLOCK
      // ==========================================
      if (ref.gameState === 'PLAYING' && ref.activeBlock) {
        if (!ref.activeBlock.isFalling) {
          const px = ref.craneX;
          const py = 0; // anchor ceiling line
          const bx = px + PENDULUM_LENGTH * Math.sin(ref.swingAngle);
          const by = py + PENDULUM_LENGTH * Math.cos(ref.swingAngle);

          // Rigging line structures
          const hx = bx;
          const hy = by - BLOCK_HEIGHT / 2 - 32;

          // Thick braided high-tech steel wire rope from ceiling trolley to the hook bracket
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          // Shiny inner metal wire rope core highlight
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          // Dual hanging chains from crane hook to left/right block attachment hooks
          const chainLeftX = bx - ref.activeBlock.width / 4;
          const chainRightX = bx + ref.activeBlock.width / 4;
          const anchorY = by - BLOCK_HEIGHT / 2;

          // Beautiful Helper to render chains procedurally for awesome premium texture!
          const drawRiggingChain = (x1: number, y1: number, x2: number, y2: number) => {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const steps = Math.floor(dist / 9);
            
            ctx.save();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.2;
            for (let i = 0; i <= steps; i++) {
              const t = i / steps;
              const cx = x1 + dx * t;
              const cy = y1 + dy * t;
              const angle = Math.atan2(dy, dx);
              
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(angle);
              ctx.beginPath();
              // Elliptical chain link representation
              ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
              ctx.fillStyle = i % 2 === 0 ? '#94a3b8' : '#64748b';
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          };

          drawRiggingChain(hx, hy + 24, chainLeftX, anchorY);
          drawRiggingChain(hx, hy + 24, chainRightX, anchorY);

          // Draw industrial safety hazard steel hook bracket
          ctx.save();
          ctx.translate(hx, hy);

          // Back shadow/base plate
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.rect(-10, -10, 20, 20);
          ctx.fill();

          // Clip to add neat hazard yellow-and-black safety stripe decals
          ctx.clip();

          ctx.fillStyle = '#fbbf24'; // bright construction crane yellow
          ctx.fillRect(-10, -10, 20, 20);

          ctx.strokeStyle = '#1e293b'; // dark stripes
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-15, -10); ctx.lineTo(10, 15);
          ctx.moveTo(-5, -15); ctx.lineTo(15, 5);
          ctx.moveTo(-25, 5); ctx.lineTo(-5, 25);
          ctx.stroke();
          ctx.restore();

          // Outline border on hazard bracket block
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.strokeRect(hx - 10, hy - 10, 20, 20);

          // Draw the heavy-duty chrome custom G-curve crane hook
          ctx.save();
          ctx.translate(hx, hy + 10);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 4.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-8, 2, -10, 12, 0, 16); // curve around the hook bend
          ctx.bezierCurveTo(7, 18, 10, 12, 5, 8); // curl tipping back up
          ctx.stroke();

          // Highlight tips of the steel hook to make it shine under light
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-4, 7);
          ctx.quadraticCurveTo(-7, 11, 0, 15);
          ctx.stroke();
          ctx.restore();

          // Golden hook central bolt pivot pin
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Hanging industrial pulley gear trolley on ceiling rails
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(px, 12, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Draw small rail attachment rollers
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(px - 6, 6, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(px + 6, 6, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Render active cabin
          const rx = bx - ref.activeBlock.width / 2;
          const ry = by - BLOCK_HEIGHT / 2;
          
          if (ref.activeBlock.blockType === 'hex_cabin') {
            drawIllustrativeHexCabin(ctx, rx, ry, ref.activeBlock.width, ref.activeBlock.height, ref.activeBlock.theme);
          } else {
            drawIllustrativeLogCabin(ctx, rx, ry, ref.activeBlock.width, ref.activeBlock.height, ref.activeBlock.theme);
          }
        } else {
          // Falling block (including scrolling offset coordinates)
          const ry = ref.activeBlock.y + ref.cameraY;
          ctx.save();
          if (ref.activeBlock.isSlipping && ref.activeBlock.rotation) {
            ctx.translate(ref.activeBlock.x + ref.activeBlock.width / 2, ry + BLOCK_HEIGHT / 2);
            ctx.rotate(ref.activeBlock.rotation);
            ctx.translate(-(ref.activeBlock.x + ref.activeBlock.width / 2), -(ry + BLOCK_HEIGHT / 2));
          }
          if (ref.activeBlock.blockType === 'hex_cabin') {
            drawIllustrativeHexCabin(ctx, ref.activeBlock.x, ry, ref.activeBlock.width, ref.activeBlock.height, ref.activeBlock.theme);
          } else {
            drawIllustrativeLogCabin(ctx, ref.activeBlock.x, ry, ref.activeBlock.width, ref.activeBlock.height, ref.activeBlock.theme);
          }
          ctx.restore();
        }
      }

      // ==========================================
      // DRAW 5. SLICED OVERHANG PIECE SHARDS
      // ==========================================
      ref.slicedPieces.forEach(piece => {
        const renderY = piece.y + ref.cameraY;
        ctx.save();
        ctx.translate(piece.x + piece.width / 2, renderY + piece.height / 2);
        ctx.rotate(piece.rotation);
        
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
        
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
        ctx.restore();
      });

      // ==========================================
      // DRAW 6. LANDING SMOKE DUST CLOUDS PUFFS
      // ==========================================
      ref.particles.forEach(p => {
        const renderY = p.y + ref.cameraY;
        ctx.save();
        
        if (p.type === 'puff' || p.type === 'dust') {
          // Premium 3D-like feather-edge soft smoke radial gradient
          const grad = ctx.createRadialGradient(p.x, renderY, p.size * 0.1, p.x, renderY, p.size);
          const hexColor = p.color || 'rgba(230, 230, 230, 0.7)';
          
          grad.addColorStop(0, hexColor);
          // Soft blending transition
          grad.addColorStop(0.35, hexColor.replace('0.95', '0.4').replace('0.9', '0.35').replace('0.45', '0.22'));
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          
          ctx.fillStyle = grad;
          ctx.globalAlpha = p.opacity;
          ctx.beginPath();
          ctx.arc(p.x, renderY, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'splinter') {
          // Tiny rotated sharp-cut wooden splinters
          ctx.translate(p.x, renderY);
          ctx.rotate(p.rotation || 0);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = 'rgba(20, 10, 5, 0.7)';
          ctx.lineWidth = 1;
          ctx.globalAlpha = p.opacity;
          
          // Draw sharp wood chunk rectangle
          ctx.fillRect(-p.size, -p.size / 2.5, p.size * 2, p.size * 0.8);
          ctx.strokeRect(-p.size, -p.size / 2.5, p.size * 2, p.size * 0.8);
        } else {
          // Glowing stars / spark friction circles
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.opacity;
          ctx.shadowBlur = 5;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, renderY, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.restore();
      });

      // ==========================================
      // DRAW 7. GIANT MULTIPLIER SKY TEXT (Matches reference photo!)
      // ==========================================
      if (ref.gameState === 'PLAYING' && ref.multiplier >= 1.0 && ref.multiplierShowTimer > 0) {
        let multAlpha = 1.0;
        if (ref.multiplierShowTimer > 95) {
          // Fade in over first 15 frames (110 down to 95)
          multAlpha = (110 - ref.multiplierShowTimer) / 15;
        } else if (ref.multiplierShowTimer < 30) {
          // Fade out over last 30 frames
          multAlpha = ref.multiplierShowTimer / 30;
        }

        ctx.save();
        ctx.globalAlpha = multAlpha;

        // Draw Expanding Shockwaves BEFORE the text so they appear behind it
        if (ref.multiplierShockwaves) {
          ref.multiplierShockwaves.forEach(sw => {
            ctx.save();
            ctx.beginPath();
            ctx.arc(DESIGN_WIDTH / 2, 175, sw.radius, 0, Math.PI * 2);
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = sw.opacity * multAlpha;
            ctx.lineWidth = 5;
            ctx.shadowBlur = 10;
            ctx.shadowColor = sw.color;
            ctx.stroke();
            ctx.restore();
          });
        }

        ctx.save();
        
        // Multiplier bouncy feedback scale
        const curScale = ref.perfectMultiplierBounce;
        
        // Slight continuous hover floating + hit rotation tilt based on decay scale
        const timeFactor = ref.tick * 0.06;
        const floatOffset = Math.sin(timeFactor) * 4;
        const tiltAngle = Math.sin(ref.tick * 0.12) * 0.08 * (curScale - 1.0);
        
        ctx.translate(DESIGN_WIDTH / 2, 175 + floatOffset);
        ctx.rotate(tiltAngle);
        ctx.scale(curScale, curScale);

        // Binds calculated scale size: grows bigger with higher multipliers!
        const baseFontSize = Math.min(84 + ref.multiplier * 0.6, 115);
        ctx.font = `900 ${baseFontSize}px "Space Grotesk", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Premium translucent colorful neon glow backing
        ctx.strokeStyle = ref.multiplier >= 5.0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(234, 179, 8, 0.4)';
        ctx.lineWidth = 26;
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(`x${ref.multiplier.toFixed(2)}`, 0, 0);

        // Solid high-visibility crisp white stroke core outline
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14;
        ctx.strokeText(`x${ref.multiplier.toFixed(2)}`, 0, 0);

        // Rich royal golden/sunset shimmer gradient filling depending on score range!
        const textGrad = ctx.createLinearGradient(0, -45, 0, 45);
        if (ref.multiplier >= 10.0) {
          // Legendary Fire/Ruby theme
          textGrad.addColorStop(0.0, '#fff1f2'); // ruby pink highlight
          textGrad.addColorStop(0.3, '#fda4af');
          textGrad.addColorStop(0.6, '#f43f5e'); // hot rose red
          textGrad.addColorStop(1.0, '#9f1239'); // deep maroon
        } else if (ref.multiplier >= 5.0) {
          // Epic Electric Purple theme
          textGrad.addColorStop(0.0, '#faf5ff');
          textGrad.addColorStop(0.3, '#d8b4fe');
          textGrad.addColorStop(0.6, '#a855f7'); // neon purple
          textGrad.addColorStop(1.0, '#581c87'); // shadow purple
        } else {
          // Classic Shiny Gold theme
          textGrad.addColorStop(0.0, '#fffbeb');
          textGrad.addColorStop(0.25, '#fef08a'); // sun gold yellow
          textGrad.addColorStop(0.6, '#f59e0b'); // amber gold
          textGrad.addColorStop(1.0, '#b45309'); // deep brass shading
        }

        // Apply drop shadow on the final overlay text
        ctx.shadowColor = 'rgba(0,0,0,0.38)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 5;

        ctx.fillStyle = textGrad;
        ctx.fillText(`x${ref.multiplier.toFixed(2)}`, 0, 0);
        ctx.restore();

        ctx.restore();
      }

      // Render custom alert float texts (Floating number animation)
      ref.floatTexts.forEach(ft => {
        ctx.save();
        ctx.translate(ft.x, ft.y + ref.cameraY);
        ctx.font = 'bold 20px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // clear solid white backing
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.strokeText(ft.text, 0, 0);

        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
      });

      ctx.restore(); // Restore layout viewport translations

      // Re-trigger loops next tick
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [gameState]);

  // =========================================================================
  // LOG CABIN (ACTIVE / SWINGING) DETAILED PROCEDURAL VECTOR DRAWING
  // =========================================================================
  const drawIllustrativeLogCabin = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    theme: typeof HOUSE_THEMES[0]
  ) => {
    ctx.save();

    // Draw subtle rounded-shoulder guidance zone overlay (Premium construction helper)
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x + width / 2, y + 10, width * 0.32, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    const cx = x + width / 2;
    const lx = x;
    const rx = x + width;

    // Slant coefficients for isometric representation
    const slant = 14;

    const yLeftTop = y + 22 - slant;
    const yCenterTop = y + 22;
    const yRightTop = y + 22 - slant;

    const yLeftBot = y + height - slant;
    const yCenterBot = y + height;
    const yRightBot = y + height - slant;

    // Draw 5 rows of 3D logs
    const logsCount = 5;
    const logH = (height - 22) / logsCount;

    for (let i = 0; i < logsCount; i++) {
      const offsetT = 22 + i * logH;
      const offsetB = 22 + (i + 1) * logH;

      const yLT = y + offsetT - slant;
      const yCT = y + offsetT;
      const yRT = y + offsetT - slant;

      const yLB = y + offsetB - slant;
      const yCB = y + offsetB;
      const yRB = y + offsetB - slant;

      // Left 3D side log panel
      ctx.fillStyle = theme.primary;
      ctx.beginPath();
      ctx.moveTo(lx + 8, yLT);
      ctx.lineTo(cx, yCT);
      ctx.lineTo(cx, yCB);
      ctx.lineTo(lx + 8, yLB);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Right 3D side log panel (Shadow Side)
      ctx.fillStyle = theme.secondary;
      ctx.beginPath();
      ctx.moveTo(cx, yCT);
      ctx.lineTo(rx - 8, yRT);
      ctx.lineTo(rx - 8, yRB);
      ctx.lineTo(cx, yCB);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fine organic wood grain lines running along log curves (4K realism)
      ctx.strokeStyle = 'rgba(40, 20, 10, 0.16)';
      ctx.lineWidth = 0.8;
      
      // Draw flowing texture lines on left side of logs
      ctx.beginPath();
      ctx.moveTo(lx + 8, yLT + logH * 0.35);
      ctx.bezierCurveTo(lx + 8 + (cx - lx) * 0.3, yLT + logH * 0.15, lx + 8 + (cx - lx) * 0.7, yCT + logH * 0.45, cx, yCT + logH * 0.3);
      ctx.stroke();

      // Dynamic organic wood knot detail in middle row
      if (i === 2) {
        ctx.fillStyle = 'rgba(40, 20, 10, 0.28)';
        ctx.beginPath();
        ctx.arc(lx + 8 + (cx - lx) * 0.45, yLT + logH * 0.55, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(40, 20, 10, 0.35)';
        ctx.beginPath();
        ctx.arc(lx + 8 + (cx - lx) * 0.45, yLT + logH * 0.55, 5.8, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(lx + 8, yLT + logH * 0.68);
        ctx.bezierCurveTo(lx + 8 + (cx - lx) * 0.35, yLT + logH * 0.85, lx + 8 + (cx - lx) * 0.65, yCT + logH * 0.55, cx, yCT + logH * 0.65);
        ctx.stroke();
      }

      // Draw flowing texture lines on right side of logs (shaded face)
      ctx.strokeStyle = 'rgba(20, 10, 5, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx, yCT + logH * 0.32);
      ctx.bezierCurveTo(cx + (rx - cx) * 0.35, yCT + logH * 0.18, cx + (rx - cx) * 0.65, yRT + logH * 0.42, rx - 8, yRT + logH * 0.28);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, yCT + logH * 0.68);
      ctx.bezierCurveTo(cx + (rx - cx) * 0.32, yCT + logH * 0.82, cx + (rx - cx) * 0.68, yRT + logH * 0.52, rx - 8, yRT + logH * 0.65);
      ctx.stroke();

      // Draw 3D Left logs joint ends
      ctx.fillStyle = theme.secondary;
      ctx.beginPath();
      ctx.ellipse(lx + 8, yLT + logH / 2, 7, logH / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inside rings (concentric growth cycles) on joint cross sections
      ctx.strokeStyle = 'rgba(40, 20, 10, 0.33)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(lx + 8, yLT + logH / 2, 5.2, logH * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(lx + 8, yLT + logH / 2, 3.2, logH * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = theme.primary;
      ctx.beginPath();
      ctx.ellipse(lx + 8, yLT + logH / 2, 1.5, logH * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw 3D Right logs joint ends
      ctx.fillStyle = theme.secondary;
      ctx.beginPath();
      ctx.ellipse(rx - 8, yRT + logH / 2, 7, logH / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inside rings (growth cycles) on right ends
      ctx.beginPath();
      ctx.ellipse(rx - 8, yRT + logH / 2, 5.2, logH * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rx - 8, yRT + logH / 2, 3.2, logH * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = theme.primary;
      ctx.beginPath();
      ctx.ellipse(rx - 8, yRT + logH / 2, 1.5, logH * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Centered window on the Left isometric face
    const winW = width * 0.18;
    const winH = height * 0.28;
    const winX = x + width * 0.25;
    const winY = y + height * 0.5;

    // Draw left-face isometric window casing
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(winX - winW, winY - winH - slant/4);
    ctx.lineTo(winX + winW, winY - winH + slant/4);
    ctx.lineTo(winX + winW, winY + winH + slant/4);
    ctx.lineTo(winX - winW, winY + winH - slant/4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Blue glass window pane
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(winX - winW + 3, winY - winH - slant/4 + 2);
    ctx.lineTo(winX + winW - 3, winY - winH + slant/4 + 2);
    ctx.lineTo(winX + winW - 3, winY + winH + slant/4 - 2);
    ctx.lineTo(winX - winW + 3, winY + winH - slant/4 - 2);
    ctx.closePath();
    ctx.fill();

    // Curtains inside window
    ctx.fillStyle = theme.curtain;
    ctx.beginPath();
    ctx.moveTo(winX - winW + 3, winY - winH - slant/4 + 2);
    ctx.lineTo(winX - winW + winW * 0.7, winY - winH + slant/4 * 0.7 + 2);
    ctx.quadraticCurveTo(winX - winW + 4, winY, winX - winW + 3, winY + winH - slant/4 - 2);
    ctx.closePath();
    ctx.fill();

    // Window cross Division lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(winX, winY - winH);
    ctx.lineTo(winX, winY + winH);
    ctx.moveTo(winX - winW, winY - slant/4);
    ctx.lineTo(winX + winW, winY + slant/4);
    ctx.stroke();

    // Beautiful Heavy Triangular Sloped Chalet 3D Roof
    const roofOverhang = 12;
    const rxCenter = cx;
    const ryCenter = y - 12; // Summit point

    // Left Roof Side (Light side)
    ctx.fillStyle = '#ef4444'; // Bright elegant red roof tiles
    ctx.beginPath();
    ctx.moveTo(lx - roofOverhang, y + 22 - slant + 4);
    ctx.lineTo(rxCenter, ryCenter);
    ctx.lineTo(rxCenter, ryCenter + 12);
    ctx.lineTo(lx, y + 22 - slant + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Right Roof Side (Shadow side)
    ctx.fillStyle = '#b91c1c'; // Shaded darker red
    ctx.beginPath();
    ctx.moveTo(rxCenter, ryCenter);
    ctx.lineTo(rx + roofOverhang, y + 22 - slant + 4);
    ctx.lineTo(rx, y + 22 - slant + 14);
    ctx.lineTo(rxCenter, ryCenter + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Overhanging eave board
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(lx - roofOverhang, y + 22 - slant + 4);
    ctx.lineTo(rxCenter, ryCenter);
    ctx.lineTo(rx + roofOverhang, y + 22 - slant + 4);
    ctx.lineTo(rx + roofOverhang, y + 22 - slant + 8);
    ctx.lineTo(rxCenter, ryCenter + 4);
    ctx.lineTo(lx - roofOverhang, y + 22 - slant + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  // =========================================================================
  // HEXAGONAL CABIN (STYLIZED DETAILED CHALET) VECTOR DRAWING
  // =========================================================================
  const drawIllustrativeHexCabin = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    theme: typeof HOUSE_THEMES[0]
  ) => {
    ctx.save();

    // Draw subtle rounded-shoulder guidance zone overlay (Premium construction helper)
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x + width / 2, y + 10, width * 0.32, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    const cx = x + width / 2;
    const lx = x + 10;
    const rx = x + width - 10;

    const slant = 14;

    const yLeftTop = y + 22 - slant;
    const yCenterTop = y + 22;
    const yRightTop = y + 22 - slant;

    const yLeftBot = y + height - slant;
    const yCenterBot = y + height;
    const yRightBot = y + height - slant;

    // Left Front Face Wall
    ctx.fillStyle = theme.primary;
    ctx.beginPath();
    ctx.moveTo(lx, yLeftTop);
    ctx.lineTo(cx, yCenterTop);
    ctx.lineTo(cx, yCenterBot);
    ctx.lineTo(lx, yLeftBot);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Wood fiber grains on Left Wall (4K cedar feel)
    ctx.strokeStyle = 'rgba(40, 20, 10, 0.08)';
    ctx.lineWidth = 0.8;
    for (let offset = 4; offset < cx - lx; offset += 15) {
      ctx.beginPath();
      ctx.moveTo(lx + offset, yLeftTop + offset * (slant / (cx - lx)));
      ctx.lineTo(lx + offset, yLeftBot + offset * (slant / (cx - lx)));
      ctx.stroke();
    }

    // Right Front Face Wall (Shadow Side)
    ctx.fillStyle = theme.secondary;
    ctx.beginPath();
    ctx.moveTo(cx, yCenterTop);
    ctx.lineTo(rx, yRightTop);
    ctx.lineTo(rx, yRightBot);
    ctx.lineTo(cx, yCenterBot);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wood fiber grains on Right Wall (shaded side)
    ctx.strokeStyle = 'rgba(20, 10, 5, 0.12)';
    ctx.lineWidth = 0.8;
    for (let offset = 4; offset < rx - cx; offset += 15) {
      ctx.beginPath();
      ctx.moveTo(cx + offset, yCenterTop - offset * (slant / (rx - cx)));
      ctx.lineTo(cx + offset, yCenterBot - offset * (slant / (rx - cx)));
      ctx.stroke();
    }

    // Siding lines following 3D slant
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1.5;
    const leftGap = (cx - lx) / 3;
    for (let i = 1; i < 3; i++) {
      const sx = lx + i * leftGap;
      const syTop = yLeftTop + i * (slant / 3);
      const syBot = yLeftBot + i * (slant / 3);
      ctx.beginPath();
      ctx.moveTo(sx, syTop);
      ctx.lineTo(sx, syBot);
      ctx.stroke();
    }

    const rightGap = (rx - cx) / 3;
    for (let i = 1; i < 3; i++) {
      const sx = cx + i * rightGap;
      const syTop = yCenterTop - i * (slant / 3);
      const syBot = yCenterBot - i * (slant / 3);
      ctx.beginPath();
      ctx.moveTo(sx, syTop);
      ctx.lineTo(sx, syBot);
      ctx.stroke();
    }

    // Circular window on the Left facet wall
    const winCx = lx + (cx - lx) * 0.45;
    const winCy = yLeftTop + (yLeftBot - yLeftTop) * 0.42;
    const wr = height * 0.16;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(winCx, winCy, wr + 3, wr, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.stroke();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.ellipse(winCx, winCy, wr, wr - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Division cross
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(winCx, winCy - wr + 2);
    ctx.lineTo(winCx, winCy + wr - 2);
    ctx.moveTo(winCx - wr + 2, winCy);
    ctx.lineTo(winCx + wr - 2, winCy);
    ctx.stroke();

    // 3D Door sitting on Right facet wall
    const doorX1 = cx + (rx - cx) * 0.25;
    const doorX2 = cx + (rx - cx) * 0.75;
    const dW = doorX2 - doorX1;
    const dH = height * 0.42;

    const doorY_LT = yCenterTop + (doorX1 - cx) * (-slant / (rx - cx));
    const doorY_RT = yCenterTop + (doorX2 - cx) * (-slant / (rx - cx));
    const doorY_LB = yCenterBot;
    const doorY_RB = yRightBot;

    // Door outer casing frame
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(doorX1 - 2, doorY_LT + (height - 35) - dH - 3);
    ctx.lineTo(doorX2 + 2, doorY_RT + (height - 35) - dH - 3);
    ctx.lineTo(doorX2 + 2, doorY_RB);
    ctx.lineTo(doorX1 - 2, doorY_LB);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Door sheet
    ctx.fillStyle = theme.door;
    ctx.beginPath();
    ctx.moveTo(doorX1, doorY_LT + (height - 35) - dH);
    ctx.lineTo(doorX2, doorY_RT + (height - 35) - dH);
    ctx.lineTo(doorX2, doorY_RB - 1);
    ctx.lineTo(doorX1, doorY_LB - 1);
    ctx.closePath();
    ctx.fill();

    // Glass panel on door top
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(doorX1 + 3, doorY_LT + (height - 35) - dH + 3);
    ctx.lineTo(doorX2 - 3, doorY_RT + (height - 35) - dH + 3);
    ctx.lineTo(doorX2 - 3, doorY_RT + (height - 35) - dH + dH * 0.45);
    ctx.lineTo(doorX1 + 3, doorY_LT + (height - 35) - dH + dH * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Gold doorknob handle dot
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(doorX2 - 4, doorY_RT + (height - 35) - dH + dH * 0.65, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.stroke();

    // Beautiful Hexagonal Cone-Style Dome 3D Roof
    const roofOverhang = 10;
    const rxCenter = cx;
    const ryCenter = y - 15; // Summit peak spire

    // Left face of pagoda roof
    ctx.fillStyle = '#d97706'; // Warm cedar golden tile
    ctx.beginPath();
    ctx.moveTo(lx - roofOverhang, y + 22 - slant + 4);
    ctx.lineTo(rxCenter, ryCenter);
    ctx.lineTo(rxCenter, ryCenter + 12);
    ctx.lineTo(lx, y + 22 - slant + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Right face of pagoda roof
    ctx.fillStyle = '#78350f'; // Shaded cedar
    ctx.beginPath();
    ctx.moveTo(rxCenter, ryCenter);
    ctx.lineTo(rx + roofOverhang, y + 22 - slant + 4);
    ctx.lineTo(rx, y + 22 - slant + 14);
    ctx.lineTo(rxCenter, ryCenter + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Decorative roof spire pole on Peak
    ctx.fillStyle = theme.secondary;
    ctx.fillRect(cx - 3, ryCenter - 10, 6, 11);
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 3, ryCenter - 10, 6, 11);

    ctx.beginPath();
    ctx.moveTo(cx - 6, ryCenter - 10);
    ctx.lineTo(cx, ryCenter - 22);
    ctx.lineTo(cx + 6, ryCenter - 10);
    ctx.closePath();
    ctx.fillStyle = '#facc15'; // Golden cap
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  // Click handle logic wrapper
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return; // ignore buttons clicks

    if (gameState === 'PLAYING') {
      triggerDrop();
    }
  };

  const activeTheme = GAME_THEMES.find(t => t.id === activeThemeId) || GAME_THEMES[0];

  return (
    <div
      id="game-root-viewport"
      ref={containerRef}
      className="absolute inset-0 select-none bg-slate-950 font-sans flex flex-col justify-between items-center overflow-hidden"
    >
      {/* 1. TOP PREMIUM FLOATING BALANCE HEADERS */}
      <div id="hud-top-pills" className="absolute top-3 left-3 right-3 z-20 flex justify-between items-center select-none pointer-events-none gap-2">
        {/* Balance chip - Premium golden styling with subtle gold border */}
        <div className="flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md border border-amber-500/30 px-3 py-1.5 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.5)] pointer-events-auto transition-transform hover:scale-102">
          <div className="w-4 h-4 rounded-full bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 flex items-center justify-center shadow-inner">
            <Coins className="w-2.5 h-2.5 text-slate-950 stroke-[2.5]" />
          </div>
          <span className="font-mono text-[9px] text-amber-400/80 font-bold uppercase tracking-wider hidden xs:inline">Balance:</span>
          <span id="player-balance-text" className="font-mono font-black text-amber-300 text-xs shadow-sm bg-black/40 px-1.5 py-0.5 rounded">₹{balance}</span>
          {balance <= 0 && (
            <button
              id="hud-recharge-btn"
              onClick={(e) => { e.stopPropagation(); handleRefillBalance(); }}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase cursor-pointer transition-all active:scale-95 animate-pulse select-none pointer-events-auto border-t border-white/25 ml-1"
            >
              Refill
            </button>
          )}
        </div>

        {/* Real-time Game Round ID with live indicator dot */}
        <div className="flex items-center gap-2 bg-slate-950/85 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.5)] pointer-events-auto">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
          </span>
          <span className="font-mono text-[9px] text-slate-400 font-extrabold tracking-wider">{roundId || '#TS-START'}</span>
        </div>

        {/* Current Bet tracker - Clean compact premium badge */}
        <div className="flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.5)]">
          <span className="font-mono text-[9px] text-slate-400 font-bold uppercase tracking-wider hidden xs:inline">Bet:</span>
          <span id="player-bet-text" className="font-mono font-black text-white text-xs bg-slate-900/90 px-2 py-0.5 rounded border border-slate-800">
            ₹{currentBet}
          </span>
        </div>
      </div>

      {/* 2. PLAYING GAME RENDERING AREA */}
      <div
        id="canvas-box-wrapper"
        onClick={handleStageClick}
        className="relative w-full flex-1 min-h-0 overflow-hidden cursor-pointer"
      >
        <canvas
          id="brick-stack-canvas"
          ref={canvasRef}
          width={canvasSize.width * (typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 2.5) : 2.5)}
          height={canvasSize.height * (typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 2.5) : 2.5)}
          className="absolute inset-0 w-full h-full bg-sky-300 pointer-events-none"
        />

        {/* Custom Premium Toast Alert Banner */}
        {toastMessage && (
          <div className="absolute top-16 left-4 right-4 z-40 bg-rose-950/95 border-2 border-rose-505 rounded-xl p-3 shadow-2xl flex items-center gap-2.5 animate-fade-in pointer-events-auto">
            <AlertTriangle className="w-5 h-5 text-rose-450 animate-bounce flex-shrink-0" />
            <span className="font-sans font-black text-[11px] sm:text-xs text-white uppercase tracking-wider leading-none">
              {toastMessage}
            </span>
          </div>
        )}

        {/* Permanent three-dot menu trigger at top right */}
        <div className="absolute top-16 right-3 z-30 pointer-events-auto">
          <button
            id="btn-three-dots-menu"
            title="Menu & Settings"
            onClick={(e) => { e.stopPropagation(); sound.playClick(); setShowSettingsMenu(!showSettingsMenu); }}
            className="p-1.5 bg-slate-950/80 hover:bg-slate-950 border border-slate-800/80 hover:border-slate-700 hover:scale-105 active:scale-95 text-slate-200 rounded-full backdrop-blur-md shadow-lg transition-all cursor-pointer flex items-center justify-center"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Three-Dot Dropdown Panel */}
        {showSettingsMenu && (
          <div className="absolute top-24 right-3 z-40 w-48 bg-slate-950/95 border border-slate-800/90 rounded-2xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.8)] backdrop-blur-lg flex flex-col gap-2 animate-scale-up-pop pointer-events-auto text-left">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5 mb-1">
              <span className="font-sans text-[10px] font-black text-slate-400 tracking-wider uppercase">Menu</span>
              <button 
                onClick={(e) => { e.stopPropagation(); sound.playClick(); setShowSettingsMenu(false); }}
                className="text-slate-500 hover:text-slate-350 transition-colors p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            
            {/* Game Sound button option */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleMuteToggle();
              }}
              className="w-full flex items-center justify-between px-2 py-1.5 hover:bg-slate-900 rounded-lg text-[11px] font-semibold text-slate-200 transition-all cursor-pointer text-left"
            >
              <span className="flex items-center gap-1.5">
                {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-500" />}
                <span>Game Mute</span>
              </span>
              <span className="font-mono text-[9px] uppercase font-bold text-slate-400">
                {isMuted ? "Muted" : "On"}
              </span>
            </button>

            {/* How To Play Option */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setShowHowTo(true);
                setShowSettingsMenu(false);
              }}
              className="w-full flex items-center gap-1.5 px-2 py-1.5 hover:bg-slate-900 rounded-lg text-[11px] font-semibold text-slate-200 transition-all cursor-pointer text-left"
            >
              <CircleHelp className="w-3.5 h-3.5 text-amber-500" />
              <span>How To Play</span>
            </button>

            {/* Developer Help contact option */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setShowHelpModal(true);
                setShowSettingsMenu(false);
              }}
              className="w-full flex items-center gap-1.5 px-2 py-1.5 hover:bg-slate-900 rounded-lg text-[11px] font-semibold text-slate-200 transition-all cursor-pointer text-left"
            >
              <Mail className="w-3.5 h-3.5 text-blue-405" />
              <span>Developer Help</span>
            </button>

            {/* Admin Panel Option */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setShowAdminPanel(true);
                setShowSettingsMenu(false);
              }}
              className="w-full flex items-center justify-between px-2 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 rounded-lg text-[11px] font-bold text-amber-300 border border-amber-500/20 transition-all cursor-pointer text-left"
            >
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
                <span>Admin Panel 🛠️</span>
              </span>
              <span className="font-mono text-[9px] uppercase font-bold text-amber-400 bg-amber-500/10 px-1 py-0.2 rounded">
                {winRate}%
              </span>
            </button>

            {/* Privacy Policy Option */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setShowPrivacyModal(true);
                setShowSettingsMenu(false);
              }}
              className="w-full flex items-center gap-1.5 px-2 py-1.5 hover:bg-slate-900 rounded-lg text-[11px] font-semibold text-slate-200 transition-all cursor-pointer text-left"
            >
              <Shield className="w-3.5 h-3.5 text-indigo-400" />
              <span>Privacy Policy</span>
            </button>

            {/* Official Rights Label */}
            <div className="border-t border-slate-800/80 pt-1.5 text-[8px] text-slate-500 font-medium text-center leading-normal">
              Developed by <strong className="text-slate-350">Prime Khatab</strong>
              <br />
              Rights Reserved © 2026
            </div>
          </div>
        )}

        {/* ==========================================================
           4. VISUAL NON-BLOCKING CANVAS FLOATING STATUS BANNERS 
           (Replaced opaque overlays so the action is always 100% visible!)
           ========================================================== */}
        {gameState === 'START' && (
          <div className="absolute top-16 left-3 right-16 z-20 bg-slate-950/85 border border-slate-800/80 rounded-xl p-2.5 shadow-xl flex flex-col text-left pointer-events-none animate-fade-in select-none">
            <h2 className="font-sans text-xs sm:text-sm font-black text-amber-400 uppercase tracking-wider leading-none">
              TOWER RUSH
            </h2>
            <p className="font-sans text-[9px] text-slate-300 mt-0.5 leading-none">
              Arrange your bet below and tap <strong className="text-amber-400">START</strong>!
            </p>
          </div>
        )}

        {transientLoss && (
          <div className="absolute inset-x-0 bottom-44 top-20 z-30 flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-[240px] bg-slate-950/20 backdrop-blur-md border border-rose-500/25 rounded-2xl p-4 text-center flex flex-col items-center animate-scale-up-pop relative pointer-events-auto shadow-none">
              <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-rose-400 font-extrabold mb-1">
                TOWER COLLAPSED
              </span>
              <h2 className="font-sans text-lg font-black text-white tracking-tight uppercase leading-none mb-2">
                YOU LOST
              </h2>

              {/* Ultra compact list */}
              <div className="w-full flex justify-between items-center text-[11px] text-slate-300 my-2 px-1">
                <span>Crash Point</span>
                <span className="font-mono font-bold text-rose-450">x{transientLoss.multiplier.toFixed(2)}</span>
              </div>
              <div className="w-full flex justify-between items-center text-[11px] text-slate-300 mb-3 px-1">
                <span>Bet Lost</span>
                <span className="font-mono font-bold text-rose-500">-₹{transientLoss.lost}</span>
              </div>

              <p className="text-[9px] text-rose-400/80 font-bold leading-none animate-pulse">
                Preparing next round...
              </p>
            </div>
          </div>
        )}

        {transientCashout && (
          <div className="absolute inset-x-0 bottom-48 top-24 z-30 flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-[250px] bg-slate-950/20 backdrop-blur-md border border-emerald-500/25 rounded-2xl p-4 text-center flex flex-col items-center animate-scale-up-pop relative pointer-events-auto shadow-none">
              <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-emerald-400 font-extrabold mb-1">
                CASHOUT SECURED!
              </span>
              <h2 className="font-sans text-base font-black text-white tracking-tight uppercase leading-none mb-3">
                WINS CASHED OUT
              </h2>

              <div className="w-full bg-slate-950/10 border border-emerald-500/15 rounded-xl p-2.5 flex flex-col gap-1.5 shadow-inner">
                <div className="flex justify-between items-center text-[11px] text-slate-300">
                  <span className="font-bold">Multiplier</span>
                  <span className="font-mono font-black text-emerald-400 bg-slate-950/20 px-2 py-0.5 rounded border border-emerald-500/15">
                    x{transientCashout.multiplier.toFixed(2)}
                  </span>
                </div>
                <div className="h-[1px] bg-emerald-500/10 w-full" />
                <div className="flex justify-between items-center text-[11px] text-slate-300">
                  <span className="font-bold">Net Winnings</span>
                  <span className="font-mono font-black text-emerald-300 text-xs text-shadow-sm">
                    +₹{transientCashout.win.toFixed(2)}
                  </span>
                </div>
              </div>

              <p className="text-[9px] text-emerald-400/80 font-bold mt-3 leading-none animate-pulse">
                Earnings Secured • Place your next bet!
              </p>
            </div>
          </div>
        )}

        {/* Toggleable How-to play Dialog modal */}
        {showHowTo && (
          <div
            id="modal-howto"
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 flex items-center justify-center p-3 bg-slate-950/90 z-40 animate-fade-in select-none pointer-events-auto cursor-auto"
          >
            <div className="w-full max-w-sm bg-slate-900 border border-slate-800/75 rounded-xl p-4 flex flex-col max-h-[92%] overflow-y-auto shadow-2xl">
              <div className="flex items-center gap-2 text-amber-400 mb-2.5 pb-1.5 border-b border-slate-800">
                <Info className="w-4.5 h-4.5" />
                <h3 className="font-sans font-semibold text-sm uppercase tracking-wider text-white flex-1">How to Play</h3>
              </div>

              <div className="flex flex-col gap-3 text-[11px] text-slate-300 leading-relaxed font-sans mb-4">
                <div className="flex gap-2.5">
                  <span className="text-sm">🏗️</span>
                  <p>
                    A cute cottage cabin part sways back and forth from the crane rope. Press <strong>SPACEBAR</strong> or tap <strong>BUILD</strong> to drop it.
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <span className="text-sm">🏅</span>
                  <p>
                    Each successful stack increases your <strong>WIN MULTIPLIER</strong>. Perfect alignments yield a massive +0.50x bonus!
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <span className="text-sm">💎</span>
                  <p>
                    Imperfect placements will slice the cabin width off. Slices fall off, making subsequent stacks narrower and harder!
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <span className="text-sm">💰</span>
                  <p>
                    Tap <strong>CASHOUT</strong> at any time to secure your bet multiplier and bank your accumulated cash winnings safely!
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <span className="text-sm">🚫</span>
                  <p>
                    If the cabin slips off and causes a complete miss, the tower crashes! Multiplier drops to 0 and you lose your bet!
                  </p>
                </div>
              </div>

              <button
                 id="btn-close-howto"
                 onClick={(e) => { e.stopPropagation(); setShowHowTo(false); }}
                 className="bg-slate-800 hover:bg-slate-700 text-white font-sans font-bold py-2 rounded-lg border border-slate-700/80 transition-all cursor-pointer w-full text-center text-xs"
              >
                Back to Game
              </button>
            </div>
          </div>
        )}

        {/* Privacy Policy Modal */}
        {showPrivacyModal && (
          <div
            id="modal-privacy"
            onClick={(e) => { e.stopPropagation(); }}
            className="absolute inset-0 flex items-center justify-center p-3 bg-slate-950/90 z-40 animate-fade-in select-none pointer-events-auto cursor-auto"
          >
            <div className="w-full max-w-sm bg-slate-900 border border-slate-800/75 rounded-2xl p-4 flex flex-col max-h-[92%] overflow-y-auto shadow-2xl">
              <div className="flex items-center gap-2 text-indigo-400 mb-3 pb-2 border-b border-slate-800/60">
                <Shield className="w-4 h-4 text-indigo-400" />
                <h3 className="font-sans font-semibold text-xs uppercase tracking-wider text-white flex-1 text-left">Privacy Policy</h3>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowPrivacyModal(false); }}
                  className="text-slate-500 hover:text-slate-300 transition-colors p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-col gap-3 text-[11px] text-slate-300 leading-relaxed font-sans mb-4 text-left">
                <p>
                  <strong className="text-white">Official Developer Rights:</strong>
                  <br />
                  This web game is created and owned by <strong className="text-amber-400 font-bold">prime khatab</strong>. All layout configurations, animation modules, sound triggers, and source assets are protected under standard licenses.
                </p>
                <p>
                  <strong className="text-white">No Tracking &amp; Fair Play:</strong>
                  <br />
                  We are deeply committed to player privacy. Your wallets, coin balances, scores, and active configs are processed strictly in state cache and local storage. We do not transmit or expose your stats to any server.
                </p>
                <p>
                  <strong className="text-white">Deterministic Safe Math:</strong>
                  <br />
                  Our game employs transparent multiplier computations and physics calculations ensuring an authentic, unmanipulated simulation of every cottage stack drop.
                </p>
              </div>

              <button
                id="btn-close-privacy"
                onClick={(e) => { e.stopPropagation(); setShowPrivacyModal(false); }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-sans font-bold py-2 rounded-lg border border-indigo-400/20 active:scale-95 transition-all cursor-pointer w-full text-center text-xs"
              >
                Accept & Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Developer Support & Help Modal */}
        {showHelpModal && (
          <div
            id="modal-help"
            onClick={(e) => { e.stopPropagation(); }}
            className="absolute inset-0 flex items-center justify-center p-3 bg-slate-950/90 z-40 animate-fade-in select-none pointer-events-auto cursor-auto"
          >
            <div className="w-full max-w-sm bg-slate-900 border border-slate-800/75 rounded-2xl p-4 flex flex-col max-h-[92%] overflow-y-auto shadow-2xl">
              <div className="flex items-center gap-2 text-blue-400 mb-3 pb-2 border-b border-slate-800/60">
                <User className="w-4 h-4 text-blue-400" />
                <h3 className="font-sans font-semibold text-xs uppercase tracking-wider text-white flex-1 text-left">Game Support</h3>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowHelpModal(false); }}
                  className="text-slate-500 hover:text-slate-300 transition-colors p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-col gap-4 text-center py-2">
                <div className="mx-auto w-10 h-10 rounded-full bg-slate-800/80 border border-blue-500/20 flex items-center justify-center text-lg shadow-inner">
                  🤝
                </div>
                <div>
                  <span className="font-mono text-[8px] uppercase tracking-[0.25em] text-slate-400 font-extrabold block mb-0.5">Created & Owned By</span>
                  <p className="font-sans text-sm font-black text-white">prime khatab</p>
                  <p className="font-mono text-[9px] text-slate-500 mt-0.5">Game Developer / Official Rights Owner</p>
                </div>

                <div className="bg-slate-950/40 border border-slate-850/80 rounded-xl p-3 text-left">
                  <span className="font-mono text-[8px] uppercase tracking-[0.25em] text-blue-400 font-extrabold block mb-1 flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Get Official Help
                  </span>
                  <p className="text-[10.5px] text-slate-300 leading-normal mb-1.5">
                    For game complaints, errors, reports, or rights issues, please reach the developer directly:
                  </p>
                  <p className="text-[11px] font-mono font-bold text-blue-350 bg-slate-950/60 p-1.5 rounded border border-blue-500/10 text-center select-all hover:underline cursor-pointer">
                    mrkhatab112@gmail.com
                  </p>
                </div>
              </div>

              <button
                id="btn-close-help"
                onClick={(e) => { e.stopPropagation(); setShowHelpModal(false); }}
                className="bg-blue-600 hover:bg-blue-500 text-white font-sans font-bold py-2 rounded-lg border border-blue-400/20 active:scale-95 transition-all cursor-pointer w-full text-center text-xs mt-3"
              >
                Close Support
              </button>
            </div>
          </div>
        )}

        {/* Floating Admin Panel button on main viewport */}
        {(gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'CASHOUT_SCREEN') && (
          <button
            id="floating-admin-shortcut"
            onClick={(e) => { e.stopPropagation(); sound.playClick(); setShowAdminPanel(true); }}
            className="absolute bottom-3 left-3 z-30 flex items-center gap-1.5 px-3 py-1.5 bg-slate-950/85 hover:bg-slate-950 hover:scale-105 active:scale-95 border border-amber-500/40 text-amber-400 rounded-full font-mono text-[9px] font-black uppercase tracking-wider shadow-lg hover:border-amber-400 cursor-pointer pointer-events-auto transition-all"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping flex-shrink-0" />
            <span>Admin Control 🛠️ ({winRate}%)</span>
          </button>
        )}

        {/* Toggleable Admin Panel Dialog modal */}
        {showAdminPanel && (
          <div
            id="modal-admin-panel"
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 flex items-center justify-center p-3 bg-slate-950/95 z-50 animate-fade-in select-none pointer-events-auto cursor-auto"
          >
            <div className="w-full max-w-sm bg-slate-900 border border-amber-500/30 rounded-2xl p-4 flex flex-col max-h-[92%] overflow-y-auto shadow-[0_15px_40px_rgba(245,158,11,0.15)] dropdown-custom-scrollbar">
              <div className="flex items-center gap-2 text-amber-400 mb-3 pb-2 border-b border-slate-800">
                <span className="text-sm">🛠️</span>
                <h3 className="font-sans font-black text-xs uppercase tracking-wider text-white flex-1 text-left">
                  Admin Control Panel
                </h3>
                <button
                  onClick={(e) => { e.stopPropagation(); sound.playClick(); setShowAdminPanel(false); }}
                  className="text-slate-500 hover:text-slate-355 transition-colors p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
               </div>

              {/* Description */}
              <div className="text-[10.5px] text-slate-300 leading-normal mb-3 font-sans text-left bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
                Configure the tower alignment mechanics. Higher win rate adds <strong className="text-amber-450 font-extrabold">magnetic assist forces</strong> and broader landing targets to guarantee a perfect stack!
              </div>

              {/* WIN RATE SELECTOR OPTIONS */}
              <div className="flex flex-col gap-1.5 mb-3">
                <span className="font-sans text-[9px] font-extrabold text-slate-400 tracking-wider uppercase pl-0.5 text-left">
                  Set Winning Rate
                </span>
                
                <div className="grid grid-cols-2 gap-2">
                  {[10, 20, 50, 100].map((rateValue) => {
                    const isActive = winRate === rateValue;
                    let desc = '';
                    let badge = '';
                    if (rateValue === 10) { badge = '🔋 HARD'; desc = '0% assistance'; }
                    if (rateValue === 20) { badge = '⚡ TOUGH'; desc = '15% assist strength'; }
                    if (rateValue === 50) { badge = '⭐ NORMAL'; desc = '45% assist strength'; }
                    if (rateValue === 100) { badge = '🚀 GOD MODE'; desc = '100% Auto-Align'; }

                    return (
                      <button
                        key={rateValue}
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playClick();
                          setWinRate(rateValue);
                          localStorage.setItem('tower_stack_winrate', rateValue.toString());
                          
                          // Show sparkling text
                          stateRef.current.floatTexts.push({
                            id: Math.random().toString(),
                            x: DESIGN_WIDTH / 2,
                            y: DESIGN_HEIGHT / 2 - 80,
                            text: `WINRATE SET TO ${rateValue}%!`,
                            color: '#fbbf24',
                            life: 80,
                          });
                        }}
                        className={`p-2 rounded-xl border flex flex-col text-left transition-all duration-150 cursor-pointer ${
                          isActive
                            ? 'bg-amber-500/10 border-amber-500 text-amber-100 shadow-[inset_0_1px_3px_rgba(245,158,11,0.15)]'
                            : 'bg-slate-950/40 border-slate-850 hover:bg-slate-950/80 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-black">{rateValue}%</span>
                          <span className={`text-[7px] px-1 py-0.2 rounded font-black ${
                            isActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-850 text-slate-500'
                          }`}>
                            {badge}
                          </span>
                        </div>
                        <span className="text-[8px] text-slate-450 mt-1 leading-none">{desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Slider for precision custom tuning */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850 flex flex-col gap-2 mb-3 text-left">
                <div className="flex justify-between items-center">
                  <span className="font-sans text-[9px] font-extrabold text-slate-400 tracking-wider uppercase">
                    Custom Tuning Slider
                  </span>
                  <span className="font-mono text-xs font-black text-amber-450">
                    {winRate}%
                  </span>
                </div>
                
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={winRate}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setWinRate(val);
                    localStorage.setItem('tower_stack_winrate', val.toString());
                  }}
                  className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />

                <div className="flex justify-between text-[7px] font-mono text-slate-500">
                  <span>10% (RAW)</span>
                  <span>50% (BALANCED)</span>
                  <span>100% (GOD)</span>
                </div>
              </div>

              {/* TEST UTILITIES CHEAT SHEET */}
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850 flex flex-col gap-2 mb-3.5 text-left">
                <span className="font-sans text-[9px] font-extrabold text-slate-400 tracking-wider uppercase">
                  Admin Debug Utilities
                </span>

                <div className="flex gap-2">
                  {/* Add balance button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.playCombo(4);
                      const extra = 2000;
                      setBalance(prev => {
                        const next = prev + extra;
                        localStorage.setItem('tower_stack_balance', next.toString());
                        return next;
                      });
                      stateRef.current.floatTexts.push({
                        id: Math.random().toString(),
                        x: DESIGN_WIDTH / 2,
                        y: DESIGN_HEIGHT / 2 - 120,
                        text: `+₹${extra} DEMO CASH!`,
                        color: '#10b981',
                        life: 90,
                      });
                    }}
                    className="flex-1 bg-slate-800 hover:bg-slate-750 border border-slate-700/60 rounded-lg p-1.5 font-sans font-bold text-[9px] text-emerald-400 text-center cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1"
                  >
                    💰 Add ₹2,000 Coins
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.playClick();
                      setBalance(0);
                      localStorage.setItem('tower_stack_balance', '0');
                      stateRef.current.floatTexts.push({
                        id: Math.random().toString(),
                        x: DESIGN_WIDTH / 2,
                        y: DESIGN_HEIGHT / 2 - 120,
                        text: 'BALANCE WIPED!',
                        color: '#f43f5e',
                        life: 80,
                      });
                    }}
                    className="flex-shrink-0 bg-rose-950/40 hover:bg-rose-950/60 border border-rose-900/40 rounded-lg px-2 font-sans font-bold text-[9px] text-rose-400 text-center cursor-pointer transition-all active:scale-95 flex items-center justify-center"
                  >
                    Reset
                  </button>
                </div>
                
                {/* Active settings indicators */}
                <div className="flex flex-col gap-1 pt-1.5 text-[8.5px] text-slate-450 border-t border-slate-850 font-sans mt-0.5">
                  <div className="flex justify-between">
                    <span>Magnetic Snapping Forces:</span>
                    <strong className={winRate >= 50 ? 'text-emerald-400 font-extrabold' : 'text-amber-450 font-extrabold'}>
                      {winRate === 10 ? 'OFF (Manual)' : winRate === 100 ? '100% PERFECT SNAP' : `${winRate}% Magnetism`}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Cushion Landing Sweet-Spot:</span>
                    <strong className="text-white font-extrabold">
                      {winRate === 10 ? 'Extreme Narrow (12%)' : winRate === 20 ? 'Tough Shoulder (22%)' : winRate === 50 ? 'Balanced Comfort (35%)' : 'Infinite (98% Area)'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <button
                id="btn-close-admin"
                onClick={(e) => { e.stopPropagation(); sound.playClick(); setShowAdminPanel(false); }}
                className="bg-amber-500 hover:bg-amber-450 text-slate-950 font-sans font-black py-2 rounded-xl border border-yellow-300 transition-all cursor-pointer w-full text-center text-xs"
              >
                Save Config & Resume Play
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
         3. HUGE CUSTOM DOCKABLE BOTTOM ACTION BAR (Exact replica of Tower Stacker screenshot!)
         ========================================================================= */}
      <div
        id="hazard-footer-actionbar"
        className="w-full bg-slate-950 flex flex-col z-20 shadow-2xl relative border-t border-slate-800/80"
      >
        {/* Black & Yellow Hazard Stripes top border row */}
        <div
          className="w-full h-1 border-b border-black"
          style={{
            backgroundImage: 'repeating-linear-gradient(45deg, #facc15 0px, #facc15 10px, #000000 10px, #000000 20px)',
          }}
        />

        {/* Console Container */}
        <div className="w-full bg-slate-900/95 backdrop-blur-md px-3.5 py-4 flex flex-col gap-3">
          {/* LOBBY / SETUP / MENU BET CONTROLS */}
          {(gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'CASHOUT_SCREEN') && (
            <div className="w-full flex flex-col gap-3 md:flex-row md:items-center justify-between">
              {/* BET MODIFIER COMPONENT (Plus Minus and Shortcuts) */}
              <div className="flex flex-col gap-1.5 flex-1 max-w-md">
                <span className="text-slate-450 text-[10px] font-black uppercase tracking-widest font-mono pl-0.5 text-left flex items-center gap-1.5 text-slate-450">
                  <Coins className="w-3.5 h-3.5 text-amber-400" /> Bet Amount (₹)
                </span>
                
                <div className="flex items-center gap-2">
                  {/* Minus Button */}
                  <button
                    id="bet-minus-btn-footer"
                    disabled={currentBet <= 10}
                    onClick={() => {
                      sound.playClick();
                      setCurrentBet(prev => Math.max(10, prev - 10));
                    }}
                    className="w-12 h-12 flex items-center justify-center bg-slate-800 hover:bg-slate-705 disabled:opacity-30 text-white font-extrabold text-xl rounded-xl border border-slate-700/60 shadow-md transform active:scale-95 transition-all cursor-pointer select-none"
                  >
                    <Minus className="w-4 h-4 stroke-[3]" />
                  </button>

                  {/* Bet Value Display Card */}
                  <div className="flex-1 h-12 bg-slate-950 border border-slate-850 rounded-xl flex flex-col justify-center items-center shadow-inner px-2">
                    <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest leading-none">BET VALUE</span>
                    <span className="text-base font-black text-amber-400 tracking-tight mt-1 leading-none">
                      ₹{currentBet}
                    </span>
                  </div>

                  {/* Plus Button */}
                  <button
                    id="bet-plus-btn-footer"
                    disabled={currentBet >= 1000}
                    onClick={() => {
                      sound.playClick();
                      setCurrentBet(prev => Math.min(1000, prev + 10));
                    }}
                    className="w-12 h-12 flex items-center justify-center bg-slate-800 hover:bg-slate-705 disabled:opacity-30 text-white font-extrabold text-xl rounded-xl border border-slate-700/60 shadow-md transform active:scale-95 transition-all cursor-pointer select-none"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                  </button>

                  {/* Multiplier Shortcuts */}
                  <div className="flex gap-1">
                    <button
                      id="bet-half-btn-footer"
                      disabled={currentBet <= 10}
                      onClick={() => {
                        sound.playClick();
                        setCurrentBet(prev => Math.max(10, Math.floor(prev / 2)));
                      }}
                      className="h-12 px-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold font-mono text-[10px] flex items-center justify-center rounded-xl border border-slate-700/50 shadow-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                    >
                      1/2
                    </button>
                    <button
                      id="bet-2x-btn-footer"
                      disabled={currentBet >= 1000}
                      onClick={() => {
                        sound.playClick();
                        setCurrentBet(prev => Math.min(1000, prev * 2));
                      }}
                      className="h-12 px-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold font-mono text-[10px] flex items-center justify-center rounded-xl border border-slate-700/50 shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      2X
                    </button>
                    <button
                      id="bet-allin-btn-footer"
                      onClick={() => {
                        sound.playClick();
                        setCurrentBet(balance > 0 ? balance : 1000);
                      }}
                      className="h-12 px-2.5 bg-slate-800/80 hover:bg-slate-750 text-amber-400 font-black font-mono text-[9px] flex items-center justify-center rounded-xl border border-slate-700/50 shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      ALL IN
                    </button>
                  </div>
                </div>
              </div>

              {/* LOBBY START BUTTONS */}
              {(gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'CASHOUT_SCREEN') && (
                <div className="flex-1 flex flex-col justify-end w-full">
                  <button
                    id="btn-play-game-footer-build"
                    onClick={startGame}
                    className="w-full h-16 sm:h-18 rounded-2xl border-2 border-yellow-300 bg-gradient-to-b from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-sans font-black text-sm sm:text-base uppercase tracking-widest cursor-pointer shadow-lg shadow-amber-500/20 flex flex-col justify-center items-center transition-all duration-150 relative overflow-hidden group active:scale-95 select-none"
                  >
                    {/* Diagonal caution stripes top bar with animation */}
                    <div
                      className="absolute top-0 left-0 right-0 h-1.5 opacity-40 pointer-events-none animate-stripes"
                      style={{
                        backgroundImage: 'repeating-linear-gradient(45deg, #000 0px, #000 6px, #fff 6px, #fff 12px)',
                      }}
                    />
                    
                    <span className="font-sans font-black tracking-widest text-slate-950 mt-1 drop-shadow-sm group-hover:scale-105 transition-transform duration-100 uppercase">
                      BUILD
                    </span>
                    
                    {/* Diagonal caution stripes bottom bar with animation */}
                    <div
                      className="absolute bottom-0 left-0 right-0 h-1.5 opacity-40 pointer-events-none animate-stripes"
                      style={{
                        backgroundImage: 'repeating-linear-gradient(45deg, #000 0px, #000 6px, #fff 6px, #fff 12px)',
                      }}
                    />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ACTIVE PLAYING ACTIONS (BIG TASTY BUTTONS) */}
          {gameState === 'PLAYING' && (
            <div className="w-full flex gap-3 h-16 sm:h-18">
              {/* LEFT COLOSSAL BLUE CASHOUT BUTTON */}
              <button
                id="btn-cashout-action"
                disabled={gameState !== 'PLAYING'}
                onClick={triggerCashout}
                className="flex-1 h-full rounded-2xl border-2 border-cyan-400/80 bg-gradient-to-b from-blue-600 via-blue-700 to-cyan-850 hover:brightness-110 active:scale-95 cursor-pointer shadow-lg shadow-cyan-500/10 flex flex-col justify-center items-center px-4 transition-all duration-150 relative overflow-hidden group select-none"
              >
                {/* Glossy overlay sheen */}
                <div className="absolute top-0 left-0 right-0 h-[45%] bg-white/10 pointer-events-none rounded-t-xl" />
                
                <span className="font-sans font-black text-xs sm:text-sm tracking-widest text-cyan-200 drop-shadow">
                  CASHOUT
                </span>
                <span className="font-mono text-sm sm:text-base text-white tracking-widest font-black leading-none mt-1 min-w-[50px] text-center drop-shadow">
                  ₹{Math.round(currentBet * multiplier)}
                </span>
              </button>

              {/* RIGHT COLOSSAL GOLDEN BUILD BUTTON */}
              <button
                id="btn-build-action"
                disabled={gameState !== 'PLAYING'}
                onClick={triggerDrop}
                className="flex-1 h-full rounded-2xl border-2 border-yellow-300 bg-gradient-to-b from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-sans font-black text-sm sm:text-base uppercase tracking-widest cursor-pointer shadow-lg shadow-amber-500/20 flex flex-col justify-center items-center transition-all duration-150 relative overflow-hidden group active:scale-95 select-none"
              >
                {/* Diagonal caution stripes top bar */}
                <div
                  className="absolute top-0 left-0 right-0 h-1.5 opacity-40 pointer-events-none animate-stripes"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(45deg, #000 0px, #000 6px, #fff 6px, #fff 12px)',
                  }}
                />
                
                <span className="font-sans font-black tracking-widest text-slate-950 mt-1 drop-shadow-sm group-hover:scale-105 transition-transform duration-100 uppercase">
                  BUILD
                </span>
                
                <div
                  className="absolute bottom-0 left-0 right-0 h-1.5 opacity-40 pointer-events-none animate-stripes"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(45deg, #000 0px, #000 6px, #fff 6px, #fff 12px)',
                  }}
                />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Animation helpers */}
      <style>{`
        @keyframes sway_cottage {
          0% { transform: translate(-50%, 0) rotate(-14deg); }
          100% { transform: translate(-50%, 0) rotate(14deg); }
        }
        @keyframes slide-stripes {
          0% { background-position: 0 0; }
          100% { background-position: 17px 0; }
        }
        .animate-stripes {
          background-size: 17px 17px;
          animation: slide-stripes 0.4s linear infinite;
        }
      `}</style>
    </div>
  );
}
