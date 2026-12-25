/* Lightweight ambient sky for the public authentication screens. */
(() => {
    const page = document.body?.dataset.page;
    if (page !== "login" && page !== "register") return;
    if (document.querySelector("canvas[data-ambient-sky]")) return;

    const canvas = document.createElement("canvas");
    canvas.dataset.ambientSky = "";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;";
    document.body.append(canvas);

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
        canvas.remove();
        return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const random = (min, max) => min + Math.random() * (max - min);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let flakes = [];
    let stars = [];
    let streaks = [];
    let nextStreakAt = 0;
    let frame = 0;
    let lastFrame = 0;
    let theme = "";

    const palette = () => theme === "night"
        ? { snow: "rgba(241,248,255,0.68)", star: "rgba(219,240,255,0.72)", cyan: "rgba(103,232,249,", gold: "rgba(253,230,138,", white: "rgba(248,250,252," }
        : { snow: "rgba(224,242,254,0.72)", star: "rgba(255,255,255,0.88)", cyan: "rgba(56,189,248,", gold: "rgba(251,191,36,", white: "rgba(255,255,255," };

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const snowCount = Math.max(190, Math.min(240, Math.round(width * height / 5000)));
        const starCount = 110;
        flakes = Array.from({ length: snowCount }, () => ({
            x: random(0, width), y: random(0, height), r: random(.65, 1.65),
            speed: random(24, 75), drift: random(-15, 15), phase: random(0, Math.PI * 2),
            alpha: random(.2, .7), kind: "crisp"
        }));
        flakes.forEach((flake, index) => {
            const layer = index % 10;
            if (layer >= 5 && layer < 8) {
                flake.kind = "soft";
                flake.r = random(1.35, 2.8);
                flake.speed = random(20, 60);
                flake.alpha = random(.16, .42);
            } else if (layer >= 8) {
                flake.kind = "bokeh";
                flake.r = random(3, 6);
                flake.speed = random(14, 42);
                flake.alpha = random(.045, .14);
            }
        });
        stars = Array.from({ length: starCount }, () => {
            let x = random(0, width);
            let y = random(0, height * .34);
            if (Math.random() >= .58) {
                x = Math.random() < .5 ? random(0, width * .16) : random(width * .84, width);
                y = random(0, height);
            }
            return { x, y, r: random(.45, 1.35), phase: random(0, Math.PI * 2), rate: random(.45, 1.5), alpha: random(.18, .62) };
        });
        paintStatic();
    }

    function paintStatic() {
        ctx.clearRect(0, 0, width, height);
        const colors = palette();
        stars.forEach((star) => {
            ctx.beginPath();
            ctx.fillStyle = colors.star.replace(/,\s*[\d.]+\)$/, `,${star.alpha})`);
            ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
            ctx.fill();
        });
        if (reducedMotion.matches) {
            flakes.forEach((flake) => {
                ctx.beginPath();
                ctx.fillStyle = colors.snow;
                ctx.globalAlpha = flake.alpha;
                ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1;
        }
    }

    function draw(now) {
        if (document.hidden) {
            frame = 0;
            return;
        }
        const dt = Math.min((now - (lastFrame || now)) / 1000, .05);
        lastFrame = now;
        ctx.clearRect(0, 0, width, height);
        const colors = palette();

        stars.forEach((star) => {
            const alpha = star.alpha * (.62 + .38 * Math.sin(now / 1000 * star.rate + star.phase));
            ctx.beginPath();
            ctx.fillStyle = colors.star.replace(/,\s*[\d.]+\)$/, `,${Math.max(.08, alpha)})`);
            ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
            ctx.fill();
        });

        flakes.forEach((flake) => {
            flake.y += flake.speed * dt;
            flake.x += (flake.drift + Math.sin(now / 1200 + flake.phase) * 5) * dt;
            if (flake.y > height + flake.r) { flake.y = -flake.r; flake.x = random(0, width); }
            if (flake.x < -4) flake.x = width + 4;
            if (flake.x > width + 4) flake.x = -4;
            ctx.beginPath();
            ctx.fillStyle = flake.kind === "soft" ? colors.snow.replace(/,\s*[\d.]+\)$/, ",0.38)") : colors.snow;
            ctx.globalAlpha = flake.alpha;
            ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
            if (flake.kind === "soft") ctx.shadowColor = colors.snow, ctx.shadowBlur = 5;
            ctx.fill();
            ctx.shadowBlur = 0;
        });
        ctx.globalAlpha = 1;

        const spawnStreak = () => {
            if (streaks.length >= 10) return;
            const options = [colors.cyan, colors.white, colors.gold];
            streaks.push({
                x: random(width * .42, width * 1.05), y: random(-height * .08, height * .48), age: 0,
                duration: random(780, 1450), length: random(150, Math.min(310, Math.max(170, width * .3))),
                color: options[Math.floor(Math.random() * options.length)]
            });
        };
        if (now >= nextStreakAt) {
            spawnStreak();
            if (Math.random() < .22) {
                const burst = Math.random() < .5 ? 2 : 3;
                for (let i = 0; i < burst; i++) spawnStreak();
            }
            nextStreakAt = now + random(280, 750);
        }
        streaks = streaks.filter((streak) => {
            streak.age += dt * 1000;
            const progress = streak.age / streak.duration;
            if (progress >= 1) return false;
            const x = streak.x - progress * Math.min(width * .58, 600);
            const y = streak.y + progress * Math.min(height * .48, 340);
            const fade = Math.sin(progress * Math.PI);
            const tailX = x + streak.length;
            const tailY = y - streak.length * .58;
            const tail = ctx.createLinearGradient(tailX, tailY, x, y);
            tail.addColorStop(0, `${streak.color}0)`);
            tail.addColorStop(.66, `${streak.color}${(.36 * fade).toFixed(3)})`);
            tail.addColorStop(1, `${streak.color}${(.78 * fade).toFixed(3)})`);
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(x, y);
            ctx.strokeStyle = tail;
            ctx.lineWidth = 1.25 + fade * .7;
            ctx.shadowColor = `${streak.color}${(.46 * fade).toFixed(3)})`;
            ctx.shadowBlur = 9;
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.fillStyle = `${colors.white}${(.82 * fade).toFixed(3)})`;
            ctx.arc(x, y, 1.25 + fade * .7, 0, Math.PI * 2);
            ctx.fill();
            return true;
        });
        frame = window.requestAnimationFrame(draw);
    }

    function restart() {
        theme = document.documentElement.dataset.theme || "morning";
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        streaks = [];
        lastFrame = 0;
        paintStatic();
        if (!reducedMotion.matches && !document.hidden) frame = window.requestAnimationFrame(draw);
    }

    new MutationObserver(restart).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    reducedMotion.addEventListener?.("change", restart);
    document.addEventListener("visibilitychange", restart);
    window.addEventListener("resize", resize, { passive: true });
    resize();
    restart();
})();
