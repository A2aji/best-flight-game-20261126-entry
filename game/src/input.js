// Keyboard + mouse input for Sunreef Run.
// Arrow keys steer (Up = climb, Down = descend, Left/Right = bank and turn),
// W/S raise and lower the throttle, P or Escape pauses, R restarts a run,
// M toggles sound, Enter starts from a menu. Buttons on the menus are plain
// DOM clicks handled by main.js; this module only owns the keyboard.
export class InputHandler {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  onKeyDown(event) {
    const gameKeys = [
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
      'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyP', 'KeyR', 'KeyM', 'Enter',
    ];
    if (gameKeys.includes(event.code)) event.preventDefault();
    if (!event.repeat) this.pressed.add(event.code);
    this.down.add(event.code);
  }

  onKeyUp(event) {
    this.down.delete(event.code);
  }

  isDown(code) {
    return this.down.has(code);
  }

  // True once per physical press; callers consume it each frame.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }

  // Steering intent in [-1, 1]: pitch +1 is climb, roll +1 is bank right.
  pitchIntent() {
    let v = 0;
    if (this.isDown('ArrowUp')) v += 1;
    if (this.isDown('ArrowDown')) v -= 1;
    return v;
  }

  rollIntent() {
    let v = 0;
    if (this.isDown('ArrowRight')) v += 1;
    if (this.isDown('ArrowLeft')) v -= 1;
    // WASD mirrors the arrows for players who prefer it.
    if (this.isDown('KeyD')) v += 1;
    if (this.isDown('KeyA')) v -= 1;
    return Math.max(-1, Math.min(1, v));
  }

  throttleIntent() {
    let v = 0;
    if (this.isDown('KeyW')) v += 1;
    if (this.isDown('KeyS')) v -= 1;
    return v;
  }
}
