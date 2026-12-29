const dateDisplay = document.querySelector(".date");
const hoursDisplay = document.querySelector(".time-hours");
const minutesDisplay = document.querySelector(".time-minutes");
const videoContainer = document.querySelector(".video-container");
const videoFrame = videoContainer.querySelector("iframe");
const videoToggle = document.querySelector(".video-toggle");
const videoFullscreenToggle = document.querySelector(".video-fullscreen-toggle");
const videoVolumeToggle = document.querySelector(".video-volume-toggle");
const radioToggle = document.querySelector(".radio-toggle");
const radioToggleControl = document.querySelector(".radio-toggle-control");
const radioPanel = document.querySelector(".radio-panel");
const navbar = document.querySelector(".navbar");
const fontWidthControl = document.querySelector("#width-control");
const lineHeightControl = document.querySelector("#line-height-control");
const letterSpacingControl = document.querySelector("#letter-spacing-control");
const radioPowerToggle = document.querySelector(".radio-power-toggle");
const radioAudio = document.querySelector("#radio-audio");
const radioVisualizerCanvas = document.querySelector(".radio-visualizer-canvas");
const radioVisualizerContext = radioVisualizerCanvas.getContext("2d");
const radioTrackSources = [
    "Audio/PIRELLI_Song1.mp3",
    "Audio/PIRELLI_Song2.mp3"
];
const radioStaticNoiseSource = "Audio/Static_noise.mp3";
let radioIsOn = false;
let radioFrequencyStep = 1;
let currentRadioAudioSource = null;
let radioAudioContext = null;
let radioAnalyser = null;
let radioFrequencyData = null;
let radioVisualizerFrame = null;
radioAudio.loop = true;
const navSectionLinks = Array.from(navbar.querySelectorAll('ul a[href^="#section"]'))
    .map((link) => {
        const sectionIds = (link.dataset.navSections || link.hash.slice(1)).split(/\s+/);
        const sections = sectionIds
            .map((sectionId) => document.getElementById(sectionId))
            .filter((section) => section !== null);
        return { link, sections };
    })
    .filter(({ sections }) => sections.length > 0);
const fontStyleButtons = document.querySelectorAll(".section2 .font-style-option[data-font-family]");
const widthValue = document.querySelector("#width-value");
const lineHeightValue = document.querySelector("#line-height-value");
const letterSpacingValue = document.querySelector("#letter-spacing-value");
const fontPreviews = document.querySelectorAll(".font-preview");
let selectedFontFamily = "Pirelli-BVar";
let youtubePlayer;
let youtubePlayerReady = false;
let youtubeIsPlaying = false;

