import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music, Gamepad2, Volume2, VolumeX } from 'lucide-react';

const TRACKS = [
  { id: 1, title: "NEON_NIGHTS.WAV", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "CYBER_PULSE.WAV", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "SYNTH_DREAM.WAV", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
];

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export default function App() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 15, y: 15 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const directionRef = useRef<Direction>('RIGHT');
  const nextDirectionRef = useRef<Direction>('RIGHT');

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("AUDIO_ERROR:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnded = () => {
    nextTrack();
  };

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood({
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    });
    directionRef.current = 'RIGHT';
    nextDirectionRef.current = 'RIGHT';
    setGameOver(false);
    setScore(0);
    setIsGameRunning(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && gameOver) {
        resetGame();
        return;
      }

      if (e.key === ' ' && !isGameRunning && !gameOver) {
        setIsGameRunning(true);
        return;
      }

      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir !== 'DOWN') nextDirectionRef.current = 'UP';
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir !== 'UP') nextDirectionRef.current = 'DOWN';
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir !== 'RIGHT') nextDirectionRef.current = 'LEFT';
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir !== 'LEFT') nextDirectionRef.current = 'RIGHT';
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, isGameRunning]);

  useEffect(() => {
    if (!isGameRunning || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        directionRef.current = nextDirectionRef.current;
        const newHead = { ...head };

        switch (directionRef.current) {
          case 'UP': newHead.y -= 1; break;
          case 'DOWN': newHead.y += 1; break;
          case 'LEFT': newHead.x -= 1; break;
          case 'RIGHT': newHead.x += 1; break;
        }

        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          setIsGameRunning(false);
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setIsGameRunning(false);
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          let newFood;
          while (true) {
            newFood = {
              x: Math.floor(Math.random() * GRID_SIZE),
              y: Math.floor(Math.random() * GRID_SIZE),
            };
            // eslint-disable-next-line no-loop-func
            if (!newSnake.some(s => s.x === newFood.x && s.y === newFood.y)) {
              break;
            }
          }
          setFood(newFood);
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameLoop = setInterval(moveSnake, 100);
    return () => clearInterval(gameLoop);
  }, [isGameRunning, gameOver, food, score, highScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.strokeStyle = '#FF00FF';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.2;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_SIZE, i);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    ctx.fillStyle = '#00FFFF';
    const foodOffset = Math.random() > 0.9 ? (Math.random() * 4 - 2) : 0;
    ctx.fillRect(food.x * CELL_SIZE + foodOffset, food.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);

    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#FFFFFF' : '#FF00FF';
      const snakeOffset = Math.random() > 0.95 ? (Math.random() * 4 - 2) : 0;
      ctx.fillRect(segment.x * CELL_SIZE + snakeOffset, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    });

    if (gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      
      ctx.fillStyle = '#00FFFF';
      ctx.font = '40px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SYSTEM_FAILURE', CANVAS_SIZE / 2 + (Math.random()*4-2), CANVAS_SIZE / 2 - 20);
      
      ctx.fillStyle = '#FF00FF';
      ctx.font = '24px "VT323", monospace';
      ctx.fillText('INPUT SPACE TO REBOOT', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 20);
    } else if (!isGameRunning && !gameOver && snake.length === 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      
      ctx.fillStyle = '#00FFFF';
      ctx.font = '40px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('AWAITING_INPUT', CANVAS_SIZE / 2, CANVAS_SIZE / 2);
      ctx.fillStyle = '#FF00FF';
      ctx.font = '20px "VT323", monospace';
      ctx.fillText('WASD // ARROWS', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 30);
    }

  }, [snake, food, gameOver, isGameRunning]);

  return (
    <div className="min-h-screen bg-black text-white font-mono flex flex-col items-center justify-between p-6 scanlines animate-tear overflow-hidden">
      <div className="static-noise"></div>
      
      <header className="w-full max-w-2xl flex items-center justify-between py-4 border-b-4 border-fuchsia-500 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-black border-2 border-cyan-400 animate-glitch">
            <Gamepad2 className="w-8 h-8 text-cyan-400" />
          </div>
          <h1 className="text-5xl font-bold uppercase glitch-text" data-text="NEON_SNAKE.EXE">
            NEON_SNAKE.EXE
          </h1>
        </div>
        
        <div className="flex gap-8">
          <div className="flex flex-col items-end">
            <span className="text-lg text-fuchsia-500 uppercase">SCORE_</span>
            <span className="text-4xl font-bold text-cyan-400">{score}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-lg text-fuchsia-500 uppercase">HIGH_</span>
            <span className="text-4xl font-bold text-cyan-400">{highScore}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center w-full py-8 z-10">
        <div className="relative p-2 bg-black border-4 border-cyan-400 shadow-[8px_8px_0px_#FF00FF]">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="bg-black"
          />
        </div>
      </main>

      <footer className="w-full max-w-2xl bg-black border-4 border-fuchsia-500 p-4 shadow-[8px_8px_0px_#00FFFF] flex items-center justify-between z-10">
        
        <div className="flex items-center gap-4 w-1/3">
          <div className={`p-3 bg-black border-2 border-cyan-400 ${isPlaying ? 'animate-glitch' : ''}`}>
            <Music className="w-6 h-6 text-fuchsia-500" />
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-lg text-cyan-400 uppercase">AUDIO_STREAM</span>
            <span className="text-xl font-bold truncate text-white glitch-text" data-text={TRACKS[currentTrackIndex].title}>
              {TRACKS[currentTrackIndex].title}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6 justify-center w-1/3">
          <button 
            onClick={prevTrack}
            className="p-2 text-cyan-400 hover:text-fuchsia-500 hover:scale-110 transition-none"
          >
            <SkipBack className="w-8 h-8" />
          </button>
          
          <button 
            onClick={togglePlay}
            className="p-4 bg-black border-2 border-cyan-400 text-fuchsia-500 hover:bg-cyan-400 hover:text-black transition-none"
          >
            {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
          </button>
          
          <button 
            onClick={nextTrack}
            className="p-2 text-cyan-400 hover:text-fuchsia-500 hover:scale-110 transition-none"
          >
            <SkipForward className="w-8 h-8" />
          </button>
        </div>

        <div className="flex items-center justify-end w-1/3 gap-4">
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 text-fuchsia-500 hover:text-cyan-400 transition-none"
          >
            {isMuted ? <VolumeX className="w-8 h-8" /> : <Volume2 className="w-8 h-8" />}
          </button>
          
          <div className="flex items-end gap-2 h-8 w-16">
            <div className={`w-2 bg-cyan-400 ${isPlaying ? 'animate-visualizer' : 'h-2'}`} />
            <div className={`w-2 bg-fuchsia-500 ${isPlaying ? 'animate-visualizer-2' : 'h-2'}`} />
            <div className={`w-2 bg-cyan-400 ${isPlaying ? 'animate-visualizer-3' : 'h-2'}`} />
            <div className={`w-2 bg-fuchsia-500 ${isPlaying ? 'animate-visualizer-4' : 'h-2'}`} />
            <div className={`w-2 bg-cyan-400 ${isPlaying ? 'animate-visualizer-5' : 'h-2'}`} />
          </div>
        </div>

        <audio 
          ref={audioRef} 
          src={TRACKS[currentTrackIndex].url} 
          onEnded={handleTrackEnded}
          preload="auto"
        />
      </footer>
    </div>
  );
}
