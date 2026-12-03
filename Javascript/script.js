const dateDisplay = document.querySelector(".date");
const hoursDisplay = document.querySelector(".time-hours");
const minutesDisplay = document.querySelector(".time-minutes");
const videoContainer = document.querySelector(".video-container");
const video = document.querySelector("#video");
const videoToggle = document.querySelector(".video-toggle");
const videoTimeDisplay = document.querySelector(".video-time");
const videoDurationDisplay = document.querySelector(".video-duration");
const videoProgressDisplay = document.querySelector(".video-progress");
const videoProgressBar = document.querySelector(".video-progress-bar");
const fontWidthControl = document.querySelector("#width-control");
const lineHeightControl = document.querySelector("#line-height-control");
const letterSpacingControl = document.querySelector("#letter-spacing-control");
const fontStyleButtons = document.querySelectorAll(".section2 .font-style-option[data-font-family]");
const widthValue = document.querySelector("#width-value");
const lineHeightValue = document.querySelector("#line-height-value");
const letterSpacingValue = document.querySelector("#letter-spacing-value");
const fontPreviews = document.querySelectorAll(".font-preview");
let renderedProgressAscii = "";
let videoToggleTimeout;
let hasStartedPlayback = false;
let selectedFontFamily = "Pirelli-BVar";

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
    const isPlaying = !video.paused && !video.ended;
    videoToggle.setAttribute("aria-label", isPlaying ? "Pause video" : "Play video");
    videoToggle.setAttribute("aria-pressed", String(isPlaying));

    clearTimeout(videoToggleTimeout);
    videoToggle.classList.remove("is-hidden");
    if (isPlaying) {
        videoToggleTimeout = setTimeout(() => {
            videoToggle.classList.add("is-hidden");
        }, 1000);
    }
}

function toggleVideo() {
    if (video.paused || video.ended) {
        video.play().catch((error) => {
            console.error("Unable to play video:", error);
        });
    } else {
        video.pause();
    }
}

function formatVideoTime(time) {
    if (!Number.isFinite(time) || time < 0) {
        return "00:00";
    }

    const totalSeconds = Math.floor(time);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (value) => String(value).padStart(2, "0");

    return hours > 0
        ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
        : `${pad(Math.floor(totalSeconds / 60))}:${pad(seconds)}`;
}

function updateVideoProgress() {
    const duration = video.duration;
    const hasDuration = Number.isFinite(duration) && duration > 0;
    const progress = hasDuration ? (video.currentTime / duration) * 100 : 0;

    videoTimeDisplay.textContent = formatVideoTime(video.currentTime);
    videoDurationDisplay.textContent = formatVideoTime(duration);
    videoProgressBar.value = String(progress);
    const handlePosition = Math.round((progress / 100) * 31);
    const progressAscii = `[${"=".repeat(handlePosition)}❚${"-".repeat(31 - handlePosition)}]`;
    if (progressAscii !== renderedProgressAscii) {
        videoProgressDisplay.replaceChildren(...Array.from(progressAscii, (character) => {
            const characterElement = document.createElement("span");
            characterElement.textContent = character;
            return characterElement;
        }));
        renderedProgressAscii = progressAscii;
    }
    videoProgressBar.disabled = !hasDuration;
}

videoToggle.addEventListener("click", () => {
    hasStartedPlayback = true;
    toggleVideo();
});
videoContainer.addEventListener("click", (event) => {
    if (!videoToggle.contains(event.target) && (!video.paused || hasStartedPlayback)) {
        toggleVideo();
    }
});
video.addEventListener("play", updateVideoToggle);
video.addEventListener("pause", updateVideoToggle);
video.addEventListener("ended", updateVideoToggle);
updateVideoToggle();
video.addEventListener("timeupdate", updateVideoProgress);
video.addEventListener("loadedmetadata", updateVideoProgress);
video.addEventListener("durationchange", updateVideoProgress);
videoProgressBar.addEventListener("input", () => {
    if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = (Number(videoProgressBar.value) / 100) * video.duration;
        updateVideoProgress();
    }
});
updateVideoProgress();
video.muted = true;
video.defaultMuted = true;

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

    function getLetterWidthWave(crest) {
        return section3Letters.map((letter, index) => {
            if (index === crest) {
                return maxLetterWidth;
            }

            const distanceToEdge = index < crest ? crest : section3Letters.length - 1 - crest;
            const distanceFromCrest = Math.abs(index - crest);
            return maxLetterWidth -
                ((maxLetterWidth - minLetterWidth) * distanceFromCrest / distanceToEdge);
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
            ...section3Letters.map((_, index) => getLetterWidthWave(index))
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
                scalableWidth += Math.max(
                    0,
                    bounds.width - metrics.horizontalPadding - metrics.horizontalMargins
                );
                scalableHeight = Math.max(
                    scalableHeight,
                    bounds.height - metrics.verticalPadding
                );
            });
            if (scalableWidth > 0) {
                widthFit = Math.min(widthFit, targetScalableWidth / scalableWidth);
            }
        });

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
        animationTo = getLetterWidthWave(crest);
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

updateFontPreviews();

const section4Keyboard = document.querySelector(".section4-keyboard");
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
            key(2), key(2), key(3)
        ],
        [
            key(4), ...letterKeys("ASDFGHJKL"),
            key(2), key(2), key(4)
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
            const cell = document.createElement("span");
            cell.className = "section4-keyboard-key";
            cell.style.gridColumn = `span ${segment.halfUnits}`;
            if (segment.letter) {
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

        const fontMetrics = section4MetricsContext.measureText("A");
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
        section4Letter.style.fontVariationSettings = `"wdth" ${width}`;

        const updateGuides = () => {
            if (request !== section4FontRequest || fontFamily !== section4SelectedFontFamily) {
                return;
            }
            updateSection4TypeGuides();
            updateSection4WidthGuides(width);
        };
        const fontDescriptor = `16px "${fontFamily}"`;

        if (document.fonts.check(fontDescriptor, "A")) {
            updateGuides();
            return;
        }

        document.fonts.load(fontDescriptor, "A")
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
    });
    section4ControlsResizeObserver.observe(section4Controls);
    updateSection4FontControls();
}