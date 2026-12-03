export function createInput() {
  const down = new Set();

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    down.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    down.delete(e.code);
  });

  window.addEventListener('blur', () => {
    down.clear();
  });

  return {
    getControls() {
      const up = down.has('KeyW') || down.has('ArrowUp');
      const back = down.has('KeyS') || down.has('ArrowDown');
      const left = down.has('KeyA') || down.has('ArrowLeft');
      const right = down.has('KeyD') || down.has('ArrowRight');
      return {
        throttle: up ? 1 : 0,
        brake: back ? 1 : 0,
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        handbrake: down.has('Space'),
        boost: down.has('ShiftLeft') || down.has('ShiftRight'),
      };
    },
    isDown(code) {
      return down.has(code);
    },
  };
}
