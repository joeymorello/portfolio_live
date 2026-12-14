const setAccentColor = () => {
    // Switch this to "color" to restore the rotating neon version.
    const accentMode = 'monochrome';
    const accentColors = [
        '#39ff14', // neon green
        '#ff5f1f', // neon orange
        '#ff2bd6', // neon pink
        '#b026ff', // neon purple
        '#ff3131', // neon red
        '#00f5d4'  // neon teal
    ];

    if (accentMode === 'monochrome') {
        document.documentElement.style.setProperty('--accent', '#333');
        document.documentElement.style.setProperty('--accent-foreground', '#fff');
        return;
    }

    let previousAccent;

    try {
        previousAccent = window.sessionStorage.getItem('portfolio-accent');
    } catch (error) {
        previousAccent = undefined;
    }

    const availableColors = accentColors.filter((color) => color !== previousAccent);
    const accent = availableColors[Math.floor(Math.random() * availableColors.length)];

    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-foreground', 'var(--ink)');

    try {
        window.sessionStorage.setItem('portfolio-accent', accent);
    } catch (error) {
        // The accent still works when storage is unavailable.
    }
};

setAccentColor();

// Opt-in highlight: add data-highlight to an element to give its text the
// solid accent background. Nothing is highlighted by default.
const applyPersistentTextHighlights = () => {
    document.querySelectorAll('[data-highlight]').forEach((root) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: (node) => (node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
        });
        const textNodes = [];

        while (walker.nextNode()) {
            textNodes.push(walker.currentNode);
        }

        textNodes.forEach((node) => {
            const highlight = document.createElement('span');
            highlight.className = 'persistent-text-highlight';
            node.replaceWith(highlight);
            highlight.append(node);
        });
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyPersistentTextHighlights, { once: true });
} else {
    applyPersistentTextHighlights();
}

const noise = () => {
    const canvas = document.getElementById('noise');

    if (!canvas) {
        return;
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
        return;
    }

    const supportsCustomCursor = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let noiseData = [];
    let frame = 0;
    let lastNoiseFrameTime = 0;
    let resizeTimeout;
    let animationFrameId;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let cursor;
    let blob;

    const createCursor = () => {
        if (!supportsCustomCursor) {
            return;
        }

        document.body.insertAdjacentHTML(
            'afterbegin',
            '<div id="invertedcursor" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false"><path id="blob"></path></svg></div>'
        );

        cursor = document.getElementById('invertedcursor');
        blob = document.getElementById('blob');
        document.documentElement.classList.add('has-custom-cursor');

        window.addEventListener('pointermove', (event) => {
            targetX = event.clientX;
            targetY = event.clientY;
            cursor.classList.add('is-visible');
        }, { passive: true });

        document.documentElement.addEventListener('mouseleave', () => {
            cursor.classList.remove('is-visible');
        });
    };

    const createNoiseFrame = () => {
        const imageData = ctx.createImageData(canvas.width, canvas.height);
        const buffer = new Uint32Array(imageData.data.buffer);

        for (let i = 0; i < buffer.length; i++) {
            if (Math.random() < 0.1) {
                buffer[i] = 0xff282828;
            }
        }

        noiseData.push(imageData);
    };

    const sizeCanvas = () => {
        const renderScale = Math.min(1, 1280 / window.innerWidth, 720 / window.innerHeight);

        canvas.width = Math.max(1, Math.floor(window.innerWidth * renderScale));
        canvas.height = Math.max(1, Math.floor(window.innerHeight * renderScale));
        noiseData = [];
        frame = 0;
        lastNoiseFrameTime = 0;

        for (let i = 0; i < 10; i++) {
            createNoiseFrame();
        }
    };

    const paintNoise = () => {
        if (!noiseData.length) {
            return;
        }

        ctx.putImageData(noiseData[frame], 0, 0);
        frame = (frame + 1) % noiseData.length;
    };

    const drawBlob = (time = 0) => {
        if (!blob) {
            return;
        }

        const points = 32;
        const radius = 50;
        const wobbleAmount = prefersReducedMotion ? 0 : 2;
        let path = '';

        for (let i = 0; i <= points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const wobble =
                Math.sin(angle * 3 + time * 0.002) * wobbleAmount +
                Math.cos(angle * 2 - time * 0.003) * wobbleAmount;
            const pointRadius = radius + wobble;
            const x = 50 + pointRadius * Math.cos(angle);
            const y = 50 + pointRadius * Math.sin(angle);

            path += `${i === 0 ? 'M' : 'L'}${x},${y}`;
        }

        blob.setAttribute('d', `${path}Z`);
    };

    const updateCursor = (time) => {
        if (!cursor) {
            return;
        }

        const easing = prefersReducedMotion ? 1 : 0.12;
        currentX += (targetX - currentX) * easing;
        currentY += (targetY - currentY) * easing;
        cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
        drawBlob(time);
    };

    const loop = (time) => {
        if (lastNoiseFrameTime === 0 || (!prefersReducedMotion && time - lastNoiseFrameTime >= 1000 / 24)) {
            paintNoise();
            lastNoiseFrameTime = time;
        }

        updateCursor(time);
        animationFrameId = window.requestAnimationFrame(loop);
    };

    const handleResize = () => {
        window.clearTimeout(resizeTimeout);
        resizeTimeout = window.setTimeout(sizeCanvas, 150);
    };

    createCursor();
    sizeCanvas();
    animationFrameId = window.requestAnimationFrame(loop);
    window.addEventListener('resize', handleResize, { passive: true });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            window.cancelAnimationFrame(animationFrameId);
            animationFrameId = undefined;
        } else if (!animationFrameId) {
            animationFrameId = window.requestAnimationFrame(loop);
        }
    });
};

noise();
