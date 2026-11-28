
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const stopBtn = document.getElementById("stopBtn");
const downloadBtn = document.getElementById("downloadBtn");

const statusText = document.getElementById("status");
const timerText = document.getElementById("timer");
const preview = document.getElementById("preview");
const errorMessage = document.getElementById("errorMessage");
const fileInfo = document.getElementById("fileInfo");

let displayStream = null;
let microphoneStream = null;
let recordingStream = null;

let mediaRecorder = null;
let audioContext = null;
let audioDestination = null;

let recordedChunks = [];
let recordingBlob = null;
let recordingUrl = null;

let timerInterval = null;
let elapsedSeconds = 0;
let recordingMimeType = "video/webm";

const resolutionMap = {
    "720p": {
        width: 1280,
        height: 720
    },
    "1080p": {
        width: 1920,
        height: 1080
    },
    "1440p": {
        width: 2560,
        height: 1440
    }
};

const bitrateMap = {
    standard: 5_000_000,
    high: 12_000_000,
    ultra: 20_000_000
};

function updateStatus(text) {
    statusText.textContent = text;
}

function showError(message) {
    errorMessage.textContent = message;
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = seconds % 60;

    return [
        hours,
        minutes,
        remaining
    ].map(value => String(value).padStart(2, "0")).join(":");
}

function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (mediaRecorder?.state !== "recording") return;

        elapsedSeconds++;
        timerText.textContent = formatTime(elapsedSeconds);

    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function getSupportedMimeType() {
    const types = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm"
    ];

    return types.find(type => MediaRecorder.isTypeSupported(type)) || "";
}

async function getSettings() {
    const result = await chrome.storage.local.get("recordingSettings");

    return result.recordingSettings || {
        resolution: "1080p",
        fps: 60,
        quality: "high",
        audio: "both"
    };
}

async function createAudioTrack(settings) {
    const audioMode = settings.audio;

    if (audioMode === "none") {
        return null;
    }

    const audioTracks = [];

    if (audioMode === "both" || audioMode === "system") {
        const systemTracks = displayStream.getAudioTracks();

        audioTracks.push(...systemTracks);
    }

    if (audioMode === "both" || audioMode === "mic") {
        try {
            microphoneStream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 2
                },
                video: false
            });

            audioTracks.push(...microphoneStream.getAudioTracks());

        } catch (error) {
            throw new Error(
                "Microphone access failed. Check your microphone permissions."
            );
        }
    }

    if (audioTracks.length === 0) {
        return null;
    }

    audioContext = new AudioContext();
    audioDestination = audioContext.createMediaStreamDestination();

    for (const track of audioTracks) {
        const sourceStream = new MediaStream([track]);

        const source = audioContext.createMediaStreamSource(sourceStream);

        const gainNode = audioContext.createGain();

        gainNode.gain.value = 1;

        source.connect(gainNode);
        gainNode.connect(audioDestination);
    }

    if (audioContext.state === "suspended") {
        await audioContext.resume();
    }

    return audioDestination.stream.getAudioTracks()[0];
}

