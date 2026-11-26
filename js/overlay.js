/**
 * Entry overlay: the rainbow is the doorway.
 *
 * The overlay is visible from first paint (css/overlay.css). Any click on it,
 * the button included, or Escape, opens it: the yellow arch becomes a window
 * onto the page, a hole of the same shape is cut in the sky and grows past the
 * screen corners with the orange and blue rings round it, while the hill sinks
 * and the headings lift away. With reduced motion it crossfades instead.
 */
(() => {
    const root = document.documentElement;
    const overlay = document.querySelector('.door-overlay');
    const sky = overlay.querySelector('.door-bg');
    const rainbow = overlay.querySelector('.door-rainbow');
    const yellow = overlay.querySelector('.arc-yellow');
    const front = overlay.querySelector('.door-front');
    const lifted = overlay.querySelectorAll('.door-logo, .door-intro');
    const page = document.querySelectorAll('body > header, body > main, body > footer');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

    const DURATION_MS = 1500;
    // The rainbow's centre in SVG user units; the rings scale about it
    const centreX = yellow.getAttribute('cx');
    const centreY = yellow.getAttribute('cy');
    const clamp01 = v => Math.min(Math.max(v, 0), 1);

    let opening = false;

    /**
     * Measure the arch on screen once and return a function that draws
     * frame t (0..1) of the opening.
     *
     * Phases, as fractions of DURATION_MS:
     *   yellow fades 0-0.4, headings lift 0-0.4,
     *   arch grows 0.2-1, hill sinks 0.15-0.85.
     */
    function frames() {
        const box = overlay.getBoundingClientRect();
        const arch = yellow.getBoundingClientRect();
        const rx = arch.width / 2;
        const ry = arch.height / 2;
        const cx = arch.left - box.left + rx;
        const cy = arch.top - box.top + ry;
        const corners = [[0, 0], [box.width, 0], [0, box.height], [box.width, box.height]];
        // Scale at which the arch contains every corner of the screen, plus 5%
        const sEnd = 1.05 * Math.max(...corners.map(([x, y]) => Math.hypot((x - cx) / rx, (y - cy) / ry)));

        return t => {
            // Zoom is exponential in scale (reads as steady speed) and accelerates
            const g = clamp01((t - 0.2) / 0.8);
            const s = sEnd ** (0.25 * g + 0.75 * g ** 3);
            const hole = `radial-gradient(${rx * s}px ${ry * s}px at ${cx}px ${cy}px, transparent 99.5%, #000 100%)`;
            sky.style.webkitMaskImage = hole;
            sky.style.maskImage = hole;
            rainbow.setAttribute('transform',
                `translate(${centreX} ${centreY}) scale(${s}) translate(${-centreX} ${-centreY})`);
            yellow.style.opacity = 1 - clamp01(t / 0.4);
            front.style.transform = `translateY(${105 * clamp01((t - 0.15) / 0.7) ** 3}%)`;
            const lift = 1 - (1 - clamp01(t / 0.4)) ** 2;
            lifted.forEach(el => {
                el.style.opacity = 1 - lift;
                el.style.translate = `0 ${-32 * lift}px`;
            });
        };
    }

    function finish() {
        overlay.hidden = true;
        root.classList.remove('doors-closed');
        page.forEach(el => { el.inert = false; });
        document.removeEventListener('keydown', onKeydown);
    }

    /**
     * Open the overlay once; later calls are ignored.
     */
    function open() {
        if (opening) return;
        opening = true;

        let finished = false;
        const done = () => {
            if (finished) return;
            finished = true;
            finish();
        };
        // Safety net: animation frames pause in a background tab
        setTimeout(done, DURATION_MS + 1000);

        if (reduceMotion.matches) {
            overlay.classList.add('is-fading');
            overlay.addEventListener('transitionend', done, { once: true });
            return;
        }

        const draw = frames();
        const start = performance.now();
        const tick = now => {
            const t = Math.min((now - start) / DURATION_MS, 1);
            draw(t);
            if (t < 1) requestAnimationFrame(tick);
            else done();
        };
        requestAnimationFrame(tick);
    }

    function onKeydown(event) {
        if (event.key === 'Escape') open();
    }

    page.forEach(el => { el.inert = true; });
    overlay.focus({ preventScroll: true });
    overlay.addEventListener('click', open);
    document.addEventListener('keydown', onKeydown);
})();
