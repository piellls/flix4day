(() => {
  'use strict';

  const canvas = document.querySelector('canvas.watch-galaxy');
  const sky = canvas?.getContext('2d');
  if (!sky) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let seed = 1429;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const wrap = (value, size) => ((value % size) + size) % size;
  const mix = (low, high, amount) => low + (high - low) * amount;

  function hash(x, y) {
    const value = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    return ((Math.imul(value ^ (value >>> 13), 1274126177) >>> 0) & 65535) / 65535;
  }

  function smooth(value) {
    return value * value * (3 - 2 * value);
  }

  function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const dx = smooth(x - ix);
    const dy = smooth(y - iy);
    return mix(mix(hash(ix, iy), hash(ix + 1, iy), dx),
      mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), dx), dy);
  }

  function turbulence(u, v) {
    return noise(u * 5, v * 6) * .46
      + noise(u * 12 + 10, v * 16) * .29
      + noise(u * 29, v * 33 + 10) * .16
      + noise(u * 66 + 23, v * 70) * .09;
  }

  function bandCenter(height) {
    return .31 + .37 * height + .065 * Math.sin(5.4 * height);
  }

  function cloudTexture(core) {
    const tint = core ? [168,17,27] : [82,11,20];
    const texture = document.createElement('canvas');
    texture.width = 240;
    texture.height = 300;
    const context = texture.getContext('2d');
    const image = context.createImageData(texture.width, texture.height);

    for (let y = 0; y < texture.height; y += 1) {
      const v = y / texture.height;
      const center = bandCenter(v) + (noise(2, v * 8) - .5) * .085;
      const verticalFade = Math.pow(Math.sin(v * Math.PI), .78);
      for (let x = 0; x < texture.width; x += 1) {
        const u = x / texture.width;
        const clouds = turbulence(u + (core ? 3 : 0), v);
        const dust = turbulence(u + 7 + v * .35, v + 5);
        const distance = (u - center - (dust - .5) * .16) / (core ? .145 : .30);
        const band = Math.exp(-distance * distance * 2.2);
        const clumps = Math.pow(Math.max(0, clouds - (core ? .26 : .14)), 1.65);
        const lane = core ? 1 - .74 * Math.exp(-Math.pow((u - center + .022) * 38, 2)) * dust : 1;
        const offset = (y * texture.width + x) * 4;
        image.data[offset] = tint[0];
        image.data[offset + 1] = tint[1];
        image.data[offset + 2] = tint[2];
        image.data[offset + 3] = Math.min(207, band * lane * clumps * verticalFade * (core ? 590 : 470));
      }
    }

    context.putImageData(image, 0, 0);
    return texture;
  }

  function starSprite(color, flare = false) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const context = sprite.getContext('2d');
    const glow = context.createRadialGradient(24, 24, 0, 24, 24, 24);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(.12, color);
    glow.addColorStop(.28, color + (flare ? '86' : '65'));
    glow.addColorStop(.60, color + (flare ? '27' : '16'));
    glow.addColorStop(1, color + '00');
    context.fillStyle = glow;
    context.fillRect(0, 0, 48, 48);

    if (flare) {
      context.fillStyle = '#fff1f3cc';
      context.beginPath();
      context.moveTo(24, 6);
      context.lineTo(25.6, 22.4);
      context.lineTo(41, 24);
      context.lineTo(25.6, 25.6);
      context.lineTo(24, 42);
      context.lineTo(22.4, 25.6);
      context.lineTo(7, 24);
      context.lineTo(22.4, 22.4);
      context.closePath();
      context.fill();
    }
    return sprite;
  }

  const nebula = cloudTexture(false);
  const core = cloudTexture(true);
  const starSprites = ['#ffd1d8', '#fff1f3', '#e64b55'].map(color => starSprite(color));
  const brightStar = starSprite('#ed7684', true);
  const starLayers = [
    { count: 460, xSpeed: -1.8, ySpeed: .7, density: .44, size: 4.4 },
    { count: 320, xSpeed: 2.9, ySpeed: -1.5, density: .55, size: 5.8 },
    { count: 120, xSpeed: .7, ySpeed: 4.1, density: .46, size: 8.4, flare: true },
  ].map(layer => ({
    ...layer,
    stars: Array.from({ length: layer.count }, () => {
      const y = random();
      const band = random() < layer.density;
      const x = band ? bandCenter(y) + (random() + random() - 1) * .48 : random();
      const sparkling = layer.flare && random() < .1;
      return {
        x, y,
        size: layer.size * (sparkling ? 1.45 : .55 + random() * .45),
        opacity: .28 + random() * .68,
        phase: random() * Math.PI * 2,
        pulse: .35 + random() * 1.1,
        sprite: sparkling ? brightStar : starSprites[Math.floor(random() * starSprites.length)],
      };
    }),
  }));

  let width = 0;
  let height = 0;
  let inView = !('IntersectionObserver' in window);
  let frameId = 0;
  let lastFrame = 0;
  let time = 0;

  function paint() {
    sky.clearRect(0, 0, width, height);

    sky.globalAlpha = .83 + Math.sin(time * .2) * .12;
    sky.drawImage(nebula, width * -.065 + Math.sin(time * .14) * 19,
      height * -.065 + Math.cos(time * .12) * 14, width * 1.13, height * 1.13);
    sky.globalAlpha = .71 + Math.cos(time * .24) * .16;
    sky.drawImage(core, width * -.055 + Math.cos(time * .19) * 24,
      height * -.045 + Math.sin(time * .17) * 19, width * 1.11, height * 1.09);

    for (const layer of starLayers) {
      for (const star of layer.stars) {
        const x = wrap(star.x * width + time * layer.xSpeed, width);
        const y = wrap(star.y * height + time * layer.ySpeed, height);
        const sheen = .81 + Math.sin(time * star.pulse + star.phase) * .19;
        sky.globalAlpha = star.opacity * sheen;
        const half = star.size / 2;
        sky.drawImage(star.sprite, x - half, y - half, star.size, star.size);
      }
    }
    sky.globalAlpha = 1;
  }

  function canAnimate() {
    return width > 0 && height > 0 && inView && !document.hidden && !reducedMotion.matches;
  }

  function tick(now) {
    frameId = 0;
    if (!canAnimate()) return;
    if (!lastFrame) lastFrame = now;
    const elapsed = now - lastFrame;
    if (elapsed >= 1000 / 32) {
      time += Math.min(elapsed, 100) / 1000;
      lastFrame = now;
      paint();
    }
    frameId = requestAnimationFrame(tick);
  }

  function syncAnimation() {
    if (canAnimate()) {
      if (!frameId) frameId = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
    }
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    if (width && height) {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1600000 / (width * height)));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      sky.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      paint();
    }
    syncAnimation();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncAnimation();
    }).observe(canvas);
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(canvas);
  } else {
    window.addEventListener('resize', resize, { passive: true });
  }
  document.addEventListener('visibilitychange', syncAnimation);
  reducedMotion.addEventListener('change', syncAnimation);
  resize();
})();
