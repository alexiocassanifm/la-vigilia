# From eight seconds to a village

*The making of La Vigilia · Fire and Snow*

[Play the village](https://github.com/alexiocassanifm/la-vigilia/releases/latest) · [Build guide](build.md#browser-build) · [Sources and credits](#sources-and-credits)

Santa is about to fix the other end of his moustache. A reindeer leans into the mirror behind him. For a moment the audience knows something he doesn’t. Then his eyes move and his hand stops.

![Santa catches sight of the reindeer behind his shoulder in the workshop mirror](images/mirror.jpg)

*The last beat of the eight-second proof for Silent Night, Almost. The workshop mirror in the game plays a copy of this shot.*

## One camera in the workshop

The original production brief asked for a silent comedy. We started with the middle eight seconds of a proposed 32-second film. At 24 frames per second, that gave us 192 frames to establish the reflection, curl the moustache, bring the reindeer into view and let Santa notice it. The master frame was 1440 × 1080, a 4∶3 composition.

The mirror determined where the camera, the fingers and the muzzle could go. We rehearsed the move in Blender, checked the sight lines and reviewed short stretches without sound. A still could tell us that a fingertip touched the hair. Only playback could tell us whether the moustache seemed to yield to the pressure, or whether the audience had time to see the animal before Santa reacted.

We looked at the eyelids, fur and hand contact in small renders before committing to the full Cycles sequence. Sound came in layers. The brush of the fingers, the reindeer’s breath and a hoof on the floor helped mark the beats without dialogue. FFmpeg assembled the image sequence and stereo mix. The [picture](../village/reflection.mp4) and [sound](../village/reflection.m4a) travel separately in the browser edition.

## What happens if you walk out of the shot?

The next request changed the project. Could a visitor leave the workshop, walk through the village and come back to speak to Santa? A second prompt came from a game preview by Shikhar. It brought up a practical question about why eight seconds of film could take so long while an interactive world could appear to run instantly.

In the film we could spend minutes tracing the light for one frame. In a walk, the next frame depends on where a visitor turns. We kept the work that could be done in advance and gave the browser the decisions that depend on the visitor.

| Before a visit | During a visit |
| --- | --- |
| Python builds the village in metres. Blender assembles the meshes, materials, cameras and animation. | Three.js r180 draws the scene with WebGL 2 and follows the player through doorways and over the bridge. |
| Cycles bakes indirect light. Separate sampling passes measure visibility to the sky, moon and indoor lamps. | Shaders combine the stored light with moving shadows, a handheld lantern, reflections and changing weather. |
| The production tools prepare poses, sound recordings, speech cues and a looping fire volume. | The village clock, audio playback and player actions determine which pose or sample to use. |

We brought selected geometry from the proof into the village, including the reindeer and workshop fittings. [`mill.npz`](../village/mill.npz) holds that starting geometry. The [scene builder](../village/assemble.py) writes a mesh stream and a description of its contents. [`packet.py`](../village/packet.py) groups the data by object, and the [browser reader](../village/packet.js) reconstructs the buffers. The interactive Santa has his own face and animation rig.

![A snow-covered platform with an illuminated clock, timber walls and the waiting steam train](images/railway.jpg)

*At the station a visitor can board the train, look out of the carriage and switch to the engine.*

## A route for each review

We used the same short walk to judge successive versions. The bridge showed whether the cold sky and warm lanterns belonged together. Standing close to a house exposed repeating wood grain and perfectly straight snow. Looking through a window revealed whether the room had depth. Walking through the door tested whether the furniture, lighting and route made sense from inside.

We used Codex to write and run the Blender scripts, geometry tools, shaders, audio routines and browser tests. The creative direction came through play and conversation. Questions about the snow, the shape of the flames and the visibility of Santa’s lips led to specific shots we could review again. Capturing the same camera angle kept the comparison useful.

| Outside | Inside |
| --- | --- |
| ![A robin landing on a gloved hand by the bridge](images/robin.jpg) | ![Two chairs by the fireplace, a sleeping cat and a table set for hot chocolate](images/inn.jpg) |
| A landing needs a perch, a pause and a convincing point of contact. | The fireplace, the chair and the sleeping cat have to hold up from several seats. |

On the street, [joinery and roof details](../village/alpine.py) break up the outlines. [Timber, paving and ice maps](../village/workbench.py) carry the finer marks. The ground mesh gains detail near the viewer. Snow arrives in [showers](../village/squalls.js), with lulls between them. A depth map seen from above keeps flakes under cover out of the scene. Clear a patch of [frosted glass](../village/pane.frag) and watch the condensation return.

## Why the fire has depth

![The fire seen through the iron grate, with glowing embers underneath](images/hearth.jpg)

The hearth was a useful test because a visitor can lean towards it, walk sideways and work the bellows. A flame has to pass behind one log and in front of another. Its light should change the appearance of the brickwork.

We wrote a [small gas simulation](../village/cinders.cpp) that advances buoyancy, velocity and heat on a 144 × 60 × 120 grid. [`kindle.py`](../village/kindle.py) turns the simulation into 168 samples at 30 samples per second and blends the ends into a loop. The [fire shader](../village/combustion.frag) samples the volume along the viewing ray. The [bellows](../village/bellows.js), sparks, light and [crackle](../village/kindling.js) respond to the same action. The mobile site uses a smaller volume with the same timing.

**Try it.** Press **K** at the inn, choose the first seat and press **E**. Watch the leather fold and listen for the draft before the fire settles.

## Giving Santa a voice

![Santa at the desk, with wire spectacles, a lifted cheek and his gloved hand raised in greeting](images/workshop.jpg)

The first listening tests were about the voice. The close-up exposed a second question. Could someone watching without sound tell when the lips closed? Moving the jaw with loudness alone missed quiet consonants.

We gave each of the six recordings its own timing. [Audio analysis](../village/phonetics.py) samples the energy and frequency balance 60 times a second. [Hand-timed marks](../village/diction.js) in hundredths of a second describe lip contact, rounding, tongue and teeth. The [face model](../village/portrait.py) stores offsets for the lips, cheeks and eyelids. [Playback](../village/santa.js) combines those shapes with eye movement, gestures and the motion of the beard. Blender uses editable shape keys for the same performances.

**Try it.** Choose **Enter the workshop**, press **1** and then **Z**. Switch takes with **2** or **3** and languages with **L**. Watch each take close the mouth at different moments. The dialogue is prerecorded. Playback needs no microphone, key or speech service.

## Giving the visitor a part in the film

Press **J** and draw a star. The drawing has to survive the paper folding, Nora’s trip across the village and the moment Santa holds the sheet up to the camera. We kept the drawing as a texture and attached it to the paper at each handoff. The local film exporter steps through the [delivery route](../village/postroad.js) and [camera sequence](../village/epilogue.js), mixes the selected recording and uses [WebCodecs](../village/cinematograph.js) to encode a 45-second film on supported devices.

The message and artwork stay in the open page. The visitor can save the letter, photograph or film. The four wishes have written replies. The English and Italian editions share the same world, with separate captions, recordings and sign textures.

## Checking the experience

We checked the same sequence from the desktop and phone layouts, listened to both casts and viewed the spoken close-up with the sound off. The useful checks were often small. Did a hoof slide after landing? Did the tongue cross the lip? Did a change of voice move the subtitle to the wrong sentence? Could the village still open after moving it away from the production directory?

The [motion tests](../village/herd.test.mjs), [speech checks](../village/diction.test.mjs), [mesh round trip](../village/packet.test.mjs) and [Blender scene checks](../village/check_scene.py) let another person repeat those checks. The [build guide](build.md#checks) explains how to run them.

## Sources and credits

### Creative direction and visual studies

| Reference | What we took from it |
| --- | --- |
| *Silent Night, Almost*, the original production brief supplied by the project owner | The mirror gag, eight-second timing, winter palette, practical lighting and first delivery format. The later village grew out of the request for a first-person walk. |
| [OpenAI’s Astra introduction](https://openai.com/it-IT/index/introducing-gpt-6-3-astra/) and Sharif Shameem’s [Sutro Baths reconstruction](https://x.com/sharifshameem/status/2131470229683548483) and [two prompts](https://x.com/sharifshameem/status/2131472455046930477) | A benchmark for architectural scale, low camera placement, reflected light and the way motion makes a space feel occupied. |
| [Shikhar’s interactive project preview](https://x.com/xikhar/status/2131710174582960467) | The conversation that led to a walkable Christmas world. The post describes its own production tools and timing. |
| [Rovaniemi](https://en.wikipedia.org/wiki/Rovaniemi) and [log cabins](https://en.wikipedia.org/wiki/Log_cabin) | Winter light, roof profiles and the scale of timber buildings. |
| [Reindeer](https://en.wikipedia.org/wiki/Reindeer) and the Cairngorm Reindeer Herd’s [Furry Noses](https://www.cairngormreindeer.co.uk/2018/03/02/furry-noses/), [Velvet Antlers, Velvet Nose](https://www.cairngormreindeer.co.uk/2020/09/11/velvet-antlers-velvet-nose/) and [Okapi’s nose](https://www.cairngormreindeer.co.uk/2023/05/12/okapis-nose/) | Muzzle shape, the direction of short hairs near the nostrils and the texture of antler velvet. |
| [Facial expressions](https://en.wikipedia.org/wiki/Facial_expression), [beards](https://en.wikipedia.org/wiki/Beard) and [velvet](https://en.wikipedia.org/wiki/Velvet) | Eyelid and cheek movement, the fall of the beard and the response of the coat to light. |

The illustrations on this page come from the project’s own renders and game captures. The reference photographs, prompt screenshots and third-party videos remain outside this repository.

### Material used in the production

| Source | Where it appears |
| --- | --- |
| [MakeHuman Community model data](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) and OnlyTheGhosts’ *Old Eurasian Male* diffuse texture in the [CC0 skin collection](https://files.makehumancommunity.org/asset_packs/skins02/) | The base mesh, facial targets and skin used to develop the Santa in the rendered mirror shot. The speaking character at the desk uses the separate procedural model described above. |
| [Versilian Studios Chamber Orchestra 2, Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) · [CC0 dedication](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE) | Instrument samples, including strings and harp, in the mirror cue and [village music](../village/Voci/Noel.mp3). The production combined those samples with synthesized instruments and sound effects. |
| [Piano scores](../village/repertoire.js) and [instrument synthesis](../village/pianoforte.js) | *The Bridge of Stars*, *Reindeer Waltz* and an instrumental arrangement of Franz Xaver Gruber’s *Silent Night*. |
| [OpenAI.fm](https://www.openai.fm/) | Italian speech. Marin voices Nora, Ash voices Timo, and Santa’s three performances are Ash, Cedar and Ballad. |
| [ElevenLabs](https://elevenlabs.io/text-to-speech) | English speech. Remi voices Nora, Jesse voices Timo, and Mr. Claus is labeled **Claus** in the player. |
| [Qwen3-TTS VoiceDesign](https://github.com/QwenLM/Qwen3-TTS) | Two locally synthesized English performances for Santa, labeled **Ember** and **Frost**. |

The [Italian](../village/Voci/Piazza/lines.json) and [English](../village/Voci/en/Piazza/lines.json) dialogue indexes map the villagers’ lines to the recordings. Santa’s six takes have separate cue sheets in [Italian](../village/Voci/takes.json) and [English](../village/Voci/en/takes.json). These are synthetic voices. The repository contains the finished recordings, with no voice model weights or service credentials.

### Tools and bundled software

* [Blender Cycles sampling](https://docs.blender.org/manual/en/latest/render/cycles/render_settings/sampling.html) and [light baking](https://docs.blender.org/manual/en/latest/render/cycles/baking.html) cover the rendering techniques used for the proof and the village lighting.
* [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) provides the browser renderer. The bundled copy includes the [Three.js MIT notice](../village/vendor/three/LICENSE).
* [fflate 0.8.2](https://github.com/101arrowz/fflate/tree/v0.8.2) by Arjun Barrett decodes compressed game data. Its [MIT notice](../village/vendor/three/fflate.LICENSE) accompanies the library.
* [Bun](https://bun.sh/) bundles the browser code and runs tests. Python, NumPy, Pillow, SciPy and C++ support mesh, image, sound and lighting preparation. [FFmpeg](https://ffmpeg.org/) handles audio conversion and film assembly. The in-browser film desk uses the [WebCodecs API](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API).

The software notices apply to their respective libraries. For any public release or reuse of the recorded voices, check the terms associated with the original recordings and the intended use.
