
chrome.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === "install") {
        await chrome.storage.local.set({
            recordingSettings: {
                resolution: "1080p",
                fps: 60,
                quality: "high",
                audio: "both"
            }
        });
    }
});