function updateActiveNavLink() {
    const activationPoint = window.innerHeight / 2;
    let activeLink = null;

    navSectionLinks.forEach(({ link, sections }) => {
        const isActive = sections.some((section) => {
            const bounds = section.getBoundingClientRect();
            return bounds.top <= activationPoint && bounds.bottom > activationPoint;
        });
        if (isActive) {
            activeLink = link;
        }
    });

    navSectionLinks.forEach(({ link }) => {
        if (link === activeLink) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

window.addEventListener("scroll", updateActiveNavLink, { passive: true });
window.addEventListener("resize", updateActiveNavLink);
updateActiveNavLink();

function updateDateTime() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");

    dateDisplay.textContent = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    hoursDisplay.textContent = pad(now.getHours());
    minutesDisplay.textContent = pad(now.getMinutes());
}

updateDateTime();
setInterval(updateDateTime, 1000);

function updateVideoToggle() {
    videoToggle.setAttribute("aria-label", youtubeIsPlaying ? "Pause video" : "Play video");
    videoToggle.setAttribute("aria-pressed", String(youtubeIsPlaying));
    videoContainer.classList.toggle("is-playing", youtubeIsPlaying);
}

function updateVideoVolumeToggle() {
    const isMuted = youtubePlayer.isMuted();
    videoVolumeToggle.setAttribute("aria-label", isMuted ? "Unmute video" : "Mute video");
    videoVolumeToggle.setAttribute("aria-pressed", String(!isMuted));
}

function updateVideoFullscreenToggle() {
    const isFullscreen = document.fullscreenElement === videoContainer;
    videoFullscreenToggle.setAttribute("aria-label", isFullscreen ? "Exit fullscreen" : "Enter fullscreen");
    videoFullscreenToggle.setAttribute("aria-pressed", String(isFullscreen));
}

function initializeYoutubePlayer() {
    youtubePlayer = new YT.Player(videoFrame, {
        events: {
            onReady: () => {
                youtubePlayerReady = true;
                videoToggle.disabled = false;
                videoFullscreenToggle.disabled = false;
                videoVolumeToggle.disabled = false;
                updateVideoToggle();
                updateVideoVolumeToggle();
            },
            onStateChange: (event) => {
                youtubeIsPlaying = event.data === YT.PlayerState.PLAYING;
                updateVideoToggle();
            },
            onError: (event) => {
                console.error("Unable to load YouTube video:", event.data);
                videoToggle.disabled = true;
                videoFullscreenToggle.disabled = true;
                videoVolumeToggle.disabled = true;
            }
        }
    });
}

window.onYouTubeIframeAPIReady = initializeYoutubePlayer;
const youtubeApiScript = document.createElement("script");
youtubeApiScript.src = "https://www.youtube.com/iframe_api";
youtubeApiScript.onerror = () => {
    console.error("Unable to load the YouTube iframe API.");
};
document.head.append(youtubeApiScript);

videoToggle.addEventListener("click", () => {
    if (!youtubePlayerReady) {
        return;
    }

    if (youtubeIsPlaying) {
        youtubePlayer.pauseVideo();
    } else {
        youtubePlayer.playVideo();
    }
});

videoVolumeToggle.addEventListener("click", () => {
    if (!youtubePlayerReady) {
        return;
    }

    if (youtubePlayer.isMuted()) {
        youtubePlayer.unMute();
    } else {
        youtubePlayer.mute();
    }
    updateVideoVolumeToggle();
});

videoFullscreenToggle.addEventListener("click", () => {
    const fullscreenAction = document.fullscreenElement === videoContainer
        ? document.exitFullscreen()
        : videoContainer.requestFullscreen();
    fullscreenAction.catch((error) => {
        console.error("Unable to toggle video fullscreen:", error);
    });
});
document.addEventListener("fullscreenchange", updateVideoFullscreenToggle);

radioToggle.addEventListener("click", () => {
    radioPanel.hidden = !radioPanel.hidden;
    radioToggle.setAttribute("aria-expanded", String(!radioPanel.hidden));
    if (radioPanel.hidden) {
        stopRadioVisualizer();
    } else if (radioIsOn && !radioAudio.paused) {
        startRadioVisualizer();
    }
});

function setRadioAudioSource(source) {
    if (currentRadioAudioSource === source) {
        return;
    }

    radioAudio.pause();
    radioAudio.src = source;
    radioAudio.load();
    currentRadioAudioSource = source;
}

function playRadioAudio() {
    radioAudio.play().then(() => {
        if (radioIsOn && !radioPanel.hidden) {
            startRadioVisualizer();
        }
    }).catch((error) => {
        if (error.name === "AbortError") {
            return;
        }
        console.error("Unable to play radio audio:", error);
        setRadioPower(false);
    });
}

function initializeRadioAnalyser() {
    if (radioAnalyser || !radioVisualizerContext) {
        return;
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
        console.error("Web Audio API is not supported; radio frequency visualizer is unavailable.");
        return;
    }

    try {
        radioAudioContext = new AudioContextConstructor();
        radioAnalyser = radioAudioContext.createAnalyser();
        radioAnalyser.fftSize = 128;
        radioAnalyser.smoothingTimeConstant = 0.8;
        const radioSource = radioAudioContext.createMediaElementSource(radioAudio);
        radioSource.connect(radioAnalyser);
        radioAnalyser.connect(radioAudioContext.destination);
        radioFrequencyData = new Uint8Array(radioAnalyser.frequencyBinCount);
    } catch (error) {
        console.error("Unable to initialize radio frequency visualizer:", error);
        radioAudioContext = null;
        radioAnalyser = null;
        radioFrequencyData = null;
    }
}

function drawRadioVisualizer() {
    if (!radioIsOn || radioAudio.paused || radioPanel.hidden || !radioAnalyser || !radioFrequencyData) {
        stopRadioVisualizer();
        return;
    }

    const bounds = radioVisualizerCanvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    const canvasWidth = Math.round(bounds.width * pixelRatio);
    const canvasHeight = Math.round(bounds.height * pixelRatio);
    if (radioVisualizerCanvas.width !== canvasWidth || radioVisualizerCanvas.height !== canvasHeight) {
        radioVisualizerCanvas.width = canvasWidth;
        radioVisualizerCanvas.height = canvasHeight;
        radioVisualizerContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    radioAnalyser.getByteFrequencyData(radioFrequencyData);
    radioVisualizerContext.clearRect(0, 0, bounds.width, bounds.height);
    const barCount = 28;
    const barGap = 3;
    const barWidth = (bounds.width - barGap * (barCount - 1)) / barCount;
    const spectrumEndIndex = Math.floor(radioFrequencyData.length * 0.7);
    const spectrumBinCount = spectrumEndIndex - 1;
    radioVisualizerContext.fillStyle = "#f46404";

    for (let index = 0; index < barCount; index += 1) {
        const firstFrequencyIndex = 1 + Math.floor(index * spectrumBinCount / barCount);
        const lastFrequencyIndex = 1 + Math.floor((index + 1) * spectrumBinCount / barCount);
        let frequencyLevel = 0;
        for (let frequencyIndex = firstFrequencyIndex; frequencyIndex < lastFrequencyIndex; frequencyIndex += 1) {
            frequencyLevel = Math.max(frequencyLevel, radioFrequencyData[frequencyIndex]);
        }
        const rightEdgeScale = index >= barCount - 3
            ? 1 - (index - (barCount - 3) + 1) * 0.1
            : 1;
        const barHeight = Math.max(1, Math.sqrt(frequencyLevel / 255) * bounds.height * 0.7 * rightEdgeScale);
        const x = index * (barWidth + barGap);
        radioVisualizerContext.fillRect(x, bounds.height - barHeight, barWidth, barHeight);
    }

    radioVisualizerFrame = window.requestAnimationFrame(drawRadioVisualizer);
}

function startRadioVisualizer() {
    if (!radioAnalyser || radioVisualizerFrame !== null) {
        return;
    }
    radioVisualizerFrame = window.requestAnimationFrame(drawRadioVisualizer);
}

function stopRadioVisualizer() {
    if (radioVisualizerFrame !== null) {
        window.cancelAnimationFrame(radioVisualizerFrame);
        radioVisualizerFrame = null;
    }
    if (radioVisualizerContext) {
        const bounds = radioVisualizerCanvas.getBoundingClientRect();
        radioVisualizerContext.clearRect(0, 0, bounds.width, bounds.height);
    }
}

function setRadioFrequency(step) {
    radioFrequencyStep = step;
    const trackIndex = (step - 1) % radioTrackSources.length;
    setRadioAudioSource(radioTrackSources[trackIndex]);
    if (radioIsOn) {
        playRadioAudio();
    }
}

function startRadioTuning() {
    if (!radioIsOn) {
        return;
    }

    const wasAlreadyTuning = currentRadioAudioSource === radioStaticNoiseSource;
    setRadioAudioSource(radioStaticNoiseSource);
    if (!wasAlreadyTuning || radioAudio.paused) {
        playRadioAudio();
    }
}

function setRadioPower(isOn) {
    radioIsOn = isOn;
    radioToggleControl.classList.toggle("is-radio-on", isOn);
    radioPowerToggle.setAttribute("aria-pressed", String(isOn));
    radioPowerToggle.setAttribute("aria-label", isOn ? "Turn radio off" : "Turn radio on");
    radioPowerToggle.textContent = isOn ? "ON" : "OFF";

    if (isOn) {
        initializeRadioAnalyser();
        if (radioAudioContext && radioAudioContext.state !== "running") {
            radioAudioContext.resume().catch((error) => {
                console.error("Unable to resume radio audio context:", error);
                setRadioPower(false);
            });
        }
        setRadioFrequency(radioFrequencyStep);
        return;
    }

    radioAudio.pause();
    stopRadioVisualizer();
    if (radioAudio.currentSrc) {
        radioAudio.currentTime = 0;
    }
}

radioPowerToggle.addEventListener("click", () => {
    setRadioPower(!radioIsOn);
});

radioPanel.querySelectorAll(".radio-knob").forEach((knob) => {
    if (knob.classList.contains("radio-knob-volume")) {
        const minimumAngle = 45;
        const maximumAngle = 320;
        const angleRange = maximumAngle - minimumAngle;
        let rotationDegrees = minimumAngle;

        const updateVolumeKnob = (angle) => {
            rotationDegrees = Math.max(minimumAngle, Math.min(maximumAngle, angle));
            const value = Math.round(((maximumAngle - rotationDegrees) / angleRange) * 100);
            knob.style.setProperty("--knob-rotation", `${rotationDegrees}deg`);
            knob.setAttribute("aria-valuenow", String(value));
            knob.setAttribute("aria-valuetext", `${value}%`);
            radioAudio.volume = value / 100;
        };

        const updateVolumeFromPointer = (event) => {
            const bounds = knob.getBoundingClientRect();
            const centerX = bounds.left + bounds.width / 2;
            const centerY = bounds.top + bounds.height / 2;
            let angle = Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180 / Math.PI + 90;
            if (angle < 0) {
                angle += 360;
            }
            updateVolumeKnob(angle);
        };

        knob.addEventListener("pointerdown", (event) => {
            if (event.button !== 0) {
                return;
            }
            knob.setPointerCapture(event.pointerId);
            updateVolumeFromPointer(event);
        });
        knob.addEventListener("pointermove", (event) => {
            if (knob.hasPointerCapture(event.pointerId)) {
                updateVolumeFromPointer(event);
            }
        });
        knob.addEventListener("keydown", (event) => {
            let nextValue = Math.round(((maximumAngle - rotationDegrees) / angleRange) * 100);
            if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                nextValue = Math.min(100, nextValue + 1);
            } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                nextValue = Math.max(0, nextValue - 1);
            } else if (event.key === "Home") {
                nextValue = 0;
            } else if (event.key === "End") {
                nextValue = 100;
            } else {
                return;
            }

            event.preventDefault();
            updateVolumeKnob(maximumAngle - nextValue * angleRange / 100);
        });
        return;
    }

    let step = 0;
    let rotationDegrees = 45;
    let activePointerId = null;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let isDragging = false;
    let suppressNextClick = false;

    const setRotation = (degrees) => {
        rotationDegrees = degrees;
        knob.style.setProperty("--knob-rotation", `${rotationDegrees}deg`);
    };

    const snapToStep = () => {
        const stepOffset = (rotationDegrees - 45 + 360) % 360;
        step = Math.round(stepOffset / 90) % 4;
        setRotation(45 + step * 90);
        knob.setAttribute("aria-label", `${knob.dataset.knobLabel}, step ${step + 1} of 4`);
        setRadioFrequency(step + 1);
    };

    knob.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) {
            return;
        }
        activePointerId = event.pointerId;
        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
        isDragging = false;
        suppressNextClick = false;
        knob.setPointerCapture(event.pointerId);
    });
    knob.addEventListener("pointermove", (event) => {
        if (event.pointerId !== activePointerId) {
            return;
        }
        if (!isDragging && Math.hypot(event.clientX - pointerStartX, event.clientY - pointerStartY) < 3) {
            return;
        }

        isDragging = true;
        knob.classList.add("is-dragging");
        startRadioTuning();
        const bounds = knob.getBoundingClientRect();
        let angle = Math.atan2(
            event.clientY - (bounds.top + bounds.height / 2),
            event.clientX - (bounds.left + bounds.width / 2)
        ) * 180 / Math.PI + 90;
        if (angle < 0) {
            angle += 360;
        }
        setRotation(angle);
    });

    const finishKnobDrag = (event) => {
        if (event.pointerId !== activePointerId) {
            return;
        }
        if (isDragging) {
            snapToStep();
            suppressNextClick = event.type === "pointerup";
            if (suppressNextClick) {
                window.setTimeout(() => {
                    suppressNextClick = false;
                }, 0);
            }
        }
        activePointerId = null;
        isDragging = false;
        knob.classList.remove("is-dragging");
    };

    knob.addEventListener("pointerup", finishKnobDrag);
    knob.addEventListener("pointercancel", finishKnobDrag);
    knob.addEventListener("click", () => {
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        step = (step + 1) % 4;
        setRotation(45 + step * 90);
        knob.setAttribute("aria-label", `${knob.dataset.knobLabel}, step ${step + 1} of 4`);
        setRadioFrequency(step + 1);
    });
});

let radioPanelDrag = null;
const radioPanelGap = 20;

function setRadioPanelPosition(left, top) {
    const bounds = radioPanel.getBoundingClientRect();
    const viewport = document.documentElement;
    const mobileSpacing = window.matchMedia("(max-width: 700px)").matches ? 12 : radioPanelGap;
    const minTop = navbar.getBoundingClientRect().bottom + mobileSpacing;
    const horizontalGap = mobileSpacing;
    const maxLeft = Math.max(0, viewport.clientWidth - bounds.width - horizontalGap);
    const minLeft = Math.min(horizontalGap, maxLeft);
    const maxTop = Math.max(minTop, viewport.clientHeight - bounds.height - radioPanelGap);

    radioPanel.style.width = `${bounds.width}px`;
    radioPanel.style.height = `${bounds.height}px`;
    radioPanel.style.left = `${Math.max(minLeft, Math.min(maxLeft, left))}px`;
    radioPanel.style.right = "auto";
    radioPanel.style.top = `${Math.max(minTop, Math.min(maxTop, top))}px`;
}

radioPanel.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target.closest(".radio-knob, .radio-power-toggle")) {
        return;
    }

    const bounds = radioPanel.getBoundingClientRect();
    radioPanelDrag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: bounds.left,
        startTop: bounds.top
    };
    radioPanel.setPointerCapture(event.pointerId);
    event.preventDefault();
});

