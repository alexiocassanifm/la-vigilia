# Building La Vigilia

[Home](../README.md) · [Controls](play.md) · [Production notes](production.md) · [Source tree](../village/)

## Browser build

Start the first command in the repository root. Run the remaining commands inside `village/`. The browser build uses Python 3.12 with LZMA support, Bun and FFmpeg. It reads the bundled meshes, textures, recordings and lighting data. Blender is optional for this build. Three.js r180 and fflate 0.8.2 are in `vendor/three` with their [Three.js](../village/vendor/three/LICENSE) and [fflate](../village/vendor/three/fflate.LICENSE) notices.

```sh
cd village
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 build.py
```

Open `visit.html` for the village and `voices.html` for the audio edition. The application uses no cloud endpoint or remote script. After editing voice takes, run `python3 phonetics.py` before building again.

On the first build, `geometry.py` extracts `world.raw.xz` into `world.raw`. The latter is a local working copy. A build leaves an existing working copy alone. After pulling a different mesh archive, move any local `world.raw` you want to keep out of the directory, then run `python3 geometry.py` with no working copy present. To commit a new Blender export, update the lighting data below, run `python3 geometry.py --pack` and commit the archive together with the corresponding scene files.

### Static hosting

```sh
python3 build.py --web
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Visit `http://127.0.0.1:8080/`. The optional query `?lang=en` or `?lang=it` selects a starting language. `?lang=en#voices` loads the English listening page. Stop the local server with Control-C.

The site uses a single route for all screen sizes. A coarse primary pointer or the browser's data saving preference selects the pocket asset set. Append `?assets=full` or `?assets=pocket` to request a specific set. Combine settings as `?lang=en&assets=pocket`. The renderer still responds to graphics settings while you play.

Both sets share geometry, animation timing, sound and the stamps. The pocket set uses smaller texture maps and a 96 × 40 × 80 fire field at the same time sampling rate. `sampling.py` prepares these assets for HTTP delivery. The single-file edition scales its maps on touch devices after opening the file and keeps the full fire field. Changing the asset set requires reloading the page.

For static hosting, extract `site.zip` into one HTTP or HTTPS directory, preserving the relative paths of `index.html` and `media/`. Use an ordinary JavaScript MIME type for the script. Keep the index revalidatable. The content hashes in media filenames allow long cache lifetimes. The standalone HTML remains the simplest choice for direct file access.

### Languages and voice assets

* `words.js` contains the English equivalents of the Italian interface and handles language choice. `surface.py` draws the sign textures in `maps/leaves.png` and `maps/leaves.en.png`. Keep the UV layout consistent between both atlases.
* `Voci` holds the Italian recordings. `Voci/en` holds their English counterparts. Each `Piazza/lines.json` maps dialogue keys to captions. Keep the keys paired across languages and store each clip as `<speaker>-<key>.mp3`. `piazza.py` samples the recorded energy at 60 Hz. `greetings.js` schedules the lines, spatializes playback and drives jaw motion.
* The Italian cast uses OpenAI.fm, with Marin as Nora, Ash as Timo and three Santa performances labeled Ash, Cedar and Ballad. The English cast uses ElevenLabs for Nora (Remi), Timo (Jesse) and Santa's first take (Mr. Claus, labeled Claus in the player). Ember and Frost are locally synthesized performances using Qwen3-TTS VoiceDesign. Rebuilding does not run a speech model.
* Santa's six caption segments are in `phrasing.js`. Match their start times to each recording in `phonetics.py`. Each take has its own mouth curve and word timing. In `diction.js` the numbers denote centiseconds in each recording. Align the lip contacts, tongue, vowels and dental sounds when replacing audio. `portrait.py` defines the face and stores local vertex offsets. `expressions.js` applies those fields during playback. The active sentence is mapped to the same gesture in `santa.js`.
* `soundroom.js`, `soundroom.html` and `soundroom.css` provide the listening view. `stagebook.js` starts the standalone player. Portraits use the village renderer.
* The language controls operate in the interactive browser editions. The Blender timeline plays English first and Italian second. Native signs use Italian.

## Blender

Open `La-Vigilia-Fuoco-e-neve.blend` in Blender 5.3 or generate `Vigilia.blend` with the tools below. The **La Vigilia** scene opens on the bridge. Find the building views in **Photographs**. Try **The feeding tray**, **Midnight** at frame 565, **Ginger**, **Engine view**, **Inn counter**, **Bakery interior** and **Ivory and brass**. The cameras attached to the train follow its motion.

