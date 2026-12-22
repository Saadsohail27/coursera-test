/* ==========================================
   Testimonials Page Script
   Loaded on testimonials.html after script.js.
   It uses the select and selectAll helpers
   from script.js, and every feature only runs
   when its elements exist on the page.
========================================== */


const Praise = {

    /* ==========================================
       Cached Elements
    ========================================== */

    elements: {

        hero: select(".praise-hero"),

        stage: select(".praise-stage"),

        ticker: select(".praise-ticker"),

        tickerTrack: select(".praise-ticker-track"),

        results: selectAll(".praise-result"),

        stories: selectAll(".praise-story"),

        cardAreas: selectAll(".praise-card"),

        revealItems: selectAll(".praise-reveal")

    },


    /* ==========================================
       Settings
    ========================================== */

    settings: {

        /* Moving strip: how fast the words travel (pixels per second) and how long to wait after a resize */

        tickerSpeed: 70,

        resizeDelay: 200,

        /* Story card: the most it can lean towards the mouse */

        tiltDegrees: 4,

        /* Reading a story: the quote starts lighting up when its top reaches 88% of the screen height
           and is fully lit when its bottom reaches 38%. finishAt makes the last word light up a little early */

        scrubStart: 0.88,

        scrubEnd: 0.38,

        finishAt: 0.92,

        /* The three steps of a story light up between these two points of the reading progress */

        firstStepAt: 0.02,

        lastStepAt: 0.98,

        revealThreshold: 0.2

    },


    /* ==========================================
       State
    ========================================== */

    state: {

        stories: [],

        updateQueued: false

    },


    /* ==========================================
       Start
    ========================================== */

    init(){

        this.initHeroMotion();

        this.initTicker();

        this.initStories();

        this.initCardTilt();

        this.initReveal();

    },

    prefersReducedMotion(){

        return window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    },


    /* ==========================================
       Hero
       The floating cards and the glow follow the
       mouse. Touch screens and visitors who asked
       for less motion get the still version.
    ========================================== */

    initHeroMotion(){

        const { hero, stage } = this.elements;

        if(!hero || !stage) return;

        if(this.prefersReducedMotion()) return;

        hero.addEventListener("pointermove", event => {

            if(event.pointerType !== "mouse") return;

            const box = hero.getBoundingClientRect();

            const x = (event.clientX - box.left) / box.width;

            const y = (event.clientY - box.top) / box.height;

            stage.style.setProperty("--parallax-x", ((x - 0.5) * 2).toFixed(3));

            stage.style.setProperty("--parallax-y", ((y - 0.5) * 2).toFixed(3));

            hero.style.setProperty("--spot-x", (x * 100).toFixed(1) + "%");

            hero.style.setProperty("--spot-y", (y * 100).toFixed(1) + "%");

        });

        hero.addEventListener("pointerleave", () => {

            stage.style.setProperty("--parallax-x", "0");

            stage.style.setProperty("--parallax-y", "0");

        });

    },


    /* ==========================================
       Moving Strip
       Built from the result headline of every
       story, so a new story adds itself here.
    ========================================== */

    initTicker(){

        const { ticker, tickerTrack, results } = this.elements;

        if(!ticker || !tickerTrack || !results.length) return;

        this.buildTicker();

        let timer;

        window.addEventListener("resize", () => {

            clearTimeout(timer);

            timer = setTimeout(() => this.buildTicker(), this.settings.resizeDelay);

        });

        /* The headline font changes the width of the words, so build it again once the fonts are in */

        if(document.fonts && document.fonts.ready){

            document.fonts.ready.then(() => this.buildTicker());

        }

    },

    buildTicker(){

        const { ticker, tickerTrack, results } = this.elements;

        const { tickerSpeed } = this.settings;

        const phrases = results.map(result => result.textContent.trim()).filter(Boolean);

        if(!phrases.length) return;

        tickerTrack.replaceChildren();

        let count = 0;

        /* One set is every phrase followed by a star. Every second phrase is filled with gold */

        const addSet = () => {

            phrases.forEach(phrase => {

                const item = document.createElement("span");

                item.className = "praise-ticker-item";

                item.classList.toggle("is-filled", count % 2 === 1);

                item.textContent = phrase;

                const star = document.createElement("span");

                star.className = "praise-ticker-star";

                tickerTrack.append(item, star);

                count++;

            });

        };

        addSet();

        /* Repeat the set until it is wider than the screen */

        let guard = 0;

        while(tickerTrack.scrollWidth < window.innerWidth * 1.2 && guard < 12){

            addSet();

            guard++;

        }

        /* Copy everything once more, so the loop has no gap when it jumps back to the start */

        const halfWidth = tickerTrack.scrollWidth;

        [...tickerTrack.children].forEach(child => tickerTrack.append(child.cloneNode(true)));

        tickerTrack.style.setProperty("--ticker-duration", (halfWidth / tickerSpeed).toFixed(1) + "s");

        ticker.classList.add("is-ready");

    },


    /* ==========================================
       Stories
       Each quote is split into words. As you scroll,
       the words light up one by one, the ring round
       the photo fills, and the three steps of the
       story light up with a line joining them.
       On big screens the first story stays pinned
       while this happens (the CSS does the pinning).
    ========================================== */

    initStories(){

        const { stories } = this.elements;

        if(!stories.length) return;

        /* Reduced motion: every story stays fully visible, nothing is scrubbed */

        if(this.prefersReducedMotion()) return;

        this.state.stories = stories.map(story => this.prepareStory(story));

        this.state.stories.forEach(item => item.element.classList.add("praise-story-live"));

        this.updateStories();

        window.addEventListener("scroll", () => this.queueStoryUpdate(), { passive: true });

        window.addEventListener("resize", () => this.queueStoryUpdate());

        /* Fonts and images change the layout after the first paint, so measure again */

        window.addEventListener("load", () => this.queueStoryUpdate());

        if(document.fonts && document.fonts.ready){

            document.fonts.ready.then(() => this.queueStoryUpdate());

        }

    },

    prepareStory(story){

        const quoteText = select(".praise-quote p", story);

        const words = quoteText ? this.splitIntoWords(quoteText) : [];

        const marks = selectAll(".praise-highlight", story).map(mark => ({

            element: mark,

            words: selectAll(".praise-word", mark)

        }));

        return {

            element: story,

            inner: select(".praise-story-inner", story),

            quote: select(".praise-quote", story),

            words,

            marks,

            steps: selectAll(".praise-step", story),

            litCount: -1,

            progress: -1

        };

    },

    /* Wraps every word in a span and keeps the spaces and the highlighted phrases exactly as they were */

    splitIntoWords(parent){

        const words = [];

        const walk = node => {

            [...node.childNodes].forEach(child => {

                if(child.nodeType === Node.TEXT_NODE){

                    const fragment = document.createDocumentFragment();

                    child.textContent.split(/(\s+)/).forEach(part => {

                        if(!part) return;

                        if(/^\s+$/.test(part)){

                            fragment.append(document.createTextNode(part));

                            return;

                        }

                        const word = document.createElement("span");

                        word.className = "praise-word";

                        word.textContent = part;

                        fragment.append(word);

                        words.push(word);

                    });

                    child.replaceWith(fragment);

                    return;

                }

                if(child.nodeType === Node.ELEMENT_NODE) walk(child);

            });

        };

        walk(parent);

        return words;

    },

    queueStoryUpdate(){

        if(this.state.updateQueued) return;

        this.state.updateQueued = true;

        requestAnimationFrame(() => this.updateStories());

    },

    updateStories(){

        this.state.updateQueued = false;

        this.state.stories.forEach(item => this.applyProgress(item, this.measureProgress(item)));

    },

    /* Reading progress of one story, from 0 (not started) to 1 (finished) */

    measureProgress(item){

        const { scrubStart, scrubEnd, finishAt } = this.settings;

        const style = getComputedStyle(item.inner);

        let raw;

        if(style.position === "sticky"){

            /* Pinned story: progress follows how far the tall article has been scrolled past the pin point */

            const box = item.element.getBoundingClientRect();

            const distance = box.height - item.inner.offsetHeight;

            raw = distance > 0 ? (parseFloat(style.top) - box.top) / distance : 1;

        } else {

            /* Normal story: progress follows the quote as it travels up the screen */

            const box = item.quote.getBoundingClientRect();

            const start = window.innerHeight * scrubStart;

            const end = window.innerHeight * scrubEnd;

            raw = (start - box.top) / (start - end + box.height);

        }

        return Math.min(1, Math.max(0, raw / finishAt));

    },

    applyProgress(item, progress){

        if(Math.abs(progress - item.progress) < 0.001) return;

        item.progress = progress;

        const { words, marks, steps, element } = item;

        /* Words: light up the first few, and mark a highlighted phrase complete once all its words are lit */

        const litCount = Math.round(progress * words.length);

        if(litCount !== item.litCount){

            words.forEach((word, index) => word.classList.toggle("is-lit", index < litCount));

            marks.forEach(mark => {

                const complete = mark.words.every(word => word.classList.contains("is-lit"));

                mark.element.classList.toggle("is-complete", complete);

            });

            item.litCount = litCount;

        }

        /* Steps: each lights up at its own point, and the line below it fills until the next step */

        steps.forEach((step, index) => {

            const start = this.getStepPoint(index, steps.length);

            step.classList.toggle("is-lit", progress >= start);

            if(index < steps.length - 1){

                const next = this.getStepPoint(index + 1, steps.length);

                const fill = Math.min(1, Math.max(0, (progress - start) / (next - start)));

                step.style.setProperty("--segment-fill", fill.toFixed(3));

            }

        });

        element.style.setProperty("--story-progress", progress.toFixed(3));

    },

    /* Where on the reading progress a step lights up, spread evenly between the first and last point */

    getStepPoint(index, total){

        const { firstStepAt, lastStepAt } = this.settings;

        if(total < 2) return firstStepAt;

        return firstStepAt + ((lastStepAt - firstStepAt) * index) / (total - 1);

    },


    /* ==========================================
       Story Card Tilt
       The card leans a few degrees towards the
       mouse and a soft light follows it.
    ========================================== */

    initCardTilt(){

        const { cardAreas } = this.elements;

        const { tiltDegrees } = this.settings;

        if(this.prefersReducedMotion()) return;

        cardAreas.forEach(area => {

            const surface = select(".praise-card-surface", area);

            if(!surface) return;

            area.addEventListener("pointermove", event => {

                if(event.pointerType !== "mouse") return;

                const box = area.getBoundingClientRect();

                const x = (event.clientX - box.left) / box.width;

                const y = (event.clientY - box.top) / box.height;

                surface.style.setProperty("--tilt-x", ((0.5 - y) * tiltDegrees * 2).toFixed(2) + "deg");

                surface.style.setProperty("--tilt-y", ((x - 0.5) * tiltDegrees * 2).toFixed(2) + "deg");

                surface.style.setProperty("--glare-x", (x * 100).toFixed(1) + "%");

                surface.style.setProperty("--glare-y", (y * 100).toFixed(1) + "%");

                surface.classList.add("is-tilting");

            });

            area.addEventListener("pointerleave", () => {

                surface.classList.remove("is-tilting");

                surface.style.setProperty("--tilt-x", "0deg");

                surface.style.setProperty("--tilt-y", "0deg");

            });

        });

    },


    /* ==========================================
       Scroll Reveal
       Anything with praise-reveal slides up when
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

Praise.init();