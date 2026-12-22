/* ==========================================
   Contact Page Script
   Loaded on contact.html only, after script.js.
   It reuses the select and selectAll helpers
   from script.js, and every feature only runs
   when its elements exist on the page.
========================================== */


const Talk = {

    /* ==========================================
       Cached Elements
    ========================================== */

    elements: {

        form: select(".talk-brief"),

        steps: selectAll(".talk-step"),

        stepsArea: select(".talk-steps"),

        segments: selectAll(".talk-progress-segment"),

        stepCurrent: select(".talk-step-current"),

        optionGroups: selectAll(".talk-options"),

        backButton: select(".talk-back"),

        nextButton: select(".talk-next-button"),

        sendButton: select(".talk-send"),

        status: select(".talk-status"),

        recap: select(".talk-recap-items"),

        successName: select(".talk-success-name"),

        success: select(".talk-success"),

        faqItems: selectAll(".talk-faq-item"),

        copyButtons: selectAll(".talk-copy"),

        clockTime: select(".talk-clock-time"),

        clockNote: select(".talk-clock-note"),

        revealItems: selectAll(".talk-reveal")

    },


    /* ==========================================
       Settings
    ========================================== */

    settings: {

        endpoint: "process-form.php",

        timeZone: "Asia/Karachi",

        lahoreOffsetMinutes: 300,

        copiedLabelTime: 1800,

        confettiPieces: 36,

        confettiColors: ["#8B5CF6", "#C8FF3D", "#F2C14E", "#B9A0FF"],

        revealThreshold: 0.2

    },


    /* ==========================================
       What the visitor has chosen so far
    ========================================== */

    state: {

        step: 0,

        choices: { Project: "", Timeline: "" }

    },


    /* ==========================================
       Start Everything
    ========================================== */

    init(){

        this.initWizard();

        this.initDeepLink();

        this.initFaq();

        this.initCopyButtons();

        this.initClock();

        this.initReveal();

    },

    prefersReducedMotion(){

        return window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    },


    /* ==========================================
       Project Brief (step by step form)
    ========================================== */

    initWizard(){

        const { form, optionGroups, backButton, nextButton, steps } = this.elements;

        if(!form || !steps.length) return;

        optionGroups.forEach(group => {

            const name = group.dataset.name;

            const options = selectAll(".talk-option", group);

            options.forEach(option => {

                option.addEventListener("click", () => {

                    options.forEach(other => {

                        other.classList.remove("is-selected");

                        other.setAttribute("aria-pressed", "false");

                    });

                    option.classList.add("is-selected");

                    option.setAttribute("aria-pressed", "true");

                    this.state.choices[name] = option.textContent.trim();

                    this.updateNextState();

                });

            });

        });

        backButton.addEventListener("click", () => this.showStep(this.state.step - 1));

        nextButton.addEventListener("click", () => this.goNext());

        form.addEventListener("keydown", event => {

            if(event.key !== "Enter") return;

            if(event.target.tagName === "TEXTAREA" || event.target.tagName === "BUTTON") return;

            event.preventDefault();

            if(this.state.step < steps.length - 1) this.goNext();

        });

        form.addEventListener("submit", event => this.handleSubmit(event));

        this.showStep(0, false);

        this.watchStepSizes();

    },

    goNext(){

        if(!this.isStepValid(this.state.step)) return;

        this.showStep(this.state.step + 1);

    },

    isStepValid(index){

        const step = this.elements.steps[index];

        const choiceName = step.dataset.choice;

        if(choiceName) return Boolean(this.state.choices[choiceName]);

        const fields = selectAll("input, textarea", step);

        for(const field of fields){

            if(!field.checkValidity()){

                field.reportValidity();

                return false;

            }

        }

        return true;

    },

    updateNextState(){

        const { steps, nextButton } = this.elements;

        const step = steps[this.state.step];

        const choiceName = step.dataset.choice;

        nextButton.disabled = Boolean(choiceName) && !this.state.choices[choiceName];

    },

    showStep(index, moveFocus = true){

        const { form, steps, segments, stepCurrent } = this.elements;

        const last = steps.length - 1;

        const target = Math.max(0, Math.min(last, index));

        this.state.step = target;

        steps.forEach((step, position) => {

            step.classList.toggle("is-active", position === target);

            step.classList.toggle("is-past", position < target);

        });

        segments.forEach((segment, position) => {

            segment.classList.toggle("is-done", position <= target);

        });

        stepCurrent.textContent = target + 1;

        form.dataset.step = target + 1;

        this.setStatus("", false);

        this.updateNextState();

        if(target === last) this.updateRecap();

        this.fitHeightToStep();

        if(!moveFocus) return;

        const firstField = select("input, textarea, .talk-option", steps[target]);

        setTimeout(() => {

            if(firstField) firstField.focus({ preventScroll: true });

        }, 350);

    },

    updateRecap(){

        const { recap } = this.elements;

        const { Project, Timeline } = this.state.choices;

        recap.textContent = [Project, Timeline].filter(Boolean).join(", ");

    },

    /* The steps area is set to the height of the step that is showing,
       so the card fits each step and the buttons sit right under the content */

    fitHeightToStep(){

        const { stepsArea, steps } = this.elements;

        stepsArea.style.height = steps[this.state.step].offsetHeight + "px";

    },

    /* If a step changes size (text wrapping, fonts loading, a rotated phone),
       the card follows it */

    watchStepSizes(){

        const { steps } = this.elements;

        if(!("ResizeObserver" in window)) return;

        const observer = new ResizeObserver(() => this.fitHeightToStep());

        steps.forEach(step => observer.observe(step));

    },

    setStatus(message, isError){

        const { status } = this.elements;

        status.innerHTML = message;

        status.classList.toggle("is-error", isError);

    },

    async handleSubmit(event){

        event.preventDefault();

        const { form, sendButton } = this.elements;

        if(!this.isStepValid(this.state.step)) return;

        const data = new FormData(form);

        const picks = Object.entries(this.state.choices)

            .filter(([label, value]) => value)

            .map(([label, value]) => label + ": " + value)

            .join("\n");

        data.set("message", (picks ? picks + "\n\n" : "") + data.get("message"));

        this.setStatus("Sending...", false);

        sendButton.disabled = true;

        try{

            const response = await fetch(this.settings.endpoint, {

                method: "POST",

                body: data

            });

            const result = await response.json();

            if(result.status === "success"){

                this.showSuccess(data.get("name"));

            }

            else{

                this.setStatus(result.message || "Something went wrong. Please try again.", true);

            }

        }

        catch(error){

            this.setStatus(this.fallbackMessage(), true);

        }

        sendButton.disabled = false;

    },

    fallbackMessage(){

        return 'Message not sent. Please <a href="mailto:saadsohail2760@gmail.com">email me</a> or <a href="https://wa.me/923214559936">message me on WhatsApp</a> instead.';

    },


    /* ==========================================
       Success State
       The form is replaced by a thank-you with
       your portrait, and a little confetti burst
    ========================================== */

    showSuccess(fullName){

        const { form, successName } = this.elements;

        const firstName = String(fullName || "").trim().split(" ")[0];

        successName.textContent = firstName || "friend";

        form.classList.add("is-sent");

        if(!this.prefersReducedMotion()) this.burstConfetti();

    },

    burstConfetti(){

        const { success } = this.elements;

        const { confettiPieces, confettiColors } = this.settings;

        const pieces = [];

        for(let i = 0; i < confettiPieces; i++){

            const piece = document.createElement("span");

            piece.className = "talk-confetti";

            piece.style.setProperty("--confetti-x", (Math.random() * 440 - 220) + "px");

            piece.style.setProperty("--confetti-y", (Math.random() * 300 - 40) + "px");

            piece.style.setProperty("--confetti-spin", (Math.random() * 720 - 360) + "deg");

            piece.style.setProperty("--confetti-delay", (Math.random() * 0.25) + "s");

            piece.style.setProperty("--confetti-color", confettiColors[i % confettiColors.length]);

            success.appendChild(piece);

            pieces.push(piece);

        }

        setTimeout(() => pieces.forEach(piece => piece.remove()), 2600);

    },


    /* ==========================================
       Deep Link From The Services Page
       contact.html?project=online-store opens the form
       with that project type already chosen, on step 2.
       The "Start this project" links on the services
       page use it. Any other value is simply ignored.
    ========================================== */

    initDeepLink(){

        const { form } = this.elements;

        if(!form) return;

        const projectTypes = {

            "business-website": "A business website",

            "portfolio": "A portfolio",

            "online-store": "An online store",

            "redesign": "A redesign"

        };

        const label = projectTypes[new URLSearchParams(window.location.search).get("project")];

        if(!label) return;

        const option = selectAll(".talk-option").find(item => item.textContent.trim() === label);

        if(!option) return;

        option.click();

        this.goNext();

        /* Bring the form into view once the page has started to appear */

        setTimeout(() => form.scrollIntoView({ behavior: this.prefersReducedMotion() ? "auto" : "smooth", block: "start" }), 500);

    },


    /* ==========================================
       Questions (accordion, one open at a time)
    ========================================== */

    initFaq(){

        const { faqItems } = this.elements;

        faqItems.forEach(item => {

            const question = select(".talk-faq-question", item);

            question.addEventListener("click", () => {

                const willOpen = !item.classList.contains("is-open");

                faqItems.forEach(other => {

                    other.classList.remove("is-open");

                    select(".talk-faq-question", other).setAttribute("aria-expanded", "false");

                });

                if(!willOpen) return;

                item.classList.add("is-open");

                question.setAttribute("aria-expanded", "true");

            });

        });

    },


    /* ==========================================
       Copy Buttons (email and phone number)
    ========================================== */

    initCopyButtons(){

        this.elements.copyButtons.forEach(button => {

            button.addEventListener("click", async () => {

                const text = button.dataset.copy;

                try{

                    await navigator.clipboard.writeText(text);

                }

                catch(error){

                    this.copyWithFallback(text);

                }

                this.showCopied(button);

            });

        });

    },

    copyWithFallback(text){

        const field = document.createElement("textarea");

        field.value = text;

        field.style.position = "fixed";

        field.style.opacity = "0";

        document.body.appendChild(field);

        field.select();

        document.execCommand("copy");

        field.remove();

    },

    showCopied(button){

        const original = button.textContent;

        button.textContent = "Copied!";

        button.classList.add("is-copied");

        setTimeout(() => {

            button.textContent = original;

            button.classList.remove("is-copied");

        }, this.settings.copiedLabelTime);

    },


    /* ==========================================
       Lahore Clock
       Shows the time in Lahore, and how far
       ahead or behind the visitor it is
    ========================================== */

    initClock(){

        const { clockTime, clockNote } = this.elements;

        if(!clockTime || !clockNote) return;

        const update = () => {

            const now = new Date();

            clockTime.textContent = new Intl.DateTimeFormat("en-US", {

                hour: "numeric",

                minute: "2-digit",

                timeZone: this.settings.timeZone

            }).format(now);

            const visitorOffset = -now.getTimezoneOffset();

            const difference = (this.settings.lahoreOffsetMinutes - visitorOffset) / 60;

            const hours = Math.abs(difference);

            if(difference === 0){

                clockNote.textContent = "The same time as you";

                return;

            }

            clockNote.textContent = hours + (hours === 1 ? " hour" : " hours") + (difference > 0 ? " ahead of you" : " behind you");

        };

        update();

        setInterval(update, 30000);

    },


    /* ==========================================
       Scroll Reveal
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

Talk.init();