radioPanel.addEventListener("pointermove", (event) => {
    if (!radioPanelDrag || radioPanelDrag.pointerId !== event.pointerId) {
        return;
    }

    setRadioPanelPosition(
        radioPanelDrag.startLeft + event.clientX - radioPanelDrag.startX,
        radioPanelDrag.startTop + event.clientY - radioPanelDrag.startY
    );
});

function stopRadioPanelDrag(event) {
    if (radioPanelDrag && radioPanelDrag.pointerId === event.pointerId) {
        radioPanelDrag = null;
    }
}

radioPanel.addEventListener("pointerup", stopRadioPanelDrag);
radioPanel.addEventListener("pointercancel", stopRadioPanelDrag);
window.addEventListener("resize", () => {
    if (radioPanel.hidden) {
        return;
    }

    radioPanel.style.width = "";
    radioPanel.style.height = "";
    radioPanel.style.right = "";
    const bounds = radioPanel.getBoundingClientRect();
    setRadioPanelPosition(bounds.left, bounds.top);
});

function updateFontPreviews() {
    const width = Number(fontWidthControl.value);
    const lineHeight = 0.5 + Number(lineHeightControl.value) / 1000;
    const letterSpacing = ((Number(letterSpacingControl.value) - 500) / 500) * 0.1;

    widthValue.value = String(width);
    lineHeightValue.value = lineHeightControl.value;
    letterSpacingValue.value = letterSpacingControl.value;

    [fontWidthControl, lineHeightControl, letterSpacingControl].forEach((control) => {
        const progress = ((Number(control.value) - Number(control.min)) / (Number(control.max) - Number(control.min))) * 100;
        control.style.setProperty("--range-progress", `${progress}%`);
    });

    fontPreviews.forEach((preview) => {
        preview.style.fontFamily = selectedFontFamily;
        preview.style.fontVariationSettings = `"wdth" ${width}`;
        preview.style.lineHeight = String(lineHeight);
        preview.style.letterSpacing = `${letterSpacing}em`;
    });
}

[fontWidthControl, lineHeightControl, letterSpacingControl].forEach((control) => {
    control.addEventListener("input", updateFontPreviews);
});
fontStyleButtons.forEach((button) => {
    button.addEventListener("click", () => {
        selectedFontFamily = button.dataset.fontFamily;
        fontStyleButtons.forEach((fontButton) => {
            fontButton.setAttribute("aria-pressed", String(fontButton === button));
        });
        updateFontPreviews();
    });
});

const section6WidthControl = document.querySelector("#section6-width-control");
const section6LineHeightControl = document.querySelector("#section6-line-height-control");
const section6LetterSpacingControl = document.querySelector("#section6-letter-spacing-control");
const section6WidthValue = document.querySelector("#section6-width-value");
const section6LineHeightValue = document.querySelector("#section6-line-height-value");
const section6LetterSpacingValue = document.querySelector("#section6-letter-spacing-value");
const section6Previews = document.querySelectorAll(".section6-preview");
const section6ThemeToggle = document.querySelector(".section6-theme-toggle");
const section6FontStyleButtons = document.querySelectorAll(
    "#section6 .section6-style-selector .font-style-option[data-font-family]"
);

section6ThemeToggle.addEventListener("click", () => {
    const isDarkMode = document.querySelector("#section6").classList.toggle("section6-dark-mode");
    section6ThemeToggle.setAttribute("aria-pressed", String(isDarkMode));
    section6ThemeToggle.textContent = isDarkMode ? "LIGHT MODE" : "DARK MODE";
    section6ThemeToggle.setAttribute(
        "aria-label",
        `Switch to ${isDarkMode ? "light" : "dark"} mode`
    );
});

function updatesection6Preview() {
    const width = Number(section6WidthControl.value);
    const lineHeight = 0.5 + Number(section6LineHeightControl.value) / 1000;
    const letterSpacing = ((Number(section6LetterSpacingControl.value) - 500) / 500) * 0.1;
    const selectedFontStyle = Array.from(section6FontStyleButtons)
        .find((button) => button.getAttribute("aria-pressed") === "true");

    section6WidthValue.value = String(width);
    section6LineHeightValue.value = section6LineHeightControl.value;
    section6LetterSpacingValue.value = section6LetterSpacingControl.value;

    [section6WidthControl, section6LineHeightControl, section6LetterSpacingControl]
        .forEach((control) => {
            const progress = ((Number(control.value) - Number(control.min)) /
                (Number(control.max) - Number(control.min))) * 100;
            control.style.setProperty("--range-progress", `${progress}%`);
        });

    section6Previews.forEach((preview) => {
        preview.style.fontVariationSettings = `"wdth" ${width}`;
        preview.style.lineHeight = String(lineHeight);
        preview.style.letterSpacing = `${letterSpacing}em`;
        if (selectedFontStyle) {
            preview.style.fontFamily = selectedFontStyle.dataset.fontFamily;
        }
    });
}

[section6WidthControl, section6LineHeightControl, section6LetterSpacingControl]
    .forEach((control) => {
        control.addEventListener("input", updatesection6Preview);
    });
updatesection6Preview();

section6FontStyleButtons.forEach((button) => {
    button.addEventListener("click", () => {
        section6FontStyleButtons.forEach((fontButton) => {
            fontButton.setAttribute("aria-pressed", String(fontButton === button));
        });
        updatesection6Preview();
    });
});

function getCrestWidthWave(letterCount, crest, minWidth = 100, maxWidth = 500) {
    return Array.from({ length: letterCount }, (_, index) => {
        if (index === crest) {
            return maxWidth;
        }

        const distanceToEdge = index < crest ? crest : letterCount - 1 - crest;
        const distanceFromCrest = Math.abs(index - crest);
        return maxWidth - ((maxWidth - minWidth) * distanceFromCrest / distanceToEdge);
    });
}

const section3 = document.querySelector(".section3");
const section3LetterRow = section3 && section3.querySelector(".lettere");
const section3Letters = section3LetterRow
    ? Array.from(section3LetterRow.querySelectorAll(".lettera-singola"))
    : [];
const section3WidthValues = section3
    ? Array.from(section3.querySelectorAll(".letter-track-value"))
    : [];
const section3TrackDots = section3
    ? Array.from(section3.querySelectorAll(".letter-track-dot"))
    : [];
const section3TrackDotsLayer = section3 && section3.querySelector(".letter-track-dots");

