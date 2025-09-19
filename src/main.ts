import { Game } from './game/Game';
import { WebGLRenderer } from './rendering/WebGLRenderer';
import { Camera } from './core/Camera';
import { SphericalMath } from './geometry/SphericalMath';

// Initialize the game
async function init() {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  if (!canvas) {
    throw new Error('Canvas element not found');
  }

  // Initialize WebGL context
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) {
    throw new Error('WebGL not supported');
  }

  // Set canvas size
  const resizeCanvas = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Initialize components
  const renderer = new WebGLRenderer(gl);
  const camera = new Camera(canvas.width, canvas.height);
  const sphericalMath = new SphericalMath();

  // Initialize and start the game
  const game = new Game(renderer, camera, sphericalMath);
  await game.init();
  game.start();

  console.log('Preinky game initialized successfully!');
}

// Start the application
init().catch(console.error);
