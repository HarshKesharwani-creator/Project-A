export class Starfield {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.stars = [];
  }

  coreCreateStar(randomY = true) {
    const isBright = Math.random() < 0.25;
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + 2,
      radius: isBright ? 0.9 + Math.random() * 0.55 : 0.55 + Math.random() * 0.45,
      baseAlpha: isBright ? 0.35 + Math.random() * 0.35 : 0.14 + Math.random() * 0.24,
      twinkleSpeed: 0.6 + Math.random() * 1.4,
      twinklePhase: Math.random() * Math.PI * 2,
      driftY: -(2.2 + Math.random() * 4.2),
      driftX: (Math.random() - 0.5) * 1.4,
      tint: isBright ? "240, 240, 240" : "195, 200, 210"
    };
  }

  resize(width, height) {
    const prevWidth = this.width;
    const prevHeight = this.height;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    const targetCount = Math.min(72, Math.max(32, Math.floor((this.width * this.height) / 14000)));

    if (this.stars.length === 0) {
      for (let i = 0; i < targetCount; i += 1) {
        this.stars.push(this.coreCreateStar(true));
      }
      return;
    }

    if (prevWidth > 0 && prevHeight > 0) {
      const scaleX = this.width / prevWidth;
      const scaleY = this.height / prevHeight;
      for (const star of this.stars) {
        star.x *= scaleX;
        star.y *= scaleY;
      }
    }

    while (this.stars.length < targetCount) {
      this.stars.push(this.coreCreateStar(true));
    }
    if (this.stars.length > targetCount) {
      this.stars.length = targetCount;
    }
  }

  update(deltaTime) {
    for (const star of this.stars) {
      star.x += star.driftX * deltaTime;
      star.y += star.driftY * deltaTime;
      star.twinklePhase += star.twinkleSpeed * deltaTime;

      if (star.y < -4) {
        star.y = this.height + 4;
        star.x = Math.random() * this.width;
      } else if (star.y > this.height + 4) {
        star.y = -4;
      }

      if (star.x < -4) {
        star.x = this.width + 4;
      } else if (star.x > this.width + 4) {
        star.x = -4;
      }
    }
  }

  render(ctx) {
    ctx.save();
    for (const star of this.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(star.twinklePhase);
      const alpha = star.baseAlpha * twinkle;
      ctx.fillStyle = `rgba(${star.tint}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