if (section3LetterRow && section3Letters.length > 0) {
    const minLetterWidth = 100;
    const maxLetterWidth = 500;
    const animationDuration = 1000;
    let animationFrame = null;
    let animationStart = 0;
    let animationFrom = getSection3Widths();
    let animationTo = animationFrom.slice();
    const initialActiveWidth = Math.max(...animationFrom);
    section3Letters[animationFrom.indexOf(initialActiveWidth)].classList.add("is-clicked");

    function getSection3Widths() {
        return section3Letters.map((letter) => {
            const match = getComputedStyle(letter).fontVariationSettings.match(/[\d.]+/);
            return match ? Number(match[0]) : minLetterWidth;
        });
    }

    function updateSection3WidthValues(widths) {
        if (!section3TrackDotsLayer) {
            return;
        }

        const markerLayerBounds = section3TrackDotsLayer.getBoundingClientRect();
        section3Letters.forEach((letter, index) => {
            const marker = section3TrackDots[index];
            const value = section3WidthValues[index];
            if (marker && value && widths[index] !== undefined) {
                const bounds = letter.getBoundingClientRect();
                marker.style.left = `${bounds.left + bounds.width / 2 - markerLayerBounds.left}px`;
                value.textContent = String(Math.round(widths[index]));
            }
        });
    }

    function fitSection3Letters() {
        const currentWidths = getSection3Widths();
        const widthStates = [
            currentWidths,
            ...section3Letters.map((_, index) => getCrestWidthWave(
                section3Letters.length,
                index,
                minLetterWidth,
                maxLetterWidth
            ))
        ];
        section3LetterRow.style.fontSize = "";
        const rowStyles = getComputedStyle(section3LetterRow);
        const fontSize = Number.parseFloat(rowStyles.fontSize);
        const availableWidth = section3LetterRow.clientWidth -
            Number.parseFloat(rowStyles.paddingLeft) -
            Number.parseFloat(rowStyles.paddingRight);
        const availableHeight = section3LetterRow.clientHeight -
            Number.parseFloat(rowStyles.paddingTop) -
            Number.parseFloat(rowStyles.paddingBottom);
        let fixedWidth = 0;
        let scalableHeight = 0;
        let maxScalableLetterWidth = 0;
        let widthFit = Infinity;

        const letterMetrics = section3Letters.map((letter) => {
            const styles = getComputedStyle(letter);
            const horizontalPadding = Number.parseFloat(styles.paddingLeft) +
                Number.parseFloat(styles.paddingRight);
            const verticalPadding = Number.parseFloat(styles.paddingTop) +
                Number.parseFloat(styles.paddingBottom);
            const horizontalMargins = Number.parseFloat(styles.marginLeft) +
                Number.parseFloat(styles.marginRight);
            fixedWidth += horizontalPadding + horizontalMargins;

            return { horizontalPadding, verticalPadding, horizontalMargins };
        });

        const targetScalableWidth = availableWidth - fixedWidth - 1;
        widthStates.forEach((widths) => {
            section3Letters.forEach((letter, index) => {
                letter.style.fontVariationSettings = `"wdth" ${widths[index]}`;
            });

            let scalableWidth = 0;
            section3Letters.forEach((letter, index) => {
                const bounds = letter.getBoundingClientRect();
                const metrics = letterMetrics[index];
                const letterWidth = Math.max(
                    0,
                    bounds.width - metrics.horizontalPadding - metrics.horizontalMargins
                );
                scalableWidth += letterWidth;
                maxScalableLetterWidth = Math.max(maxScalableLetterWidth, letterWidth);
                scalableHeight = Math.max(
                    scalableHeight,
                    bounds.height - metrics.verticalPadding
                );
            });
            if (scalableWidth > 0) {
                widthFit = Math.min(widthFit, targetScalableWidth / scalableWidth);
            }
        });

        if (
            getComputedStyle(section3LetterRow).display === "grid" &&
            maxScalableLetterWidth > 0
        ) {
            const maxFixedLetterWidth = Math.max(
                ...letterMetrics.map((metrics) => metrics.horizontalPadding + metrics.horizontalMargins)
            );
            const gridCellWidth = availableWidth / section3Letters.length;
            widthFit = 1.05 * (gridCellWidth - maxFixedLetterWidth - 1) / maxScalableLetterWidth;
        }

        section3Letters.forEach((letter, index) => {
            letter.style.fontVariationSettings = `"wdth" ${currentWidths[index]}`;
        });

        if (
            Number.isFinite(fontSize) &&
            Number.isFinite(widthFit) &&
            targetScalableWidth > 0 &&
            availableHeight > 0 &&
            scalableHeight > 0
        ) {
            const heightFit = availableHeight / scalableHeight;
            section3LetterRow.style.fontSize = `${fontSize * Math.min(widthFit, heightFit)}px`;
        }
    }

    function applySection3Widths(widths) {
        section3Letters.forEach((letter, index) => {
            const width = Math.max(minLetterWidth, Math.min(maxLetterWidth, widths[index]));
            letter.style.fontVariationSettings = `"wdth" ${width}`;
        });
        updateSection3WidthValues(widths);
    }

    function animateSection3Frame(time) {
        if (!animationStart) {
            animationStart = time;
        }

        const progress = Math.min(1, (time - animationStart) / animationDuration);
        const easedProgress = 1 - (1 - progress) ** 3;
        const widths = animationFrom.map((start, index) => (
            start + (animationTo[index] - start) * easedProgress
        ));
        applySection3Widths(widths);

        if (progress < 1) {
            animationFrame = requestAnimationFrame(animateSection3Frame);
        } else {
            animationFrame = null;
        }
    }

    function animateSection3Around(crest) {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
        }

        animationFrom = getSection3Widths();
        animationTo = getCrestWidthWave(
            section3Letters.length,
            crest,
            minLetterWidth,
            maxLetterWidth
        );
        animationStart = 0;
        animationFrame = requestAnimationFrame(animateSection3Frame);
    }

    section3Letters.forEach((letter, index) => {
        letter.addEventListener("click", () => {
            section3Letters.forEach((item, itemIndex) => {
                item.classList.toggle("is-clicked", itemIndex === index);
            });
            animateSection3Around(index);
        });
    });

    window.addEventListener("resize", () => {
        fitSection3Letters();
        updateSection3WidthValues(getSection3Widths());
    });

    document.fonts.ready.then(() => {
        fitSection3Letters();
        updateSection3WidthValues(getSection3Widths());
    });
}

const section5 = document.querySelector(".section5");
const section5Letters = section5
    ? Array.from(section5.querySelectorAll(".lettera-singola"))
    : [];
const section5WidthValues = section5
    ? Array.from(section5.querySelectorAll(".letter-track-value"))
    : [];
const section5TrackDots = section5
    ? Array.from(section5.querySelectorAll(".letter-track-dot"))
    : [];
const section5TrackDotsLayer = section5 && section5.querySelector(".letter-track-dots");
const section5AnimationToggle = section5 && section5.querySelector(".section5-animation-toggle");
const section5PrefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let section5AnimationEnabled = false;
let section5WidthTransition = null;
let section5IsHolding = false;
let section5HoldTimeout = null;
let section5UnselectTimeout = null;
let section5WavePhaseOffset = 0;
let section5SelectedCrest = null;
let section5AnimationFrame = null;
const section5WaveSpeed = 0.0015;
const section5WaveSpacing = 0.65;

function updateSection5Widths(widths) {
    const markerLayerBounds = section5TrackDotsLayer.getBoundingClientRect();
    section5Letters.forEach((letter, index) => {
        const width = Math.max(100, Math.min(500, widths[index]));
        letter.style.fontVariationSettings = `"wdth" ${width}`;

        const marker = section5TrackDots[index];
        const value = section5WidthValues[index];
        if (marker && value) {
            const bounds = letter.getBoundingClientRect();
            marker.style.left = `${bounds.left + bounds.width / 2 - markerLayerBounds.left}px`;
            value.textContent = String(Math.round(width));
        }
    });
}

function getSection5Widths() {
    return section5Letters.map((letter) => {
        const match = getComputedStyle(letter).fontVariationSettings.match(/[\d.]+/);
        return match ? Number(match[0]) : 300;
    });
}

function getSection5WavePhase(crest) {
    return Math.PI / 2 + crest * section5WaveSpacing;
}

function getSection5WaveWidths(crest) {
    const phase = getSection5WavePhase(crest);
    return section5Letters.map((_, index) => (
        300 + 200 * Math.sin(phase - index * section5WaveSpacing)
    ));
}

function fitSection5Letters() {
    const letterRow = section5.querySelector(".lettere");
    const currentWidths = getSection5Widths();
    letterRow.style.fontSize = "";
    const rowStyles = getComputedStyle(letterRow);
    const fontSize = Number.parseFloat(rowStyles.fontSize);
    const horizontalPadding = Number.parseFloat(rowStyles.paddingLeft) +
        Number.parseFloat(rowStyles.paddingRight);
    const verticalPadding = Number.parseFloat(rowStyles.paddingTop) +
        Number.parseFloat(rowStyles.paddingBottom);
    const availableWidth = letterRow.clientWidth - horizontalPadding;
    const availableHeight = letterRow.clientHeight - verticalPadding;
    let fixedWidth = 0;
    let maxFixedLetterWidth = 0;
    let maxScalableWidth = 0;
    let maxScalableLetterWidth = 0;
    let fixedHeight = 0;
    let scalableHeight = 0;

    section5Letters.forEach((letter) => {
        const styles = getComputedStyle(letter);
        const letterHorizontalPadding = Number.parseFloat(styles.paddingLeft) +
            Number.parseFloat(styles.paddingRight);
        const letterVerticalPadding = Number.parseFloat(styles.paddingTop) +
            Number.parseFloat(styles.paddingBottom);
        fixedWidth += letterHorizontalPadding;
        maxFixedLetterWidth = Math.max(maxFixedLetterWidth, letterHorizontalPadding);
        fixedHeight = Math.max(fixedHeight, letterVerticalPadding);
    });

    const phaseSamples = 24;
    for (let sample = 0; sample < phaseSamples; sample += 1) {
        const phase = sample * Math.PI * 2 / phaseSamples;
        section5Letters.forEach((letter, index) => {
            const width = 300 + 200 * Math.sin(phase - index * 0.65);
            letter.style.fontVariationSettings = `"wdth" ${width}`;
        });

        let scalableWidth = 0;
        section5Letters.forEach((letter) => {
            const styles = getComputedStyle(letter);
            const bounds = letter.getBoundingClientRect();
            const letterHorizontalPadding = Number.parseFloat(styles.paddingLeft) +
                Number.parseFloat(styles.paddingRight);
            const letterVerticalPadding = Number.parseFloat(styles.paddingTop) +
                Number.parseFloat(styles.paddingBottom);
            const scalableLetterWidth = Math.max(0, bounds.width - letterHorizontalPadding);
            scalableWidth += scalableLetterWidth;
            maxScalableLetterWidth = Math.max(maxScalableLetterWidth, scalableLetterWidth);
            scalableHeight = Math.max(
                scalableHeight,
                bounds.height - letterVerticalPadding
            );
        });
        maxScalableWidth = Math.max(maxScalableWidth, scalableWidth);
    }

    section5Letters.forEach((letter, index) => {
        letter.style.fontVariationSettings = `"wdth" ${currentWidths[index]}`;
    });

    const widthFit = (availableWidth - fixedWidth - 2) / maxScalableWidth;
    const heightFit = (availableHeight - fixedHeight) / scalableHeight;
    const gridCellFit = getComputedStyle(letterRow).display === "grid"
        ? (availableWidth / section5Letters.length - maxFixedLetterWidth) /
            maxScalableLetterWidth
        : 1;
    const fit = Math.min(1, widthFit, heightFit, gridCellFit);
    if (Number.isFinite(fontSize) && Number.isFinite(fit) && fit > 0) {
        letterRow.style.fontSize = `${fontSize * fit}px`;
    }
    updateSection5Widths(currentWidths);
}

function requestSection5AnimationFrame() {
    if (section5AnimationFrame === null) {
        section5AnimationFrame = requestAnimationFrame(animateSection5WidthWave);
    }
}

