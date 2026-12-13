/* ==========================================
   Work Page Script
   Loaded on work.html only, after script.js.
   It reuses the select and selectAll helpers
   from script.js, and every feature only runs
   when its elements exist on the page.
========================================== */


const Work = {

    /* ==========================================
       Cached Elements
    ========================================== */

    elements: {

        hero: select(".work-hero"),

        heroStack: select(".work-hero-stack"),

        tabBar: select(".work-tabs-bar"),

        tabs: selectAll(".work-tab"),

        panels: selectAll(".work-panel"),

        previews: selectAll(".work-preview"),

        revealItems: selectAll(".work-reveal, .work-project"),

        counter: select(".work-counter"),

        counterCurrent: select(".work-counter-current"),

        counterTotal: select(".work-counter-total"),

        counterName: select(".work-counter-name")

    },


    /* ==========================================
       Settings
    ========================================== */

    settings: {

        revealThreshold: 0.2,

        previewScrollSpeed: 260

    },


    /* ==========================================
       Start Everything
    ========================================== */

    init(){

        this.initTabs();

        this.initReveal();

        this.initPreviews();

        this.initHeroStack();

        this.initProjectCounter();

    },

    prefersReducedMotion(){

        return window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    },


    /* ==========================================
       Category Tabs
       With one tab the bar stays hidden. Add a
       second tab and its panel in the HTML and
       the bar appears by itself.
    ========================================== */

    initTabs(){

        const { tabBar, tabs } = this.elements;

        if(!tabBar || !tabs.length) return;

        this.updateTabCounts();

        if(tabs.length < 2){

            tabBar.classList.add("is-single");

            return;

        }

        tabs.forEach((tab, index) => {

            tab.addEventListener("click", () => this.showTab(index));

            tab.addEventListener("keydown", event => {

                const last = tabs.length - 1;

                let next = null;

                if(event.key === "ArrowRight") next = index === last ? 0 : index + 1;

                if(event.key === "ArrowLeft") next = index === 0 ? last : index - 1;

                if(event.key === "Home") next = 0;

                if(event.key === "End") next = last;

                if(next === null) return;

                event.preventDefault();

                this.showTab(next);

                tabs[next].focus();

            });

        });

    },

    updateTabCounts(){

        const { tabs, panels } = this.elements;

        tabs.forEach((tab, index) => {

            const count = select(".work-tab-count", tab);

            const panel = panels[index];

            if(!count || !panel) return;

            const total = selectAll(".work-project, .work-media-card", panel).length;

            count.textContent = total ? total : "";

        });

    },

    showTab(index){

        const { tabs, panels } = this.elements;

        tabs.forEach((tab, position) => {

            const active = position === index;

            tab.classList.toggle("is-active", active);

            tab.setAttribute("aria-selected", active);

            tab.setAttribute("tabindex", active ? "0" : "-1");

        });

        panels.forEach((panel, position) => {

            panel.classList.toggle("is-active", position === index);

        });

        this.measurePreviews();

        this.updateCounter();

    },


    /* ==========================================
       Scroll Reveal
       Projects and anything with .work-reveal
       appear when they scroll into view. Runs
       once per element.
    ========================================== */

    initReveal(){

        const { revealItems } = this.elements;

        selectAll(".work-project-info").forEach(info => {

            [...info.children].forEach((child, index) => {

                child.style.setProperty("--work-order", index);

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
       Website Previews
       Hovering a preview scrolls the screenshot
       so you can see the whole page. A "Visit
       site" label follows the mouse.
    ========================================== */

    initPreviews(){

        const { previews } = this.elements;

        previews.forEach(preview => {

            const image = select(".work-preview-image", preview);

            if(image && !image.complete){

                image.addEventListener("load", () => this.measurePreview(preview));

            }

            preview.addEventListener("pointermove", event => {

                const box = preview.getBoundingClientRect();

                preview.style.setProperty("--cursor-x", (event.clientX - box.left) + "px");

                preview.style.setProperty("--cursor-y", (event.clientY - box.top) + "px");

            });

        });

        this.measurePreviews();

        window.addEventListener("resize", () => this.measurePreviews());

    },

    measurePreviews(){

        this.elements.previews.forEach(preview => this.measurePreview(preview));

    },

    measurePreview(preview){

        const image = select(".work-preview-image", preview);

        const viewport = select(".work-preview-viewport", preview);

        if(!image || !viewport) return;

        const distance = Math.max(0, image.offsetHeight - viewport.clientHeight);

        const seconds = Math.min(9, Math.max(2.5, distance / this.settings.previewScrollSpeed));

        preview.style.setProperty("--work-scroll-distance", distance + "px");

        preview.style.setProperty("--work-scroll-time", seconds + "s");

    },


    /* ==========================================
       Hero Preview Stack
       The stacked browser windows drift a little
       as the mouse moves
    ========================================== */

    initHeroStack(){

        const { hero, heroStack } = this.elements;

        if(!hero || !heroStack || this.prefersReducedMotion()) return;

        hero.addEventListener("pointermove", event => {

            if(event.pointerType !== "mouse") return;

            const box = hero.getBoundingClientRect();

            const x = ((event.clientX - box.left) / box.width - 0.5) * 2;

            const y = ((event.clientY - box.top) / box.height - 0.5) * 2;

            heroStack.style.setProperty("--stack-x", x);

            heroStack.style.setProperty("--stack-y", y);

        });

        hero.addEventListener("pointerleave", () => {

            heroStack.style.setProperty("--stack-x", 0);

            heroStack.style.setProperty("--stack-y", 0);

        });

    },


    /* ==========================================
       Project Counter
       Shows which website you are looking at
       (01 / 03) while you scroll through them
    ========================================== */

    initProjectCounter(){

        const { counter } = this.elements;

        if(!counter) return;

        let waiting = false;

        const request = () => {

            if(waiting) return;

            waiting = true;

            requestAnimationFrame(() => {

                this.updateCounter();

                waiting = false;

            });

        };

        window.addEventListener("scroll", request, { passive: true });

        window.addEventListener("resize", request);

        this.updateCounter();

    },

    updateCounter(){

        const { counter, counterCurrent, counterTotal, counterName } = this.elements;

        if(!counter) return;

        const panel = select(".work-panel.is-active");

        const projects = panel ? selectAll(".work-project", panel) : [];

        if(!projects.length){

            counter.classList.remove("is-visible");

            return;

        }

        const middle = window.innerHeight / 2;

        let current = 0;

        projects.forEach((project, index) => {

            if(project.getBoundingClientRect().top < middle) current = index;

        });

        const bounds = panel.getBoundingClientRect();

        counter.classList.toggle("is-visible", bounds.top < middle && bounds.bottom > middle);

        counterCurrent.textContent = String(current + 1).padStart(2, "0");

        counterTotal.textContent = "/ " + String(projects.length).padStart(2, "0");

        counterName.textContent = projects[current].dataset.title || "";

    }

};


/* ==========================================
   Run
========================================== */

Work.init();