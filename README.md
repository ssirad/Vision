# Vision

A simple, animation-only 3D space for directing scenes, a bit like Blender but much easier to use. It works on phones, computers and Apple Vision Pro.

- **Block a scene:** add people, cameras with real lenses, set pieces (bed, table, chair, sofa, lamp, door, window…) and floor marks. Drag them where you want.
- **Direct with an AI agent:** write or say "Mara walks to the window, says 'Is anyone there?' and waves. Cam A follows her" and the scene animates. The agent can also write the directing prompt for you from a rough idea.
- **Scan the space:** film or photograph a room. People and objects are recognised and placed in 3D where they are in the shot, and people's movement becomes animated actors. This runs on the device, so nothing is uploaded.
- **Live camera:** recognises people in real time and records their movement.
- **Timeline:** one track per actor and camera, with keys and actions (walk, run, sit, wave, talk, dance…).
- **Inside mode:** step into the scene in first person. The panels float in 3D and you grab them, and the objects, with your hand or finger. It has lenses, lock/return viewpoint and a Rec button that captures your camera move.
- **Voices:** actors speak their lines with ElevenLabs voices, or with the device voice when no key is set.
- **Export:** record the scene as a video (with voices) and save or open projects as JSON.

## Run it locally

```bash
cd vision
python3 -m http.server 8000
# open http://localhost:8000
```

The live camera, motion sensors and install prompts need **HTTPS**. GitHub Pages provides that.

## On the phone

- **Edit / Camera** at the top switches mode.
- **Edit** toolbar: menu, add, turn left and right (hold), delete, undo, agent, timeline, play. Drag on the slim bar to scrub.
- **Camera** mode opens the back camera and recognises people and objects live. **Scan room** puts what it sees in the scene; **Record people** captures how they move. The live camera needs HTTPS (GitHub Pages is fine). Where it is blocked, take a photo or video instead.
- Landscape works too: the menu and panels open on the right.

## Record people

Choose **Record webcam** on desktop or **Record camera** on a phone.
Allow camera access, choose **Start recording**, perform the take, then choose
**Stop**.
Keep the camera steady and the performer's feet in frame. **Settings → Scene
Pool** shows the take's analysis, including coverage and cues such as turns,
raised arms, a lowered stance or tracking gaps. Vision then adds the captured
motion as editable actor tracks and plays the scene.

The recording is processed in the browser. Recorded clips and video uploads use
[MediaPipe Pose Landmarker Heavy](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task) with a Lite fallback. The heavier model is
loaded only when analyzing a recording or upload. Joint filtering, short-gap
interpolation and planted-foot correction help stabilize the motion. If a body
part is hidden, the animation can only estimate its movement. Take summaries
and actor motion save with the scene. The source clip is not uploaded or saved
to the project file.

## Record moves

The app starts empty, like a new Blender file. Add something with **+** (phone) or the left bar (computer). Then press **Rec** (the red dot): the timeline plays and whatever you drag is recorded as it moves, with keys every couple of frames. People walk or run automatically while they move and turn to face where they go. Press the dot again to stop, then play it back. Recording again over the same time replaces that object's move. **Load demo scene** in Settings brings back the example.

## Sounds and voices (ElevenLabs)