The **La Bottega** scene has the desk performance and its 24 fps timeline. Use the **Across the desk** camera for a close-up. The English markers are at frames 25, 385 and 733. The Italian markers are at 1105, 1465 and 1813. The Smile, Head and Lids meshes use relative shape keys with editable animation curves. Textures and sound data are packed. Keep the `Voci` folder next to the file when unpacking or replacing audio referenced by the sequencer.

Render frames **241**, **529** and **961** for snow, clear sky and returning snowfall. In the village frame **574** places the northern lights over the bridge. **Winter sky** contains the emission curtains. **Falling snow** and **Beyond the glass** contain render-only geometry. The **Snowfall** value controls the number of visible flakes. `bun blocking.mjs` samples the weather for `flurries.json` along with movement for the village, train, birds, reindeer, piano and sleigh. Run it before final assembly when changing those curves.

For a walking shot with the lantern, choose the **La luce del ponte** scene. The **Across the bridge** camera follows the crossing from frames **409–720**. The lantern and camera are isolated in the **Lamplight** collection in this scene. The village scenery and its animation are shared.

The native scenes use Cycles. The browser drives its own lighting, weather presets, depth of field, interactions, sound and guided cameras. Reflections, fire and atmospheric response differ between renderers.

The coordinate system is measured in metres with Z up. The static passes require SciPy and a C++17 compiler. Install SciPy with `python3 -m pip install scipy==1.15.3` in the active environment. The workshop has its own local origin at the desk. Use the following build order after editing meshes or animation. Replace `blender` with the executable path if needed.

```sh
python3 phonetics.py
blender -b --factory-startup --python-exit-code 1 -P assemble.py -- preview
bun blocking.mjs
bun puppet.mjs
blender -b --factory-startup --python-exit-code 1 -P assemble.py
python3 lampmaps.py 3584 128 6
python3 sunbox.py 4096 128 6
blender -b --factory-startup --python-exit-code 1 -P assemble.py -- indirect 1440 192
python3 diffusion.py
python3 build.py
```

The static lighting pass requires NumPy, Pillow, SciPy and a C++17 compiler on macOS or Linux. Set `CXX` to an alternative compiler if needed. The three arguments of `lampmaps.py` for the interiors and `sunbox.py` for the exterior specify the atlas edge, samples per texel and CPU threads. Use `python3 sunbox.py 2048 12 4` for look development. The packaged atlas, supplementary UV coordinates and per-vertex visibility data match the included scene. Recompute them after changing geometry or light placement.

The indirect pass bakes diffuse light paths in Cycles. Its arguments set the edge of the ground map and samples per texel. Run `diffusion.py` after baking to encode the indirect RGB field and the projected window light mask as `maps/alpenglow.png`. The intermediate `indirect.npy` is only needed during this step.

The Blender output is `Vigilia.blend`. The first Blender pass exports the runtime meshes. The two Bun scripts sample village animation and the performances at the desk. The final Blender pass packs the source assets and motion. The renderer uses Cycles. The browser uses its own real-time lights, depth of field, fire and reflections.

## Project map

* `cinders.cpp` evolves the gas field. `python3 kindle.py` uses clang++ with C++17 and packs the loop for `convection.js`, `combustion.frag` and the Cycles volume in `glow.py`. `firewood.py` and `furnace.frag` define the fuel and embers.
* `bellows.js` animates the hinged boards, leather and the hands on the handles. `fireside.js` frames the six seats at the inn. `kindling.js` synthesizes the draft and two layers of crackle in stereo with independent loop lengths.
* `loom.py` generates material maps. `fabrics.py`, `kitchen.py`, `trades.py` and `cabaret.py` model the furniture, tableware, equipment and instruments. `needlework.frag` handles the surface detail. `machinery.js` and `recital.js` handle the moving parts. `repertoire.js` contains the score for `pianoforte.js`.
* `railway.py` and `line.js` describe the mountain railway. `herd.js`, `songbirds.js`, `ginger.js`, `festoons.js` and `moonpath.js` describe articulated motion. `divide.py` builds mountain terrain. Regenerate its shadow field with `python3 escarpment.py` after a preview export that alters the peaks.
* `cinema.js` stages the letter on the film desk. `epilogue.js` defines the last shot and the camera timeline. `soundtrack.js` combines the instrumental and Foley recording in `winterletter.mp3` with the selected performances. `cinematograph.js` drives the two local encoders, and `filmstrip.js` assembles an MP4 with integer time scales, an audio edit and interleaved audio and picture. Where raw AAC decoding is available, the encoder aligns a decoded sample of the overture with the original mix to measure the priming interval. No server rendering or external media libraries are required.
* `mailroom.js` handles drawing and editing. `letterpress.js` draws the paper and illustrations. `origami.js` and `quill.js` animate the desk, paper and nib. `postroad.js` and `dispatch.js` direct Nora and Santa. `vellum.js` binds the drawing to the sheet in Santa’s hand.
* `survey.js` draws the map. `postage.js`, `stationery.js` and `correspondence.js` paint the stamps and cards. `journey.js` and `promenade.js` use the music and foley mix in `promenade.mp3`. `packet.py` and `packet.js` encode and read the mesh stream. `delivery.py` and `delivery.js` split and load the site assets.

