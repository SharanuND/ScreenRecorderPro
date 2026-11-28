
# Screen Recorder Pro

A lightweight Chrome Extension built using HTML, CSS, JavaScript and Chrome Extension Manifest V3.

## Features

- Screen recording
- Browser tab recording
- Application window recording
- 720p, 1080p and 1440p target resolutions
- 30 FPS and 60 FPS target frame rates
- Standard, High and Ultra bitrate settings
- Microphone recording
- System/tab audio recording where supported
- Microphone and system audio mixing
- Pause and Resume
- Recording timer
- Video preview
- WebM video download

## Technologies

- HTML5
- CSS3
- JavaScript
- Chrome Extension Manifest V3
- MediaRecorder API
- MediaDevices API
- Web Audio API
- Chrome Storage API

## Project Structure

```text
ScreenRecorderPro/
│
├── manifest.json
├── popup.html
├── popup.css
├── popup.js
├── recorder.html
├── recorder.css
├── recorder.js
├── background.js
└── README.md
```

## Installation

1. Download or clone the project.
2. Open Google Chrome.
3. Navigate to chrome://extensions/.
4. Enable Developer mode.
5. Click Load unpacked.
6. Select the ScreenRecorderPro folder.
7. The extension will appear in Chrome.

## How to Use

1. Click the Screen Recorder Pro extension.
2. Select your preferred resolution.
3. Select your preferred frame rate.
4. Choose video quality.
5. Select audio recording options.
6. Click Continue to Recorder.
7. Click Start Recording.
8. Choose the screen, tab or window.
9. Allow the required audio permissions.
10. Record your screen.
11. Pause or resume whenever required.
12. Click Stop Recording.
13. Preview your video.
14. Click Download Recording.

## Important Notes

- Screen capture requires explicit user permission.
- Audio availability depends on the selected capture source.
- Microphone access requires permission.
- Actual recording resolution and frame rate depend on the display and system capabilities.
- Recordings are saved locally by the browser.
- Video output uses WebM format.
- Large recordings require sufficient memory and disk space.

## Privacy

Screen Recorder Pro does not upload recordings to any server.

All recording and processing take place locally in the browser.

## Version

1.0.0