function startSection5WidthTransition(targetWidths, duration, onComplete) {
    const fromWidths = getSection5Widths();
    if (section5AnimationFrame !== null) {
        cancelAnimationFrame(section5AnimationFrame);
        section5AnimationFrame = null;
    }
    section5IsHolding = false;
    section5WidthTransition = {
        from: fromWidths,
        to: targetWidths.slice(),
        duration,
        start: null,
        onComplete
    };
    requestSection5AnimationFrame();
}

function animateSection5WidthWave(time) {
    if (section5WidthTransition) {
        const transition = section5WidthTransition;
        if (transition.start === null) {
            transition.start = time;
        }

        const progress = Math.min(1, (time - transition.start) / transition.duration);
        const easedProgress = 1 - (1 - progress) ** 3;
        const widths = transition.from.map((width, index) => (
            width + (transition.to[index] - width) * easedProgress
        ));
        updateSection5Widths(widths);

        if (progress < 1) {
            section5AnimationFrame = requestAnimationFrame(animateSection5WidthWave);
            return;
        }

        section5WidthTransition = null;
        section5AnimationFrame = null;
        if (transition.onComplete) {
            transition.onComplete(time);
        }
        return;
    }

    if (section5AnimationEnabled && !section5IsHolding) {
        const widths = section5Letters.map((_, index) => (
            300 + 200 * Math.sin(
                time * section5WaveSpeed + section5WavePhaseOffset -
                index * section5WaveSpacing
            )
        ));
        updateSection5Widths(widths);
        section5AnimationFrame = requestAnimationFrame(animateSection5WidthWave);
    } else {
        section5AnimationFrame = null;
    }
}

function setSection5AnimationEnabled(enabled) {
    section5AnimationEnabled = enabled;
    section5AnimationToggle.setAttribute("aria-pressed", String(enabled));
    section5AnimationToggle.textContent = enabled
        ? "WAVE ANIMATION: ON"
        : "WAVE ANIMATION: OFF";

    if (section5HoldTimeout !== null) {
        clearTimeout(section5HoldTimeout);
        section5HoldTimeout = null;
    }

    if (!enabled) {
        section5SelectedCrest = null;
        section5Letters.forEach((letter) => {
            letter.classList.remove("is-selected");
            letter.setAttribute("aria-pressed", "false");
        });
        startSection5WidthTransition(
            section5Letters.map(() => 300),
            600
        );
        return;
    }

    const crest = section5SelectedCrest === null ? 0 : section5SelectedCrest;
    const phase = getSection5WavePhase(crest);
    startSection5WidthTransition(getSection5WaveWidths(crest), 600, (time) => {
        section5WavePhaseOffset = phase - time * section5WaveSpeed;
        requestSection5AnimationFrame();
    });
}

function selectSection5Crest(crest) {
    section5SelectedCrest = crest;
    if (section5UnselectTimeout !== null) {
        clearTimeout(section5UnselectTimeout);
        section5UnselectTimeout = null;
    }
    section5Letters.forEach((letter, index) => {
        const isSelected = index === crest;
        letter.classList.remove("is-unselecting");
        letter.classList.toggle("is-selected", isSelected);
        letter.setAttribute("aria-pressed", String(isSelected));
    });

    if (section5HoldTimeout !== null) {
        clearTimeout(section5HoldTimeout);
        section5HoldTimeout = null;
    }

    const phase = getSection5WavePhase(crest);
    const targetWidths = section5AnimationEnabled
        ? getSection5WaveWidths(crest)
        : getCrestWidthWave(section5Letters.length, crest);
    if (!section5AnimationEnabled) {
        startSection5WidthTransition(targetWidths, 1000);
        return;
    }

    startSection5WidthTransition(targetWidths, 1000, () => {
        section5IsHolding = true;
        section5HoldTimeout = window.setTimeout(() => {
            section5HoldTimeout = null;
            if (!section5AnimationEnabled || section5SelectedCrest !== crest) {
                return;
            }

            const selectedLetter = section5Letters[crest];
            selectedLetter.classList.remove("is-selected");
            selectedLetter.classList.add("is-unselecting");
            selectedLetter.setAttribute("aria-pressed", "false");
            section5UnselectTimeout = window.setTimeout(() => {
                selectedLetter.classList.remove("is-unselecting");
                section5UnselectTimeout = null;
            }, 500);
            section5WavePhaseOffset = phase - performance.now() * section5WaveSpeed;
            section5IsHolding = false;
            requestSection5AnimationFrame();
        }, 6000);
    });
}

if (section5Letters.length > 0 && section5TrackDotsLayer && section5AnimationToggle) {
    updateSection5Widths(section5Letters.map(() => 300));
    fitSection5Letters();
    section5AnimationToggle.setAttribute("aria-pressed", "false");
    section5AnimationToggle.textContent = "WAVE ANIMATION: OFF";
    section5AnimationToggle.addEventListener("click", () => {
        setSection5AnimationEnabled(!section5AnimationEnabled);
    });
    section5Letters.forEach((letter, index) => {
        letter.setAttribute("aria-pressed", "false");
        letter.addEventListener("click", () => {
            selectSection5Crest(index);
        });
    });
    if (!section5PrefersReducedMotion.matches) {
        setSection5AnimationEnabled(true);
    }
    window.addEventListener("resize", fitSection5Letters);
    document.fonts.ready.then(() => {
        fitSection5Letters();
        updateSection5Widths(getSection5Widths());
    });
}

updateFontPreviews();

const section4Keyboard = document.querySelector(".section4-keyboard");
const section4Section = document.querySelector(".section4");
const section4KeyMessageOutput = document.querySelector(".section4-key-message-output");
if (section4Keyboard) {
    const key = (halfUnits, letter) => ({ halfUnits, letter });
    const letterKeys = (letters) => Array.from(letters, (letter) => key(2, letter));
    const repeatedKeys = (count) => Array.from({ length: count }, () => key(2));
    const section4KeyboardRows = [
        [
            key(2), ...repeatedKeys(12), key(2), key(2)
        ],
        [
            key(3), ...letterKeys("QWERTYUIOP"),
            ...letterKeys("üë"), key(3)
        ],
        [
            key(4), ...letterKeys("ASDFGHJKL"),
            ...letterKeys("öä"), key(4)
        ],
        [
            key(5), ...letterKeys("ZXCVBNM"),
            ...repeatedKeys(3), key(5)
        ],
        [
            key(3), key(2), key(2), key(2), key(12),
            key(2), key(2), key(2), key(3)
        ]
    ];

    section4KeyboardRows.forEach((segments) => {
        const row = document.createElement("div");
        row.className = "section4-keyboard-row";
        segments.forEach((segment) => {
            const cell = segment.letter
                ? document.createElement("button")
                : document.createElement("span");
            cell.className = "section4-keyboard-key";
            cell.style.gridColumn = `span ${segment.halfUnits}`;
            if (segment.letter) {
                cell.type = "button";
                cell.dataset.letter = segment.letter;
                cell.setAttribute("aria-label", `Letter ${segment.letter}`);
                const letter = document.createElement("span");
                letter.className = "section4-keyboard-letter";
                letter.textContent = segment.letter;
                cell.appendChild(letter);
            }
            row.appendChild(cell);
        });
        section4Keyboard.appendChild(row);
    });
}

const section4Frame = document.querySelector(".section4 .section2-frame");
const section4Letter = section4Frame && section4Frame.querySelector(".lettera");
const section4GuideContainer = section4Frame && section4Frame.querySelector(".type-guides");
const section4WidthControl = document.querySelector("#section4-width-control");
const section4WidthOutput = document.querySelector("#section4-width-value");
const section4Controls = document.querySelector(".section4-controls");
const section4Components = document.querySelector(".section4-components");
const section4ToolRow = document.querySelector(".section4-tool-row");
const section4LooperToggle = document.querySelector(".section4-looper-toggle");
const section4LooperState = section4LooperToggle.querySelector(".section4-looper-state");
const section4Looper = document.querySelector(".section4 .looper");
const section4FontStyleButtons = document.querySelectorAll(
    ".section4-style-controls .font-style-option[data-font-family]"
);
let section4SelectedFontFamily = "Pirelli-BVar";

