const handTrackingVideo = document.querySelector(".handtracking-video");
const handTrackingCanvas = document.querySelector(".handtracking-canvas");
const handTrackingContext = handTrackingCanvas.getContext("2d");
const handTrackingActivateButton = document.querySelector(".handtracking-activate");
const handTrackingOffButton = document.querySelector(".handtracking-off");
const handTrackingWidthControl = document.querySelector("#width-control");
const fingertipIndices = [4, 8, 12, 16, 20];
const minimumPinchRatio = 0.25;
const maximumPinchRatio = 2;
const defaultFontWidth = Number(handTrackingWidthControl.defaultValue);
let smoothedFontWidth = Number(handTrackingWidthControl.value);
let handTrackingStream = null;
let handTrackingFrame = null;
let handTrackingActive = false;
let lastProcessedVideoTime = -1;

if (!handTrackingContext) {
    throw new Error("Unable to create a canvas for hand tracking.");
}

function drawFingertips(landmarks) {
    handTrackingContext.fillStyle = "#f46404";
    handTrackingContext.strokeStyle = "#f46404";
    handTrackingContext.lineWidth = 1.5;

    const wrist = landmarks[0];
    const middleKnuckle = landmarks[9];
    const indexKnuckle = landmarks[5];
    const pinkyKnuckle = landmarks[17];
    const palmWidth = Math.hypot(
        (indexKnuckle.x - pinkyKnuckle.x) * handTrackingCanvas.width,
        (indexKnuckle.y - pinkyKnuckle.y) * handTrackingCanvas.height
    );
    const palmLength = Math.hypot(
        (middleKnuckle.x - wrist.x) * handTrackingCanvas.width,
        (middleKnuckle.y - wrist.y) * handTrackingCanvas.height
    );
    const palmCenter = {
        x: (wrist.x + middleKnuckle.x) / 2,
        y: wrist.y * 0.25 + middleKnuckle.y * 0.65
    };
    const palmCenterX = palmCenter.x * handTrackingCanvas.width;
    const palmCenterY = palmCenter.y * handTrackingCanvas.height;
    const palmRadius = Math.max(palmWidth * 0.28, palmLength * 0.22);

    handTrackingContext.save();
    handTrackingContext.beginPath();
    handTrackingContext.arc(palmCenterX, palmCenterY, palmRadius, 0, Math.PI * 2);
    handTrackingContext.clip();
    handTrackingContext.lineWidth = 1;
    handTrackingContext.beginPath();
    handTrackingContext.moveTo(palmCenterX - palmRadius, palmCenterY);
    handTrackingContext.lineTo(palmCenterX + palmRadius, palmCenterY);
    handTrackingContext.moveTo(palmCenterX, palmCenterY - palmRadius);
    handTrackingContext.lineTo(palmCenterX, palmCenterY + palmRadius);
    handTrackingContext.stroke();
    handTrackingContext.restore();

    handTrackingContext.setLineDash([]);
    fingertipIndices.forEach((index) => {
        const point = landmarks[index];
        const pointX = point.x * handTrackingCanvas.width;
        const pointY = point.y * handTrackingCanvas.height;
        const directionX = palmCenterX - pointX;
        const directionY = palmCenterY - pointY;
        const distance = Math.hypot(directionX, directionY);

        if (distance <= 7) {
            return;
        }

        const unitX = directionX / distance;
        const unitY = directionY / distance;
        handTrackingContext.beginPath();
        handTrackingContext.moveTo(pointX + unitX * 7, pointY + unitY * 7);
        handTrackingContext.lineTo(palmCenterX, palmCenterY);
        handTrackingContext.stroke();
    });

    handTrackingContext.beginPath();
    handTrackingContext.arc(palmCenterX, palmCenterY, palmRadius, 0, Math.PI * 2);
    handTrackingContext.stroke();

    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    handTrackingContext.beginPath();
    handTrackingContext.setLineDash([8, 6]);
    handTrackingContext.moveTo(
        thumbTip.x * handTrackingCanvas.width,
        thumbTip.y * handTrackingCanvas.height
    );
    handTrackingContext.lineTo(
        indexTip.x * handTrackingCanvas.width,
        indexTip.y * handTrackingCanvas.height
    );
    handTrackingContext.stroke();
    handTrackingContext.setLineDash([]);

    fingertipIndices.forEach((index) => {
        const point = landmarks[index];
        handTrackingContext.beginPath();
        handTrackingContext.arc(
            point.x * handTrackingCanvas.width,
            point.y * handTrackingCanvas.height,
            7,
            0,
            Math.PI * 2
        );
        handTrackingContext.fill();
        handTrackingContext.stroke();
    });
}

function updateFontWidthControl() {
    const width = Math.round(smoothedFontWidth);
    if (handTrackingWidthControl.value !== String(width)) {
        handTrackingWidthControl.value = String(width);
        handTrackingWidthControl.dispatchEvent(new Event("input", { bubbles: true }));
    }
}

function returnFontWidthToDefault() {
    const difference = defaultFontWidth - smoothedFontWidth;
    smoothedFontWidth = Math.abs(difference) < 0.5
        ? defaultFontWidth
        : smoothedFontWidth + difference * 0.06;
    updateFontWidthControl();
}

