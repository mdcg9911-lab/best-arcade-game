// Keyboard and mouse input: one place reads the devices, the game reads this.
// Keys are edge-triggered (pressed() fires once per physical press) and the
// mouse position is tracked in canvas coordinates.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const justPressed = new Set();
  const mouse = { x: VIEW.width / 2, y: VIEW.height - 90, active: false, clicked: false };

  function toCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.width,
      y: ((clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) justPressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.active = true;
    mouse.clicked = true;
  });

  return {
    mouse,
    /** True while the key is held down. */
    down(code) {
      return keys.has(code);
    },
    /** True once, on the frame the key went down. */
    pressed(code) {
      return justPressed.has(code);
    },
    /** True while any of these keys is held. */
    anyDown(codes) {
      return codes.some((code) => keys.has(code));
    },
    /** True once when any of these keys went down. */
    anyPressed(codes) {
      return codes.some((code) => justPressed.has(code));
    },
    /** True once when the mouse was clicked. */
    clicked() {
      return mouse.clicked;
    },
    /** Call at the end of each frame: clears the edge-triggered flags. */
    endFrame() {
      justPressed.clear();
      mouse.clicked = false;
    },
  };
}