1. Sign in at elevenlabs.io, open **Developers › API keys** (https://elevenlabs.io/app/developers/api-keys) and create a key. Give it access to **Text to Speech**, **Sound Effects** and **Voices** (read).
2. In the app: Menu › Settings, paste the key under **Voices (ElevenLabs)** and press Save. The key stays in your browser only.
3. **Voices:** each actor gets an ElevenLabs voice automatically (George, Sarah, Roger, Laura, Charlie, Alice, Callum, Matilda, Liam, Jessica, Brian, Harry, River, Eric, Will, Chris). Pick another in Selected › Voice. Lines play at their time and end up in recorded videos.
4. **Sounds:** Menu › Sounds. Pick one (door slams, footsteps, rain, thunder…) or describe any sound, choose a length and press **Add at playhead**. ElevenLabs makes it once (model `eleven_text_to_sound_v3`) and the app keeps it in the browser, so replays cost nothing. You can also tell the agent: "sound of a door slams at 3 s".
5. Without a key, the app plays simple built-in sounds and the device voice.

## Put it on GitHub Pages

1. Create a new repository on GitHub, for example `vision`.
2. Upload every file in this folder, including `.nojekyll`.
   - Website: **Add file › Upload files**.
   - Command line: `git init && git add . && git commit -m "Vision" && git branch -M main && git remote add origin https://github.com/YOUR-NAME/vision.git && git push -u origin main`
3. Go to **Settings › Pages**, set **Source: Deploy from a branch** and **Branch: main / (root)**, then save.
4. After a minute the app is live at `https://YOUR-NAME.github.io/vision/`.

GitHub Pages is free for public repositories. A private repository needs a paid plan to use Pages.

## Install it as an app

- **iPhone (Safari):** Share › **Add to Home Screen**
- **Android (Chrome):** menu › **Install app**
- **Windows / Mac (Chrome or Edge):** the install icon in the address bar. It then opens in its own window like a normal program.

## Apple Vision Pro

1. On Vision Pro, open the GitHub Pages address in **Safari**. visionOS 2 or later is needed, because WebXR is on by default there.
2. Tap **Glasses**, or Scene › *Life size* / *Tabletop*, to enter the scene in immersive mode.
3. Look at a panel or an object and **pinch** to grab it, move your hand, then let go. The Director, Add, Selected and Timeline panels float around you.

On visionOS, WebXR supports immersive **VR**. It does not yet support AR passthrough, so the scene surrounds you. Meta Quest works the same way, with passthrough AR.

## AI agent (Claude)

Open **Scene › AI director** and paste an Anthropic API key. You can get one at https://console.anthropic.com. The key is saved only in your browser's local storage and is sent only to `api.anthropic.com`. Don't put it in the code or in the repository. Without a key, an offline director understands simple lines such as "Leo walks to the chair and sits".

## Voices (ElevenLabs)

1. Create an API key at https://elevenlabs.io (Profile › API keys).
2. In **Scene › Voices (ElevenLabs)**, paste the key and save. You can also set a default voice ID, copied from the ElevenLabs Voice Library, and the model (default `eleven_multilingual_v2`).
3. Give each actor its own voice in **Selected › Voice** by pasting a voice ID.
4. Add lines in **Selected › Lines**, or let the agent write them ("Mara says 'Hello'"). Lines play during playback and are included in recorded videos.
5. *Speak the director's replies* makes the agent answer out loud.

Keys you paste are stored in the browser of whoever uses the app. This is meant for personal use. If you publish the app for other people, they need their own keys, or you need a small server that holds the keys.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole app (UI, 3D, agent, scan, XR) |
| `lib/` | three.js 0.170 (MIT) |
| `mp/` | MediaPipe Tasks Vision 0.10.21 (Apache 2.0), with the pose landmarker lite and EfficientDet-Lite0 models |
| `manifest.webmanifest`, `sw.js`, `icons/` | Installable app and offline cache |

## Notes

- Positions from a scan are estimates from one camera. For best results, hold the phone upright and level at the height you choose, and keep people head to feet in the frame.
- Projects are saved automatically in the browser. Use **Save project** to keep a file.

## HeroUI interface (computer layout)

The top bar, the agent sidebar, the Selected panel and the Scene settings on the computer are built with [HeroUI](https://heroui.com) (React) in `ui/`. The built files are committed in `assets/`, so GitHub Pages needs no build step. After changing anything in `ui/src`, rebuild:

```bash
cd ui
npm install
npm run build
```

The phone layout and the 3D engine stay in `index.html`. If `assets/vision-ui.js` does not load, the app falls back to the classic computer layout.