function updateWidthFromPinch(landmarks) {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const indexKnuckle = landmarks[5];
    const pinkyKnuckle = landmarks[17];
    const videoAspectRatio = (handTrackingVideo.videoWidth || handTrackingCanvas.width)
        / (handTrackingVideo.videoHeight || handTrackingCanvas.height);
    const distanceBetween = (first, second) => Math.hypot(
        (first.x - second.x) * videoAspectRatio,
        first.y - second.y
    );
    const palmWidth = distanceBetween(indexKnuckle, pinkyKnuckle);
    if (!Number.isFinite(palmWidth) || palmWidth < 0.01) {
        return;
    }

    const pinchRatio = distanceBetween(thumbTip, indexTip) / palmWidth;
    if (!Number.isFinite(pinchRatio)) {
        return;
    }

    const progress = Math.min(
        1,
        Math.max(0, (pinchRatio - minimumPinchRatio) / (maximumPinchRatio - minimumPinchRatio))
    );
    const minWidth = Number(handTrackingWidthControl.min);
    const maxWidth = Number(handTrackingWidthControl.max);
    const targetWidth = minWidth + progress * (maxWidth - minWidth);
    smoothedFontWidth = pinchRatio <= minimumPinchRatio
        ? minWidth
        : smoothedFontWidth + (targetWidth - smoothedFontWidth) * 0.4;
    updateFontWidthControl();
}

function showHandTrackingResults(results) {
    if (!handTrackingActive) {
        return;
    }

    const detectedHands = results.multiHandLandmarks ?? [];
    handTrackingContext.save();
    handTrackingContext.clearRect(0, 0, handTrackingCanvas.width, handTrackingCanvas.height);
    handTrackingContext.translate(handTrackingCanvas.width, 0);
    handTrackingContext.scale(-1, 1);
    if (detectedHands.length > 0) {
        const handLandmarks = detectedHands[0];
        drawFingertips(handLandmarks);
        updateWidthFromPinch(handLandmarks);
    } else {
        returnFontWidthToDefault();
    }
    handTrackingContext.restore();
}

function stopHandTracking() {
    handTrackingActive = false;
    if (handTrackingFrame !== null) {
        cancelAnimationFrame(handTrackingFrame);
        handTrackingFrame = null;
    }
    if (handTrackingStream) {
        handTrackingStream.getTracks().forEach((track) => track.stop());
        handTrackingStream = null;
    }
    handTrackingVideo.pause();
    handTrackingVideo.srcObject = null;
    handTrackingContext.clearRect(0, 0, handTrackingCanvas.width, handTrackingCanvas.height);
}

if (typeof Hands !== "undefined") {
    const hands = new Hands({
        locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6
    });
    hands.onResults(showHandTrackingResults);

    async function processHandTrackingFrame() {
        if (!handTrackingActive) {
            return;
        }

        if (handTrackingVideo.readyState >= 2 && handTrackingVideo.currentTime !== lastProcessedVideoTime) {
            lastProcessedVideoTime = handTrackingVideo.currentTime;
            try {
                await hands.send({ image: handTrackingVideo });
            } catch (error) {
                console.error("Failed to process hand tracking frame:", error);
                stopHandTracking();
                handTrackingOffButton.hidden = true;
                handTrackingActivateButton.hidden = false;
                handTrackingActivateButton.disabled = false;
                handTrackingActivateButton.textContent = "HAND TRACKING ERROR - TRY AGAIN";
                return;
            }
        }

        if (handTrackingActive) {
            handTrackingFrame = requestAnimationFrame(processHandTrackingFrame);
        }
    }

    handTrackingActivateButton.addEventListener("click", async () => {
        handTrackingActivateButton.disabled = true;
        handTrackingActivateButton.textContent = "ACTIVATING...";

        try {
            handTrackingStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user",
                    width: handTrackingCanvas.width,
                    height: handTrackingCanvas.height
                }
            });
            handTrackingVideo.srcObject = handTrackingStream;
            await handTrackingVideo.play();
            handTrackingActive = true;
            lastProcessedVideoTime = -1;
            handTrackingFrame = requestAnimationFrame(processHandTrackingFrame);
            handTrackingActivateButton.hidden = true;
            handTrackingOffButton.hidden = false;
        } catch (error) {
            console.error("Failed to start hand tracking camera:", error);
            stopHandTracking();
            handTrackingActivateButton.disabled = false;
            handTrackingActivateButton.textContent = "CAMERA ERROR - TRY AGAIN";
            handTrackingActivateButton.title = "Allow camera access and try again. Camera access requires HTTPS or localhost.";
        }
    });

    handTrackingOffButton.addEventListener("click", () => {
        stopHandTracking();
        handTrackingOffButton.hidden = true;
        handTrackingActivateButton.hidden = false;
        handTrackingActivateButton.disabled = false;
        handTrackingActivateButton.textContent = "ACTIVATE HAND TRACKING";
        handTrackingActivateButton.removeAttribute("title");
    });
} else {
    console.error("MediaPipe Hands failed to load.");
    handTrackingActivateButton.disabled = true;
    handTrackingActivateButton.textContent = "HAND TRACKING UNAVAILABLE";
}
