/* ==========================================
   About Page Script
   Loaded on about.html only, after script.js.
   It reuses the select and selectAll helpers
   from script.js, and every feature only runs
   when its elements exist on the page.
========================================== */


const About = {

    /* ==========================================
       Cached Elements
    ========================================== */

    elements: {

        progressBar: select(".about-progress"),

        revealItems: selectAll(".about-reveal"),

        toolboxChipLists: selectAll(".about-toolbox-chips"),

        statNumbers: selectAll(".about-stat-number"),

        timeline: select(".about-timeline"),

        timelineItems: selectAll(".about-timeline-item"),

        processTabList: select(".about-process-tabs"),

        processTabs: selectAll(".about-process-tab"),

        processPanels: selectAll(".about-process-panel"),

        spotlightCards: selectAll(".about-partner-card"),

        marqueeTracks: selectAll(".about-marquee-track"),

        dots: selectAll(".about-dot")

    },


    /* ==========================================
       Settings
    ========================================== */

    settings: {

        revealThreshold: 0.2,

        countDuration: 1600,

        timelineTrigger: 0.6

    },


    /* ==========================================
       Start Everything
    ========================================== */

    init(){

        this.initProgressBar();

        this.initReveal();

        this.initCountUp();

        this.initTimeline();

        this.initProcessTabs();

        this.initSpotlight();

        this.initMarquee();

        this.initSectionDots();

    },

    prefersReducedMotion(){

        return window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    },


    /* ==========================================
       Reading Progress Bar (top of the screen)
    ========================================== */

    initProgressBar(){

        const { progressBar } = this.elements;

        if(!progressBar) return;

        let waiting = false;

        const update = () => {

            const scrollable = document.documentElement.scrollHeight - window.innerHeight;

            const progress = scrollable > 0 ? window.scrollY / scrollable : 0;

            progressBar.style.setProperty("--page-progress", Math.min(1, Math.max(0, progress)));

            waiting = false;

        };

        window.addEventListener("scroll", () => {

            if(waiting) return;

            waiting = true;

            requestAnimationFrame(update);

        }, { passive: true });

        window.addEventListener("resize", update);

        update();

    },


    /* ==========================================
       Scroll Reveal
       Anything with .about-reveal fades up when it
       scrolls into view. Runs once per element.
    ========================================== */

    initReveal(){

        const { revealItems, toolboxChipLists } = this.elements;

        toolboxChipLists.forEach(list => {

            [...list.children].forEach((chip, index) => {

                chip.style.setProperty("--about-order", index);

            });

        });

        if(!revealItems.length) return;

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

    },


    /* ==========================================
       Number Count-Up
       Reads data-count-to (and data-count-suffix)
    ========================================== */

    initCountUp(){

        const { statNumbers } = this.elements;

        if(!statNumbers.length || this.prefersReducedMotion()) return;

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if(!entry.isIntersecting) return;

                this.animateNumber(entry.target);

                observer.unobserve(entry.target);

            });

        }, { threshold: 0.6 });

        statNumbers.forEach(number => {

            number.textContent = "0" + (number.dataset.countSuffix || "");

            observer.observe(number);

        });

    },

    animateNumber(element){

        const target = Number(element.dataset.countTo);

        const suffix = element.dataset.countSuffix || "";

        const startTime = performance.now();

        const step = now => {

            const progress = Math.min(1, (now - startTime) / this.settings.countDuration);

            const eased = 1 - Math.pow(1 - progress, 4);

            element.textContent = Math.round(target * eased) + suffix;

            if(progress < 1) requestAnimationFrame(step);

        };

        requestAnimationFrame(step);

    },


    /* ==========================================
       Story Timeline
       The line fills as you scroll, and each
       marker lights up when the line reaches it
    ========================================== */

    initTimeline(){

        const { timeline, timelineItems } = this.elements;

        if(!timeline) return;

        const update = () => {

            const trigger = window.innerHeight * this.settings.timelineTrigger;

            const bounds = timeline.getBoundingClientRect();

            const progress = Math.min(1, Math.max(0, (trigger - bounds.top) / bounds.height));

            timeline.style.setProperty("--about-timeline-progress", progress);

            timelineItems.forEach(item => {

                const marker = item.querySelector(".about-timeline-marker");

                if(!marker) return;

                item.classList.toggle("is-reached", marker.getBoundingClientRect().top < trigger);

            });

        };

        window.addEventListener("scroll", update, { passive: true });

        window.addEventListener("resize", update);

        update();

    },


    /* ==========================================
       How We Work (tabs)
       Click or use the arrow keys to switch step
    ========================================== */

    initProcessTabs(){

        const { processTabList, processTabs, processPanels } = this.elements;

        if(!processTabs.length) return;

        const showStep = index => {

            processTabs.forEach((tab, position) => {

                const active = position === index;

                tab.classList.toggle("is-active", active);

                tab.setAttribute("aria-selected", active);

                tab.setAttribute("tabindex", active ? "0" : "-1");

            });

            processPanels.forEach((panel, position) => {

                panel.classList.toggle("is-active", position === index);

            });

            processTabList.style.setProperty("--active-step", index);

        };

        processTabs.forEach((tab, index) => {

            tab.addEventListener("click", () => showStep(index));

            tab.addEventListener("keydown", event => {

                const last = processTabs.length - 1;

                let next = null;

                if(event.key === "ArrowDown" || event.key === "ArrowRight") next = index === last ? 0 : index + 1;

                if(event.key === "ArrowUp" || event.key === "ArrowLeft") next = index === 0 ? last : index - 1;

                if(next === null) return;

                event.preventDefault();

                showStep(next);

                processTabs[next].focus();

            });

        });

    },


    /* ==========================================
       Card Spotlight
       A soft glow follows the mouse across a card
    ========================================== */

    initSpotlight(){

        this.elements.spotlightCards.forEach(card => {

            card.addEventListener("pointermove", event => {

                const box = card.getBoundingClientRect();

                card.style.setProperty("--spotlight-x", (event.clientX - box.left) + "px");

                card.style.setProperty("--spotlight-y", (event.clientY - box.top) + "px");

            });

        });

    },


    /* ==========================================
       Interests Strip (duplicate content for a
       seamless loop)
    ========================================== */

    initMarquee(){

        this.elements.marqueeTracks.forEach(track => {

            track.innerHTML += track.innerHTML;

        });

    },


    /* ==========================================
       Section Dots
       Highlights the dot of the section on screen
    ========================================== */

    initSectionDots(){

        const { dots } = this.elements;

        if(!dots.length) return;

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if(!entry.isIntersecting) return;

                dots.forEach(dot => {

                    dot.classList.toggle("is-active", dot.getAttribute("href") === "#" + entry.target.id);

                });

            });

        }, { rootMargin: "-45% 0px -50% 0px" });

        dots.forEach(dot => {

            const section = select(dot.getAttribute("href"));

            if(section) observer.observe(section);

        });

    }

};


/* ==========================================
   Run
========================================== */

About.init();