if (
    section4Frame &&
    section4Letter &&
    section4GuideContainer &&
    section4WidthControl &&
    section4WidthOutput &&
    section4Controls &&
    section4Components
) {
    const section4TypeGuides = new Map(
        Array.from(section4Frame.querySelectorAll(".type-guide"), (guide) => [
            guide.dataset.metric,
            guide
        ])
    );
    const section4WidthGuides = [
        section4Frame.querySelector(".width-guide-left"),
        section4Frame.querySelector(".width-guide-right")
    ];
    const section4WidthValue = section4Frame.querySelector(".width-value");
    const section4KeyboardKeys = section4Keyboard
        ? Array.from(section4Keyboard.querySelectorAll(".section4-keyboard-key[data-letter]"))
        : [];
    const section4GlyphInfo = new Map(
        Array.from(section4Components.querySelectorAll("[data-glyph-info]"), (element) => [
            element.dataset.glyphInfo,
            element
        ])
    );
    const section4KeyMessageTrack = document.createElement("span");
    section4KeyMessageTrack.className = "section4-key-message-track";
    const section4KeyMessageHistory = document.createElement("span");
    section4KeyMessageHistory.className = "section4-key-message-history";
    section4KeyMessageTrack.append(section4KeyMessageHistory);
    section4KeyMessageOutput.replaceChildren(section4KeyMessageTrack);
    const recentSection4MessageTimes = [];

    section4KeyMessageTrack.addEventListener("transitionend", (event) => {
        if (event.propertyName !== "transform") {
            return;
        }
        section4KeyMessageTrack.style.transition = "none";
        const outputRight = section4KeyMessageOutput.getBoundingClientRect().right;
        Array.from(section4KeyMessageHistory.children).forEach((entry) => {
            if (entry.getBoundingClientRect().left >= outputRight) {
                entry.remove();
            }
        });
        section4KeyMessageOutput.dataset.empty =
            String(section4KeyMessageHistory.childElementCount === 0);
    });

    function prependSection4KeyMessage(glyph, source = "KB") {
        const hadPreviousMessages = section4KeyMessageHistory.childElementCount > 0;
        section4KeyMessageOutput.dataset.empty = "false";
        const currentTransform = getComputedStyle(section4KeyMessageTrack).transform;
        const currentOffset = currentTransform === "none"
            ? 0
            : new DOMMatrixReadOnly(currentTransform).m41;
        const entry = document.createElement("span");
        entry.className = "section4-key-message-entry";
        const text = document.createElement("span");
        text.textContent = `${source}:${glyph}`;
        entry.append(text);

        if (hadPreviousMessages) {
            const separator = document.createElement("span");
            separator.className = "section4-key-message-separator";
            separator.setAttribute("aria-hidden", "true");
            entry.append(separator);
        }

        section4KeyMessageHistory.prepend(entry);
        const now = performance.now();
        while (
            recentSection4MessageTimes.length &&
            now - recentSection4MessageTimes[0] > 2500
        ) {
            recentSection4MessageTimes.shift();
        }
        recentSection4MessageTimes.push(now);
        const duration = Math.max(
            160,
            420 - Math.min(recentSection4MessageTimes.length - 1, 8) * 32
        );

        if (!hadPreviousMessages) {
            section4KeyMessageTrack.style.transition = "none";
            section4KeyMessageTrack.style.transform = "translate3d(0, 0, 0)";
            return;
        }

        const entryWidth = entry.getBoundingClientRect().width;
        section4KeyMessageTrack.style.transition = "none";
        section4KeyMessageTrack.style.transform =
            `translate3d(${currentOffset - entryWidth}px, 0, 0)`;
        section4KeyMessageTrack.getBoundingClientRect();
        section4KeyMessageTrack.style.transition =
            `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        section4KeyMessageTrack.style.transform = "translate3d(0, 0, 0)";
    }

    const section4WidthGuideDots = new Map(
        Array.from(section4TypeGuides, ([metric, guide]) => [
            metric,
            Array.from({ length: 2 }, () => {
                const dot = document.createElement("i");
                dot.className = "type-guide-dot";
                guide.appendChild(dot);
                return dot;
            })
        ])
    );
    const section4MetricsContext = document.createElement("canvas").getContext("2d");
    if (!section4MetricsContext) {
        throw new Error("Unable to create a canvas for section 4 font metrics.");
    }

    const section4WidthProbe = document.createElement("span");
    section4WidthProbe.textContent = "A";
    section4WidthProbe.setAttribute("aria-hidden", "true");
    section4WidthProbe.style.cssText =
        "position:fixed;left:-10000px;top:0;display:inline-block;visibility:hidden;white-space:pre;margin:0;padding:0;";
    document.body.appendChild(section4WidthProbe);

    let section4FontRequest = 0;

    function updateSection4WidthLabelPosition() {
        const baselineGuide = section4TypeGuides.get("baseline");
        const baselineLabels = baselineGuide && baselineGuide.querySelector("span");
        if (!baselineLabels) {
            return;
        }

        const guideBounds = section4GuideContainer.getBoundingClientRect();
        const baselineBounds = baselineLabels.getBoundingClientRect();
        section4GuideContainer.style.setProperty(
            "--width-label-y",
            `${baselineBounds.top - guideBounds.top}px`
        );
    }

    function updateSection4WidthGuides(width) {
        const letterStyles = getComputedStyle(section4Letter);
        section4WidthProbe.style.fontFamily = letterStyles.fontFamily;
        section4WidthProbe.style.fontSize = letterStyles.fontSize;
        section4WidthProbe.style.fontWeight = letterStyles.fontWeight;
        section4WidthProbe.style.fontStyle = letterStyles.fontStyle;
        section4WidthProbe.style.fontVariationSettings = `"wdth" ${width}`;
        section4WidthProbe.style.letterSpacing = letterStyles.letterSpacing;

        const letterBounds = section4Letter.getBoundingClientRect();
        const guidesBounds = section4GuideContainer.getBoundingClientRect();
        const glyphWidth = section4WidthProbe.getBoundingClientRect().width;
        const glyphCenter = letterBounds.left + letterBounds.width / 2 - guidesBounds.left;
        const leftEdge = glyphCenter - glyphWidth / 2;
        const rightEdge = glyphCenter + glyphWidth / 2;

        section4WidthGuides[0].style.left = `${leftEdge}px`;
        section4WidthGuides[1].style.left = `${rightEdge}px`;
        for (const dots of section4WidthGuideDots.values()) {
            dots.forEach((dot, index) => {
                dot.style.left = `${leftEdge + glyphWidth * index / (dots.length - 1)}px`;
            });
        }

        section4WidthValue.textContent = String(Math.round(width));
        section4WidthValue.style.setProperty("--width-label-x", `${glyphCenter}px`);
        updateSection4WidthLabelPosition();
    }

    function updateSection4TypeGuides() {
        const letterStyles = getComputedStyle(section4Letter);
        const fontSize = Number.parseFloat(letterStyles.fontSize);
        const letterBounds = section4Letter.getBoundingClientRect();
        const guidesBounds = section4GuideContainer.getBoundingClientRect();
        section4MetricsContext.font =
            `${letterStyles.fontStyle} ${letterStyles.fontWeight} ${fontSize}px ${letterStyles.fontFamily}`;

        const fontMetrics = section4MetricsContext.measureText(section4Letter.textContent);
        const ascent = fontMetrics.fontBoundingBoxAscent || fontSize * 0.8;
        const descent = fontMetrics.fontBoundingBoxDescent || fontSize * 0.2;
        const baseline = letterBounds.top - guidesBounds.top +
            (letterBounds.height - ascent - descent) / 2 + ascent;
        const metricScale = fontSize / 1000;
        const positions = {
            "typo-ascender": baseline - 960 * metricScale,
            "cap-height": baseline - 720 * metricScale,
            "x-height": baseline - 432 * metricScale,
            baseline,
            "typo-descender": baseline + 240 * metricScale
        };
        const metricValues = {
            "typo-ascender": 960,
            "cap-height": 720,
            "x-height": 432,
            baseline: 0,
            "typo-descender": -240
        };

        const guideHeight = section4GuideContainer.clientHeight;
        for (const [metric, position] of Object.entries(positions)) {
            const displayedPosition = Math.max(0, Math.min(guideHeight - 1, position));
            const guide = section4TypeGuides.get(metric);
            guide.style.setProperty("--guide-y", `${displayedPosition}px`);
            guide.querySelector(".guide-value").textContent = String(metricValues[metric]);
        }

        const guideTop = section4GuideContainer.getBoundingClientRect().top;
        const ascenderPosition =
            section4TypeGuides.get("typo-ascender").getBoundingClientRect().top - guideTop;
        const descenderPosition =
            section4TypeGuides.get("typo-descender").getBoundingClientRect().bottom - guideTop;
        section4GuideContainer.style.setProperty(
            "--width-top",
            `${ascenderPosition}px`
        );
        section4GuideContainer.style.setProperty(
            "--width-height",
            `${descenderPosition - ascenderPosition}px`
        );
        updateSection4WidthLabelPosition();
    }

    function updateSection4Specimen() {
        const fontFamily = section4SelectedFontFamily;
        const width = Number(section4WidthControl.value);
        const request = ++section4FontRequest;
        section4Letter.style.fontFamily = fontFamily;
        section4KeyMessageOutput.style.fontFamily = fontFamily;
        section4Letter.style.fontVariationSettings = `"wdth" ${width}`;
        section4WidthProbe.textContent = section4Letter.textContent;

        const updateGuides = () => {
            if (request !== section4FontRequest || fontFamily !== section4SelectedFontFamily) {
                return;
            }
            updateSection4TypeGuides();
            updateSection4WidthGuides(width);
        };
        const glyph = section4Letter.textContent;
        const fontDescriptor = `16px "${fontFamily}"`;

        if (document.fonts.check(fontDescriptor, glyph)) {
            updateGuides();
            return;
        }

        document.fonts.load(fontDescriptor, glyph)
            .then(updateGuides)
            .catch((error) => {
                console.error("Unable to load section 4 specimen font:", error);
            });
    }

    function updateSection4FontControls() {
        const width = Number(section4WidthControl.value);
        const minimum = Number(section4WidthControl.min);
        const maximum = Number(section4WidthControl.max);
        const progress = ((width - minimum) / (maximum - minimum)) * 100;
        section4WidthOutput.textContent = String(width);
        section4WidthControl.style.setProperty("--range-progress", `${progress}%`);
        updateSection4Specimen();
    }

    function selectSection4Glyph(glyph) {
        section4Letter.textContent = glyph;

        const codePoint = glyph.codePointAt(0);
        const hexadecimal = codePoint.toString(16).toUpperCase().padStart(4, "0");
        const unicodeNames = {
            "ü": "Latin Small Letter U with Diaeresis",
            "ë": "Latin Small Letter E with Diaeresis",
            "ö": "Latin Small Letter O with Diaeresis",
            "ä": "Latin Small Letter A with Diaeresis"
        };
        const glyphInfo = {
            "glyph-name": glyph,
            "unicode-name": unicodeNames[glyph] || `Latin Capital Letter ${glyph}`,
            "unicode-decimal": String(codePoint),
            "unicode-hex": hexadecimal,
            "html-entity": `&#x${hexadecimal};`
        };
        Object.entries(glyphInfo).forEach(([name, value]) => {
            const element = section4GlyphInfo.get(name);
            if (element) {
                element.textContent = value;
            }
        });

        updateSection4Specimen();
    }

    function setSection4KeyPressed(glyph, source, isPressed) {
        const key = section4KeyboardKeys.find((keyboardKey) => keyboardKey.dataset.letter === glyph);
        if (key) {
            key.classList.toggle(`is-${source}-pressed`, isPressed);
        }
    }

    section4KeyboardKeys.forEach((key) => {
        key.addEventListener("click", () => {
            selectSection4Glyph(key.dataset.letter);
            prependSection4KeyMessage(key.dataset.letter);
        });
        key.addEventListener("pointerdown", () => {
            selectSection4Glyph(key.dataset.letter);
            setSection4KeyPressed(key.dataset.letter, "pointer", true);
        });
    });
    const clearSection4PointerKeys = () => {
        section4KeyboardKeys.forEach((key) => {
            key.classList.remove("is-pointer-pressed");
        });
    };
    window.addEventListener("pointerup", clearSection4PointerKeys);
    window.addEventListener("pointercancel", clearSection4PointerKeys);
    function getSection4KeyboardGlyph(key) {
        if (/^[a-z]$/i.test(key)) {
            return key.toUpperCase();
        }

        const lowercaseGlyph = key.toLowerCase();
        return "üëöä".includes(lowercaseGlyph) ? lowercaseGlyph : "";
    }

    window.addEventListener("keydown", (event) => {
        const glyph = getSection4KeyboardGlyph(event.key);
        if (
            !section4Section ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.repeat ||
            !glyph
        ) {
            return;
        }

        const sectionBounds = section4Section.getBoundingClientRect();
        if (sectionBounds.bottom <= 0 || sectionBounds.top >= window.innerHeight) {
            return;
        }

        const target = event.target;
        if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) {
            return;
        }

        selectSection4Glyph(glyph);
        setSection4KeyPressed(glyph, "keyboard", true);
        prependSection4KeyMessage(glyph);
    });
    window.addEventListener("keyup", (event) => {
        const glyph = getSection4KeyboardGlyph(event.key);
        if (glyph) {
            setSection4KeyPressed(glyph, "keyboard", false);
        }
    });
    window.addEventListener("blur", () => {
        section4KeyboardKeys.forEach((key) => {
            key.classList.remove("is-keyboard-pressed", "is-pointer-pressed");
        });
    });

    if (section4LooperToggle && section4Looper) {
        const section4LooperSquares = Array.from(section4Looper.querySelectorAll(".looper-square"));
        const section4LooperWidths = [100, 250, 350, 500];
        const section4Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const section4MobileQuery = window.matchMedia("(max-width: 700px)");
        const section4LooperBeatDuration = 60_000 / 70;
        let section4LooperInterval = null;
        let section4LooperStep = 0;
        let section4BeatsSinceLetterChange = 0;

        function advanceSection4Looper() {
            const shouldChangeLetter = section4MobileQuery.matches &&
                section4LooperStep === 0 &&
                section4BeatsSinceLetterChange === section4LooperWidths.length;

            if (!section4MobileQuery.matches || shouldChangeLetter) {
                section4BeatsSinceLetterChange = 0;
            }

            section4LooperSquares.forEach((square, index) => {
                square.classList.toggle("active", index === section4LooperStep);
            });
            section4WidthControl.value = String(section4LooperWidths[section4LooperStep]);
            updateSection4FontControls();

            if (shouldChangeLetter) {
                const currentLetterIndex = section4Alphabet.indexOf(section4Letter.textContent);
                const nextLetter = section4Alphabet[(currentLetterIndex + 1) % section4Alphabet.length];
                selectSection4Glyph(nextLetter);
                prependSection4KeyMessage(nextLetter, "LTR");
            }

            if (section4MobileQuery.matches) {
                section4BeatsSinceLetterChange += 1;
            }
            section4LooperStep = (section4LooperStep + 1) % section4LooperWidths.length;
        }

        function setSection4LooperEnabled(isEnabled) {
            section4LooperToggle.setAttribute("aria-pressed", String(isEnabled));
            section4LooperState.textContent = isEnabled ? "ON" : "OFF";
            section4Looper.classList.toggle("is-off", !isEnabled);
            if (section4LooperInterval !== null) {
                clearInterval(section4LooperInterval);
                section4LooperInterval = null;
            }
            section4BeatsSinceLetterChange = 0;
            if (isEnabled) {
                section4LooperStep = 0;
                advanceSection4Looper();
                section4LooperInterval = window.setInterval(
                    advanceSection4Looper,
                    section4LooperBeatDuration
                );
            }
        }

        setSection4LooperEnabled(section4LooperToggle.getAttribute("aria-pressed") === "true");
        section4LooperToggle.addEventListener("click", () => {
            setSection4LooperEnabled(section4LooperToggle.getAttribute("aria-pressed") !== "true");
        });
    }

    section4WidthControl.addEventListener("input", updateSection4FontControls);
    section4FontStyleButtons.forEach((button) => {
        button.addEventListener("click", () => {
            section4SelectedFontFamily = button.dataset.fontFamily;
            section4FontStyleButtons.forEach((fontButton) => {
                fontButton.setAttribute("aria-pressed", String(fontButton === button));
            });
            updateSection4Specimen();
        });
    });
    const section4ResizeObserver = new ResizeObserver(() => {
        const width = Number(section4WidthControl.value);
        updateSection4TypeGuides();
        updateSection4WidthGuides(width);
    });
    section4ResizeObserver.observe(section4Frame);
    const section4ControlsResizeObserver = new ResizeObserver(() => {
        const height = section4Controls.getBoundingClientRect().height;
        section4Components.style.setProperty("--section4-controls-height", `${height}px`);
        section4ToolRow.style.setProperty("--section4-controls-height", `${height}px`);
    });
    section4ControlsResizeObserver.observe(section4Controls);
    updateSection4FontControls();
}

