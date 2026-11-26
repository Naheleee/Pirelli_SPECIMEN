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
const fontStyleButtons = document.querySelectorAll(".font-style-option");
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
updateFontPreviews();