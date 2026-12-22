/* ==========================================
   Services Page Script
   Loaded on services.html after script.js.
   It uses the select and selectAll helpers
   from script.js, and every feature only runs
   when its elements exist on the page.
========================================== */


const Services = {

    /* ==========================================
       Cached Elements
    ========================================== */

    elements: {

        hero: select(".services-hero"),

        scene: select(".services-scene"),

        stack: select(".services-stack"),

        layers: selectAll(".services-layer"),

        legendItems: selectAll(".services-legend-item"),

        spotlightCards: selectAll(".services-type, .services-offer[data-status='live']"),

        panelsWrap: select(".services-panels"),

        panels: selectAll(".services-panel"),

        revealItems: selectAll(".services-reveal")

    },


    /* ==========================================
       Settings
    ========================================== */

    settings: {

        /* The stack rests at these angles and leans up to the range when the mouse moves (degrees) */

        baseTurn: -38,

        baseTilt: 58,

        turnRange: 16,

        tiltRange: 8,

        /* How far the slabs open: 1 is fully apart, closedOpen is almost touching */

        closedOpen: 0.08,

        /* The stack eases towards where it should be. A bigger number means a slower, softer move (milliseconds) */

        easeTime: 320,

        /* One full round is 9 seconds: open, then closed (the site goes live) between 5.2s and 7.6s, then open again */

        cycleLength: 9000,

        closedFrom: 5200,

        closedUntil: 7600,

        /* How often the light moves to the next slab while nobody is hovering (milliseconds).
           Five slabs at this speed fit into the time the stack stays open */

        scanInterval: 1100,

        /* Panels: wait a moment before opening on hover, and below this width they stack in one column */

        panelHoverDelay: 90,

        stackedWidth: 1000,

        revealThreshold: 0.2

    },


    /* ==========================================
       State
    ========================================== */

    state: {

        openAmount: 0,

        startTime: 0,

        lastFrame: 0,

        running: false,

        hasOpened: false,

        heroVisible: true,

        pointerOverScene: false,

        hoverIndex: -1,

        activeIndex: -1,

        scanIndex: 0,

        lastOpenText: ""

    },


    /* ==========================================
       Start
    ========================================== */

    init(){

        this.initHeroMotion();

        this.initStack();

        this.initSpotlight();

        this.initPanels();

        this.initReveal();

    },

    prefersReducedMotion(){

        return window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    },


    /* ==========================================
       Hero Motion
       The stack leans towards the mouse and a soft
       glow follows it. Touch screens and visitors
       who asked for less motion get it still.
    ========================================== */

    initHeroMotion(){

        const { hero, scene, stack } = this.elements;

        const { baseTurn, baseTilt, turnRange, tiltRange } = this.settings;

        if(!hero || !scene || !stack) return;

        if(this.prefersReducedMotion()) return;

        hero.addEventListener("pointermove", event => {

            if(event.pointerType !== "mouse") return;

            const heroBox = hero.getBoundingClientRect();

            hero.style.setProperty("--spot-x", (((event.clientX - heroBox.left) / heroBox.width) * 100).toFixed(1) + "%");

            hero.style.setProperty("--spot-y", (((event.clientY - heroBox.top) / heroBox.height) * 100).toFixed(1) + "%");

            const sceneBox = scene.getBoundingClientRect();

            const x = Math.min(1, Math.max(-1, ((event.clientX - sceneBox.left) / sceneBox.width - 0.5) * 2));

            const y = Math.min(1, Math.max(-1, ((event.clientY - sceneBox.top) / sceneBox.height - 0.5) * 2));

            stack.style.setProperty("--stack-turn", (baseTurn + x * turnRange).toFixed(1) + "deg");

            stack.style.setProperty("--stack-tilt", (baseTilt - y * tiltRange).toFixed(1) + "deg");

        });

        hero.addEventListener("pointerleave", () => {

            stack.style.setProperty("--stack-turn", baseTurn + "deg");

            stack.style.setProperty("--stack-tilt", baseTilt + "deg");

        });

    },


    /* ==========================================
       3D Stack
       Five slabs, one for each stage of a website.
       JS opens and closes the stack by changing one
       number (--stack-open), and the CSS does the rest.
       A light moves from slab to slab, and hovering a
       slab or a legend chip lights up its partner.
    ========================================== */

    initStack(){

        const { hero, scene, stack, layers } = this.elements;

        if(!hero || !scene || !stack || !layers.length) return;

        this.bindHighlights();

        /* Reduced motion: the stack stays still and open, but hovering still lights up a slab */

        if(this.prefersReducedMotion()){

            stack.style.setProperty("--stack-open", "0.9");

            return;

        }

        stack.style.setProperty("--stack-open", "0");

        this.state.startTime = performance.now();

        /* Only animate while the hero is on screen and the tab is open, to save battery */

        const observer = new IntersectionObserver(entries => {

            this.state.heroVisible = entries[0].isIntersecting;

            if(this.state.heroVisible) this.startLoop();

        });

        observer.observe(hero);

        document.addEventListener("visibilitychange", () => {

            if(!document.hidden) this.startLoop();

        });

        scene.addEventListener("pointerenter", event => {

            if(event.pointerType === "mouse") this.state.pointerOverScene = true;

        });

        scene.addEventListener("pointerleave", event => {

            if(event.pointerType === "mouse") this.state.pointerOverScene = false;

        });

        setInterval(() => this.scanNextLayer(), this.settings.scanInterval);

        this.startLoop();

    },

    startLoop(){

        if(this.state.running) return;

        this.state.running = true;

        this.state.lastFrame = performance.now();

        requestAnimationFrame(time => this.tick(time));

    },

    tick(now){

        const { stack } = this.elements;

        const state = this.state;

        if(document.hidden || !state.heroVisible){

            state.running = false;

            return;

        }

        const elapsed = Math.min(64, now - state.lastFrame);

        state.lastFrame = now;

        const target = this.getOpenTarget(now - state.startTime);

        state.openAmount += (target - state.openAmount) * (1 - Math.exp(-elapsed / this.settings.easeTime));

        const text = state.openAmount.toFixed(3);

        if(text !== state.lastOpenText){

            state.lastOpenText = text;

            stack.style.setProperty("--stack-open", text);

            /* "Assembled" (the site goes live) only counts after the stack has opened once, not during the intro */

            if(state.openAmount > 0.6) state.hasOpened = true;

            stack.classList.toggle("is-assembled", state.hasOpened && state.openAmount < 0.22);

        }

        requestAnimationFrame(time => this.tick(time));

    },

    /* Where the stack is heading: open, or closed while the website "goes live" */

    getOpenTarget(elapsed){

        const { cycleLength, closedFrom, closedUntil, closedOpen } = this.settings;

        if(this.state.pointerOverScene) return 1;

        const phase = elapsed % cycleLength;

        return phase >= closedFrom && phase < closedUntil ? closedOpen : 1;

    },

    /* Hovering a slab or a legend chip lights up both of them */

    bindHighlights(){

        const { layers, legendItems } = this.elements;

        const link = (element, index) => {

            element.addEventListener("pointerenter", event => {

                if(event.pointerType !== "mouse") return;

                this.state.hoverIndex = index;

                this.setActiveLayer(index);

            });

            element.addEventListener("pointerleave", event => {

                if(event.pointerType !== "mouse") return;

                this.state.hoverIndex = -1;

                this.setActiveLayer(-1);

            });

        };

        layers.forEach((layer, index) => link(layer, index));

        legendItems.forEach(item => {

            const index = layers.findIndex(layer => layer.dataset.layer === item.dataset.layer);

            if(index >= 0) link(item, index);

        });

    },

    /* Moves the light to the next slab, but only while the stack is open and nobody is hovering */

    scanNextLayer(){

        const { layers } = this.elements;

        const state = this.state;

        if(state.hoverIndex >= 0 || state.pointerOverScene || !state.heroVisible || document.hidden) return;

        if(state.openAmount < 0.5){

            this.setActiveLayer(-1);

            return;

        }

        /* scanIndex remembers where the light stopped, so every slab gets its turn over the rounds */

        this.setActiveLayer(state.scanIndex % layers.length);

        state.scanIndex++;

    },

    setActiveLayer(index){

        const { stack, layers, legendItems } = this.elements;

        this.state.activeIndex = index;

        layers.forEach((layer, position) => layer.classList.toggle("is-active", position === index));

        legendItems.forEach(item => {

            const matches = index >= 0 && layers[index].dataset.layer === item.dataset.layer;

            item.classList.toggle("is-active", matches);

        });

        stack.classList.toggle("has-active", index >= 0);

    },


    /* ==========================================
       Spotlight Cards
       A soft light follows the mouse across the
       project cards and the "available now" card.
    ========================================== */

    initSpotlight(){

        const { spotlightCards } = this.elements;

        spotlightCards.forEach(card => {

            card.addEventListener("pointermove", event => {

                if(event.pointerType !== "mouse") return;

                const box = card.getBoundingClientRect();

                card.style.setProperty("--spot-x", (event.clientX - box.left).toFixed(0) + "px");

                card.style.setProperty("--spot-y", (event.clientY - box.top).toFixed(0) + "px");

            });

        });

    },


    /* ==========================================
       What Is Inside (expanding panels)
       Wide screens: hover or click a panel and it
       grows. Narrow screens: they stack, and a click
       opens or closes one like an accordion.
    ========================================== */

    initPanels(){

        const { panelsWrap, panels } = this.elements;

        if(!panelsWrap || !panels.length) return;

        panelsWrap.classList.add("services-panels-live");

        let hoverTimer;

        panels.forEach((panel, index) => {

            const button = select(".services-panel-button", panel);

            button.addEventListener("click", () => {

                const isOpen = panel.classList.contains("is-active");

                /* Stacked layout: clicking the open panel closes it. Wide layout: one panel always stays open */

                if(isOpen && this.isStacked()){

                    this.openPanel(-1);

                    return;

                }

                this.openPanel(index);

            });

            panel.addEventListener("pointerenter", event => {

                if(event.pointerType !== "mouse" || this.isStacked()) return;

                clearTimeout(hoverTimer);

                hoverTimer = setTimeout(() => this.openPanel(index), this.settings.panelHoverDelay);

            });

            panel.addEventListener("pointerleave", () => clearTimeout(hoverTimer));

        });

        /* Going from a stacked layout to a wide one: make sure one panel is open */

        window.addEventListener("resize", () => {

            const anyOpen = panels.some(panel => panel.classList.contains("is-active"));

            if(!this.isStacked() && !anyOpen) this.openPanel(0);

        });

    },

    isStacked(){

        return window.innerWidth <= this.settings.stackedWidth;

    },

    openPanel(index){

        const { panels } = this.elements;

        panels.forEach((panel, position) => {

            const open = position === index;

            panel.classList.toggle("is-active", open);

            select(".services-panel-button", panel).setAttribute("aria-expanded", String(open));

        });

    },


    /* ==========================================
       Scroll Reveal
       Anything with services-reveal slides up when
       it scrolls into view.
    ========================================== */

    initReveal(){

        const { revealItems } = this.elements;

        if(!revealItems.length) return;

        /* Reduced motion: show everything straight away instead of waiting for the scroll */

        if(this.prefersReducedMotion()){

            revealItems.forEach(item => item.classList.add("is-visible"));

            return;

        }

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if(!entry.isIntersecting) return;

                entry.target.classList.add("is-visible");

                observer.unobserve(entry.target);

            });

        }, { threshold: this.settings.revealThreshold, rootMargin: "0px 0px -6% 0px" });

        revealItems.forEach(item => {

            item.classList.add("is-waiting");

            observer.observe(item);

        });

    }

};


/* ==========================================
   Run
========================================== */

Services.init();