async function startRecording() {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
        return;
    }

    errorMessage.textContent = "";
    fileInfo.textContent = "";

    startBtn.disabled = true;

    try {
        const settings = await getSettings();

        const dimensions =
            resolutionMap[settings.resolution] || resolutionMap["1080p"];

        const fps = Number(settings.fps) || 30;

        displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: {
                width: {
                    ideal: dimensions.width
                },
                height: {
                    ideal: dimensions.height
                },
                frameRate: {
                    ideal: fps,
                    max: fps
                }
            },
            audio: settings.audio === "system" || settings.audio === "both"
        });

        const screenTrack = displayStream.getVideoTracks()[0];

        if (!screenTrack) {
            throw new Error("Unable to capture screen video.");
        }

        const audioTrack = await createAudioTrack(settings);

        recordingStream = new MediaStream([
            screenTrack,
            ...(audioTrack ? [audioTrack] : [])
        ]);

        const mimeType = getSupportedMimeType();

        recordingMimeType = mimeType || "video/webm";

        const bitrate =
            bitrateMap[settings.quality] || bitrateMap.high;

        const options = {
            videoBitsPerSecond: bitrate
        };

        if (mimeType) {
            options.mimeType = mimeType;
        }

        mediaRecorder = new MediaRecorder(recordingStream, options);

        recordedChunks = [];
        elapsedSeconds = 0;

        timerText.textContent = "00:00:00";

        mediaRecorder.ondataavailable = event => {
            if (event.data && event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = handleRecordingComplete;

        screenTrack.addEventListener("ended", () => {
            if (mediaRecorder?.state === "recording" ||
                mediaRecorder?.state === "paused") {
                mediaRecorder.stop();
            }
        }, { once: true });

        mediaRecorder.start(1000);

        updateStatus("Recording");
        startTimer();

        pauseBtn.disabled = false;
        stopBtn.disabled = false;

        startBtn.disabled = true;
        resumeBtn.disabled = true;
        downloadBtn.disabled = true;

    } catch (error) {
        cleanupStreams();

        startBtn.disabled = false;

        updateStatus("Ready to record");

        showError(error.message || "Unable to start recording.");
    }
}

function pauseRecording() {
    if (mediaRecorder?.state !== "recording") return;

    mediaRecorder.pause();

    pauseBtn.disabled = true;
    resumeBtn.disabled = false;

    updateStatus("Paused");
}

function resumeRecording() {
    if (mediaRecorder?.state !== "paused") return;

    mediaRecorder.resume();

    pauseBtn.disabled = false;
    resumeBtn.disabled = true;

    updateStatus("Recording");
}

function stopRecording() {
    if (!mediaRecorder ||
        mediaRecorder.state === "inactive") {
        return;
    }

    if (mediaRecorder.state === "paused" ||
        mediaRecorder.state === "recording") {
        mediaRecorder.stop();
    }

    pauseBtn.disabled = true;
    resumeBtn.disabled = true;
    stopBtn.disabled = true;

    updateStatus("Processing recording...");
}

function handleRecordingComplete() {
    stopTimer();

    recordingBlob = new Blob(recordedChunks, {
        type: recordingMimeType
    });

    if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl);
    }

    recordingUrl = URL.createObjectURL(recordingBlob);

    preview.src = recordingUrl;
    preview.load();

    downloadBtn.disabled = recordingBlob.size === 0;

    const sizeMB = (
        recordingBlob.size / (1024 * 1024)
    ).toFixed(2);

    fileInfo.textContent =
        `File size: ${sizeMB} MB | Format: WebM`;

    updateStatus("Recording completed");

    startBtn.disabled = false;
    pauseBtn.disabled = true;
    resumeBtn.disabled = true;
    stopBtn.disabled = true;

    cleanupStreams();
}

function cleanupStreams() {
    if (displayStream) {
        displayStream.getTracks().forEach(track => track.stop());
        displayStream = null;
    }

    if (microphoneStream) {
        microphoneStream.getTracks().forEach(track => track.stop());
        microphoneStream = null;
    }

    if (recordingStream) {
        recordingStream.getTracks().forEach(track => track.stop());
        recordingStream = null;
    }

    if (audioContext) {
        audioContext.close().catch(() => {});
        audioContext = null;
    }

    audioDestination = null;
}

function downloadRecording() {
    if (!recordingBlob || recordingBlob.size === 0) {
        showError("No recording available to download.");
        return;
    }

    const link = document.createElement("a");

    link.href = recordingUrl;

    const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-");

    link.download = `ScreenRecording-${timestamp}.webm`;

    document.body.appendChild(link);

    link.click();

    link.remove();
}

startBtn.addEventListener("click", startRecording);

pauseBtn.addEventListener("click", pauseRecording);

resumeBtn.addEventListener("click", resumeRecording);

stopBtn.addEventListener("click", stopRecording);

downloadBtn.addEventListener("click", downloadRecording);

window.addEventListener("beforeunload", () => {
    stopTimer();

    if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
    }

    cleanupStreams();

    if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl);
    }
});