const section7Section = document.querySelector(".section7");
const section7Frame = section7Section.querySelector(".section2-frame");
const section7Letter = section7Frame.querySelector(".lettera");
const section7GuideContainer = section7Frame.querySelector(".type-guides");
const section7WidthControl = document.querySelector("#section7-width-control");
const section7WidthOutput = document.querySelector("#section7-width-value");
const section7Controls = section7Section.querySelector(".section4-controls");
const section7Components = section7Section.querySelector(".section4-components");
const section7ToolRow = section7Section.querySelector(".section4-tool-row");
const section7LooperToggle = section7Section.querySelector(".section4-looper-toggle");
const section7Looper = section7Section.querySelector(".looper");
const section7LooperState = section7LooperToggle.querySelector(".section4-looper-state");
const section7GlyphButtons = Array.from(section7Section.querySelectorAll(".section7-glyph"));
const section7FontStyleButtons = section7Section.querySelectorAll(
    ".section4-style-controls .font-style-option[data-font-family]"
);
let section7SelectedFontFamily = "Pirelli-BVar";

if (
    section7Frame &&
    section7Letter &&
    section7GuideContainer &&
    section7WidthControl &&
    section7WidthOutput &&
    section7Controls &&
    section7Components
) {
    const section7TypeGuides = new Map(
        Array.from(section7Frame.querySelectorAll(".type-guide"), (guide) => [
            guide.dataset.metric,
            guide
        ])
    );
    const section7WidthGuides = [
        section7Frame.querySelector(".width-guide-left"),
        section7Frame.querySelector(".width-guide-right")
    ];
    const section7WidthValue = section7Frame.querySelector(".width-value");
    const section7GlyphInfo = new Map(
        Array.from(section7Components.querySelectorAll("[data-glyph-info]"), (element) => [
            element.dataset.glyphInfo,
            element
        ])
    );
    const section7WidthGuideDots = new Map(
        Array.from(section7TypeGuides, ([metric, guide]) => [
            metric,
            Array.from({ length: 2 }, () => {
                const dot = document.createElement("i");
                dot.className = "type-guide-dot";
                guide.appendChild(dot);
                return dot;
            })
        ])
    );
    const section7MetricsContext = document.createElement("canvas").getContext("2d");
    if (!section7MetricsContext) {
        throw new Error("Unable to create a canvas for section 7 font metrics.");
    }

    const section7WidthProbe = document.createElement("span");
    section7WidthProbe.textContent = section7Letter.textContent;
    section7WidthProbe.setAttribute("aria-hidden", "true");
    section7WidthProbe.style.cssText =
        "position:fixed;left:-10000px;top:0;display:inline-block;visibility:hidden;white-space:pre;margin:0;padding:0;";
    document.body.appendChild(section7WidthProbe);
    let section7FontRequest = 0;

    function updateSection7WidthGuides(width) {
        const letterStyles = getComputedStyle(section7Letter);
        section7WidthProbe.style.fontFamily = letterStyles.fontFamily;
        section7WidthProbe.style.fontSize = letterStyles.fontSize;
        section7WidthProbe.style.fontWeight = letterStyles.fontWeight;
        section7WidthProbe.style.fontStyle = letterStyles.fontStyle;
        section7WidthProbe.style.fontVariationSettings = `"wdth" ${width}`;
        section7WidthProbe.style.letterSpacing = letterStyles.letterSpacing;

        const letterBounds = section7Letter.getBoundingClientRect();
        const guidesBounds = section7GuideContainer.getBoundingClientRect();
        const glyphWidth = section7WidthProbe.getBoundingClientRect().width;
        const glyphCenter = letterBounds.left + letterBounds.width / 2 - guidesBounds.left;
        const leftEdge = glyphCenter - glyphWidth / 2;
        const rightEdge = glyphCenter + glyphWidth / 2;

        section7WidthGuides[0].style.left = `${leftEdge}px`;
        section7WidthGuides[1].style.left = `${rightEdge}px`;
        for (const dots of section7WidthGuideDots.values()) {
            dots.forEach((dot, index) => {
                dot.style.left = `${leftEdge + glyphWidth * index / (dots.length - 1)}px`;
            });
        }

        section7WidthValue.textContent = String(Math.round(width));
        section7WidthValue.style.setProperty("--width-label-x", `${glyphCenter}px`);
    }

    function updateSection7TypeGuides() {
        const letterStyles = getComputedStyle(section7Letter);
        const fontSize = Number.parseFloat(letterStyles.fontSize);
        const letterBounds = section7Letter.getBoundingClientRect();
        const guidesBounds = section7GuideContainer.getBoundingClientRect();
        section7MetricsContext.font =
            `${letterStyles.fontStyle} ${letterStyles.fontWeight} ${fontSize}px ${letterStyles.fontFamily}`;

        const fontMetrics = section7MetricsContext.measureText(section7Letter.textContent);
        const ascent = fontMetrics.fontBoundingBoxAscent || fontSize * 0.8;
        const descent = fontMetrics.fontBoundingBoxDescent || fontSize * 0.2;
        const baseline = letterBounds.top - guidesBounds.top +
            (letterBounds.height - ascent - descent) / 2 + ascent;
        const metricScale = fontSize / 1000;
        const positions = {
            "typo-ascender": baseline - 960 * metricScale,
            "cap-height": baseline - 720 * metricScale,
            "x-height": baseline - 432 * metricScale,
            baseline,
            "typo-descender": baseline + 240 * metricScale
        };
        const metricValues = {
            "typo-ascender": 960,
            "cap-height": 720,
            "x-height": 432,
            baseline: 0,
            "typo-descender": -240
        };

        const guideHeight = section7GuideContainer.clientHeight;
        for (const [metric, position] of Object.entries(positions)) {
            const displayedPosition = Math.max(0, Math.min(guideHeight - 1, position));
            const guide = section7TypeGuides.get(metric);
            guide.style.setProperty("--guide-y", `${displayedPosition}px`);
            guide.querySelector(".guide-value").textContent = String(metricValues[metric]);
        }

        const guideTop = section7GuideContainer.getBoundingClientRect().top;
        const ascenderPosition =
            section7TypeGuides.get("typo-ascender").getBoundingClientRect().top - guideTop;
        const descenderPosition =
            section7TypeGuides.get("typo-descender").getBoundingClientRect().bottom - guideTop;
        section7GuideContainer.style.setProperty("--width-top", `${ascenderPosition}px`);
        section7GuideContainer.style.setProperty(
            "--width-height",
            `${descenderPosition - ascenderPosition}px`
        );
    }

    function updateSection7Specimen() {
        const fontFamily = section7SelectedFontFamily;
        const width = Number(section7WidthControl.value);
        const request = ++section7FontRequest;
        section7Letter.style.fontFamily = fontFamily;
        section7Letter.style.fontVariationSettings = `"wdth" ${width}`;
        section7WidthProbe.style.fontFamily = fontFamily;
        section7WidthProbe.style.fontVariationSettings = `"wdth" ${width}`;

        const updateGuides = () => {
            if (request !== section7FontRequest || fontFamily !== section7SelectedFontFamily) {
                return;
            }
            updateSection7TypeGuides();
            updateSection7WidthGuides(width);
        };
        const glyph = section7Letter.textContent;
        const fontDescriptor = `16px "${fontFamily}"`;

        if (document.fonts.check(fontDescriptor, glyph)) {
            updateGuides();
            return;
        }

        document.fonts.load(fontDescriptor, glyph)
            .then(updateGuides)
            .catch((error) => {
                console.error("Unable to load section 7 specimen font:", error);
            });
    }

    function updateSection7FontControls() {
        const width = Number(section7WidthControl.value);
        const minimum = Number(section7WidthControl.min);
        const maximum = Number(section7WidthControl.max);
        const progress = ((width - minimum) / (maximum - minimum)) * 100;
        section7WidthOutput.textContent = String(width);
        section7WidthControl.style.setProperty("--range-progress", `${progress}%`);
        updateSection7Specimen();
    }

    function selectSection7Glyph(button) {
        const glyph = button.textContent;
        section7Letter.textContent = glyph;
        section7WidthProbe.textContent = glyph;
        section7GlyphButtons.forEach((glyphButton) => {
            glyphButton.setAttribute("aria-pressed", String(glyphButton === button));
        });

        const codePoint = glyph.codePointAt(0);
        const hexadecimal = codePoint.toString(16).toUpperCase().padStart(4, "0");
        const glyphInfo = {
            "glyph-name": glyph,
            "unicode-name": button.dataset.unicodeName,
            "unicode-decimal": String(codePoint),
            "unicode-hex": hexadecimal,
            "html-entity": `&#x${hexadecimal};`
        };
        Object.entries(glyphInfo).forEach(([name, value]) => {
            section7GlyphInfo.get(name).textContent = value;
        });

        updateSection7Specimen();
    }

    section7GlyphButtons.forEach((button) => {
        button.addEventListener("click", () => {
            selectSection7Glyph(button);
        });
    });

    const section7LooperSquares = Array.from(section7Looper.querySelectorAll(".looper-square"));
    const section7LooperWidths = [100, 250, 350, 500];
    const section7LooperBeatDuration = 60_000 / 70;
    let section7LooperInterval = null;
    let section7LooperStep = 0;

    function advanceSection7Looper() {
        section7LooperSquares.forEach((square, index) => {
            square.classList.toggle("active", index === section7LooperStep);
        });
        section7WidthControl.value = String(section7LooperWidths[section7LooperStep]);
        updateSection7FontControls();

        section7LooperStep = (section7LooperStep + 1) % section7LooperWidths.length;
    }

    function setSection7LooperEnabled(isEnabled) {
        section7LooperToggle.setAttribute("aria-pressed", String(isEnabled));
        section7LooperState.textContent = isEnabled ? "ON" : "OFF";
        section7Looper.classList.toggle("is-off", !isEnabled);
        if (section7LooperInterval !== null) {
            clearInterval(section7LooperInterval);
            section7LooperInterval = null;
        }
        if (isEnabled) {
            section7LooperStep = 0;
            advanceSection7Looper();
            section7LooperInterval = window.setInterval(
                advanceSection7Looper,
                section7LooperBeatDuration
            );
        }
    }

    section7LooperToggle.addEventListener("click", () => {
        setSection7LooperEnabled(section7LooperToggle.getAttribute("aria-pressed") !== "true");
    });
    section7WidthControl.addEventListener("input", updateSection7FontControls);
    section7FontStyleButtons.forEach((button) => {
        button.addEventListener("click", () => {
            section7SelectedFontFamily = button.dataset.fontFamily;
            section7FontStyleButtons.forEach((fontButton) => {
                fontButton.setAttribute("aria-pressed", String(fontButton === button));
            });
            updateSection7Specimen();
        });
    });

    const section7ResizeObserver = new ResizeObserver(() => {
        updateSection7TypeGuides();
        updateSection7WidthGuides(Number(section7WidthControl.value));
    });
    section7ResizeObserver.observe(section7Frame);
    const section7ControlsResizeObserver = new ResizeObserver(() => {
        const height = section7Controls.getBoundingClientRect().height;
        section7Components.style.setProperty("--section4-controls-height", `${height}px`);
        section7ToolRow.style.setProperty("--section4-controls-height", `${height}px`);
    });
    section7ControlsResizeObserver.observe(section7Controls);
    setSection7LooperEnabled(section7LooperToggle.getAttribute("aria-pressed") === "true");
    updateSection7FontControls();
}