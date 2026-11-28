
const continueBtn = document.getElementById("continueBtn");
const message = document.getElementById("message");

const resolution = document.getElementById("resolution");
const fps = document.getElementById("fps");
const quality = document.getElementById("quality");
const audio = document.getElementById("audio");

async function loadSettings() {
    try {
        const saved = await chrome.storage.local.get("recordingSettings");

        if (!saved.recordingSettings) return;

        const settings = saved.recordingSettings;

        resolution.value = settings.resolution || "1080p";
        fps.value = settings.fps || "60";
        quality.value = settings.quality || "high";
        audio.value = settings.audio || "both";

    } catch (error) {
        message.textContent = "Unable to load settings.";
    }
}

continueBtn.addEventListener("click", async () => {
    message.textContent = "";
    continueBtn.disabled = true;

    const settings = {
        resolution: resolution.value,
        fps: Number(fps.value),
        quality: quality.value,
        audio: audio.value
    };

    try {
        await chrome.storage.local.set({
            recordingSettings: settings
        });

        await chrome.tabs.create({
            url: chrome.runtime.getURL("recorder.html")
        });

        window.close();

    } catch (error) {
        message.textContent = "Unable to open recorder. Please try again.";
        continueBtn.disabled = false;
    }
});

loadSettings();
