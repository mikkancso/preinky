import { mat4 } from 'gl-matrix';
import { WebGLRenderer } from '../rendering/WebGLRenderer';
import { Camera } from '../core/Camera';
import { SphericalMath } from '../geometry/SphericalMath';

export interface City {
  name: string;
  lat: number;
  lng: number;
}

export interface GameState {
  currentChallenge: City[];
  targetRectangle: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  playerCities: City[];
  score: number;
  isGameActive: boolean;
}

export class Game {
  private renderer: WebGLRenderer;
  private camera: Camera;
  private sphericalMath: SphericalMath;
  private gameState: GameState;
  private animationId: number | null = null;
  private canvas: HTMLCanvasElement;

  // Sample cities database (in a real app, this would be loaded from a file)
  private citiesDatabase: City[] = [
    { name: 'New York', lat: 40.7128, lng: -74.006 },
    { name: 'London', lat: 51.5074, lng: -0.1278 },
    { name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
    { name: 'Sydney', lat: -33.8688, lng: 151.2093 },
    { name: 'Paris', lat: 48.8566, lng: 2.3522 },
    { name: 'Moscow', lat: 55.7558, lng: 37.6176 },
    { name: 'Cairo', lat: 30.0444, lng: 31.2357 },
    { name: 'Rio de Janeiro', lat: -22.9068, lng: -43.1729 },
    { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
    { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
    { name: 'Beijing', lat: 39.9042, lng: 116.4074 },
    { name: 'Dubai', lat: 25.2048, lng: 55.2708 },
    { name: 'São Paulo', lat: -23.5505, lng: -46.6333 },
    { name: 'Mexico City', lat: 19.4326, lng: -99.1332 },
    { name: 'Bangkok', lat: 13.7563, lng: 100.5018 },
    { name: 'Istanbul', lat: 41.0082, lng: 28.9784 },
    { name: 'Lagos', lat: 6.5244, lng: 3.3792 },
    { name: 'Buenos Aires', lat: -34.6118, lng: -58.396 },
    { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
    { name: 'Karachi', lat: 24.8607, lng: 67.0011 },
  ];

  constructor(
    renderer: WebGLRenderer,
    camera: Camera,
    sphericalMath: SphericalMath
  ) {
    this.renderer = renderer;
    this.camera = camera;
    this.sphericalMath = sphericalMath;
    this.canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;

    this.gameState = {
      currentChallenge: [],
      targetRectangle: { north: 0, south: 0, east: 0, west: 0 },
      playerCities: [],
      score: 0,
      isGameActive: false,
    };

    this.setupEventListeners();
  }

  public async init() {
    // Initialize WebGL settings
    this.renderer.enableDepthTest();

    // Generate first challenge
    this.generateNewChallenge();

    console.log('Game initialized');
  }

  public start() {
    this.gameState.isGameActive = true;
    this.gameLoop();
  }

  public stop() {
    this.gameState.isGameActive = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private gameLoop() {
    if (!this.gameState.isGameActive) return;

    this.update();
    this.render();

    this.animationId = requestAnimationFrame(() => this.gameLoop());
  }

  private update() {
    // Update game logic here
  }

  private render() {
    this.renderer.clear();

    // Render the globe
    const modelMatrix = mat4.create();
    const mvpMatrix = mat4.create();
    mat4.multiply(
      mvpMatrix,
      this.camera.getViewProjectionMatrix(),
      modelMatrix
    );

    this.renderer.render(mvpMatrix, modelMatrix);

    // TODO: Render cities, UI elements, etc.
  }

  private generateNewChallenge() {
    // Find cities that form a rectangular pattern
    const selectedCities = this.sphericalMath.findRectangularCities(
      this.citiesDatabase
    );

    if (selectedCities && selectedCities.length === 4) {
      // Calculate the bounding rectangle from the selected cities
      const lats = selectedCities.map(city => city.lat);
      const lngs = selectedCities.map(city => city.lng);
      const targetRect = {
        north: Math.max(...lats),
        south: Math.min(...lats),
        east: Math.max(...lngs),
        west: Math.min(...lngs),
      };

      this.gameState.currentChallenge = selectedCities;
      this.gameState.targetRectangle = targetRect;
      this.gameState.playerCities = [...selectedCities]; // Copy for player manipulation

      console.log('New challenge generated:', {
        cities: selectedCities.map(c => c.name),
        rectangle: targetRect,
      });
    } else {
      // Fallback: generate another challenge
      console.warn('Could not find suitable cities, retrying...');
      this.generateNewChallenge();
    }
  }

  private setupEventListeners() {
    // Mouse controls for camera
    let isMouseDown = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    this.canvas.addEventListener('mousedown', e => {
      isMouseDown = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });

    this.canvas.addEventListener('mouseup', () => {
      isMouseDown = false;
    });

    this.canvas.addEventListener('mousemove', e => {
      if (!isMouseDown) return;

      const deltaX = e.clientX - lastMouseX;
      const deltaY = e.clientY - lastMouseY;

      this.camera.orbit(deltaX * 0.01 * -1, deltaY * 0.01);

      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });

    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.camera.zoom(e.deltaY * 0.001);
    });

    // Submit button
    const submitBtn = document.getElementById('submitBtn') as HTMLButtonElement;
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        this.submitAnswer();
      });
    }

    // Window resize
    window.addEventListener('resize', () => {
      const canvas = this.canvas;
      this.camera.updateAspectRatio(canvas.width, canvas.height);
    });
  }

  private submitAnswer() {
    // TODO: Implement answer validation and scoring
    console.log('Answer submitted!');
    this.generateNewChallenge();
  }
}