* `atelier.py`, `toys.py`, `hearth.py` and `sitting.py` define the room, character and props. `shade.py` computes short-range ambient occlusion. `studio.py` configures the native cameras, lights, sound strips and animation curves.
* `joinery.py`, `frontages.py`, `displays.py`, `woodshop.py`, `shores.py` and `timberline.py` model the facades, miniature interiors, furniture, riverbanks and snow-covered trees. `optical.py` controls physical lights, precipitation, lenses and optical compositing in Cycles.
* `interiors.py` defines the furnished rooms, local light positions, collision bounds and doorways. `visits.js` moves the player between the street and a room. `lampmaps.py` computes the interior light atlas and vertex visibility. `hall.frag` shades the lamps, fire and furnishings.
* `frostflowers.py` creates the crystal and weathering textures. `looking.js` picks the window under the pointer, manages the reflected camera and records strokes. `pane.frag` renders the glass, refraction, condensation and wipe marks. The live planar reflection follows the nearest suitable pane on High and Ultra.
* `alpine.py` defines the roof details, snowdrifts, tree line and branch positions. `fauna.py`, `apprentices.py` and `express.py` build the moving pieces. `wildlife.js` and `procession.js` describe poses shared by the browser and the Blender timeline. `blocking.mjs` samples poses at 12 Hz and stores quaternion motion in `cycles.json`.
* `mill.py`, `valley.py`, `village.py`, `street.py`, `grove.py`, `sled.py` and `residents.py` describe the village. `mill.npz` contains the reference scene geometry used by these generators. `motion.py` and `north.py` set up the outdoor Blender scene.
* `stage.js`, `santa.js`, `workshop.js` and `listening.js` handle character movement, the mirror, navigation and playback. `engine.js` and the shader files control the real-time picture. `sounds.js` mixes voices, the score and procedural ambience.
* `lamp_bearer.py` builds the handheld lantern and its glove. `wayfarer.js` places the light in the scene. The lantern shares a two-view shadow map with Timo. The handheld light rests while riding or visiting a room.
* `lights.js` sets up lantern and moon shadow cameras and associates the nearest bulbs with each bauble. `paving.js` subdivides ground tiles near the viewer. `haze.js` and `volume.frag` integrate smoke and light shafts over the depth of the visible scene. `plumes.js` animates trail puffs, animal breath, branch powder and vapor in doorways. `shutter.js` and `shutter.frag` reproject previous samples and reject disoccluded pixels.
* `squalls.js` controls the timing and wind velocity. `weather.js`, `flakes.vert` and `flakes.frag` render snow in space around the viewer. A depth map looking down on the outdoor scene masks flakes beneath roofs and branches. The indoor glazing uses the same weather values in `atelier.frag`. Outdoor speech drives a local puff of condensation from the mouth, with its initial velocity and decay in `weather.js`.
* `walk.js`, `trails.js`, `neighbors.js`, `ride.js`, `traces.js`, `weather.js` and `wishes.js` handle the shared controls, outdoor characters and interactions. `page.html` and `visit.css` contain the interface.
* `Voci/Noel.mp3` is the score. `reflection.mp4` and `reflection.m4a` form the mirror screening. Preserve both files when building.
* `sunbox.py` and `sunbox.cpp` store the diffuse sky, local light and moon visibility in the red, green and blue channels of `maps/penumbra.webp`. The browser does its own shading, glass, reflection passes and depth-based focus. Native Cycles scenes use independent ray tracing and lighting. The two renderers differ in colour, reflections and atmospheric response.
* The maps are ready to use. Use `python3 workbench.py` to generate the timber, paving and ice textures. Optional texture generation with `surface.py` requires SciPy and the Baskerville and Copperplate fonts supplied on macOS.

## Checks

Run the browser checks in `village/` with the Python environment active. The first command makes the mesh available even if you have yet to build the player.

```sh
python3 geometry.py
for test in *.test.mjs; do bun "$test" || exit 1; done
```

For the optional native checks, pass the path to the extracted or generated Blender file.

```sh
blender -b Vigilia.blend --python-exit-code 1 -P check_scene.py
```

Append `-- audio picture` to the last command to render a test frame and export the soundtrack to the working directory.
