# Visiting the village

[Download the game](https://github.com/alexiocassanifm/la-vigilia/releases/latest) · [Home](../README.md) · [Production notes](production.md)

## Walk

| Control | Action |
| --- | --- |
| WASD, arrows, Shift | Walk, turn, walk faster |
| Drag, double-click, Escape | Look around, capture the pointer, release it |
| E or the action on screen | Interact, greet, enter or leave |
| M | Open the illustrated map |
| C | Controls, language, sky, graphics, motion and voice settings |
| N | Cycle through variable weather, snow, aurora and dawn |
| B | Toggle frost, wet surfaces and footprints |
| H | Light the handheld lantern or put it away outside |
| J | Write a letter to Santa or revisit his reply |
| K | Sit by the fireplace or return to your previous view |
| P | Take a picture |
| G | Guided tour |
| 1, 2, 3 | Listen to a voice at Santa’s desk |
| Z | Toggle the close-up during a recording |
| L, V, F | Switch languages, mute sound, toggle fullscreen where supported |
| R | Return to the bridge |

On touchscreens use the circle on the left to walk. Drag on the right to look around. Tap the action shown as you approach a place, an animal or a villager. **Reduce motion** limits automatic camera movement. In the 102-second tour, Space pauses, the arrow buttons change stops and the timeline seeks. Escape returns to the previous view. The tour plays in the live 3D world.

### Around the village

* **M → Album** opens twelve illustrated clues. Select a stamp, then **Go to stop**. Complete the action there to collect it. The album can be saved as a 2480 × 3508 PNG. Complete the set to unlock the gold stamp for your postcards.
* **M → Close-up views** takes you to the robin, the reindeer, the hare, the squirrel, the toy train or midnight. Offer seeds to the robin. Wait for Cinnamon and Frost on the bridge to offer a carrot. Ring the bell in the square for the midnight flight.
* **The Station** is on the mountain railway. Board with **E**. Use **T** to switch between the open carriage and the engine. Look around as you ride. **E** or Escape returns to the platform. The smaller train circles the Christmas tree. The sleigh takes a different route above the roofs.
* **M → Windows** visits the displays. Tap the glass, draw a path through the frost or press **E**. Condensation returns gradually. To turn the camera, start a drag outside the glass.
* **M → Interiors** leads to the workshop, bakery, post office, inn, harbor, weaving mill, pottery studio and tavern. You can also walk in through the front door. **E** at the door or Escape takes you outside. The workshop entrance leads to Santa in a separate room behind the toy display.
* Try the planetarium at the harbor, weave a pattern or glaze a vase. At the inn, pet Ginger on the armchair, then approach the hearth to stoke it. The bakery oven, pottery kiln and Santa's fireplace also respond to **E**.
* At the tavern piano use **1** through **0** or press the keys on the instrument. Move along the keyboard with the arrows. Space pauses the music roll. **T** changes pieces. The program includes *The Bridge of Stars*, *Reindeer Waltz* and an arrangement of *Silent Night*. Use **E** or Escape to stand up.
* Face Timo or Nora and press **E** to say hello or reply. The greeting waits for the current line to finish. Post a letter and watch Nora deliver it. Disable **Village voices** to retain captions without the neighbors' voices.
* At the desk choose **Listen to Santa**. Press **Z** or **Close-up** for a closer view of his face. **1**, **2** and **3** select performances. Switch voices or languages to hear the current sentence again. **Voice only** isolates speech. Space plays or pauses when the canvas has focus. The mirror screens the short film.
* To listen without 3D, open the village with `#voices` or `#voci` at the end of its URL. Select a character and a line. Left and right step between recordings. **L** switches language. The player also opens when WebGL 2 is unavailable.

### By the fire

Choose **The fireplace** on the title screen or under **C**. Move the pointer or tap once to reveal the controls. The left and right arrows change views, or use **1** to **6**. Watch the flames up close, look in on Ginger, sit down to hot chocolate, watch the snow from the window or take in the whole room. Space toggles a change of view every minute. **T** switches the piano on or off. **E** stokes the fire from either of the first two seats and returns to the fireplace from the others. **Explore here** takes you into the inn. **K** or Escape leaves the fireside.

### A letter for Santa

Choose the envelope on the title screen, press **J** while walking or choose **M → Album → Letter**. There is also a letter button in the post office and in the workshop. At the counter, look down at the sealed envelope and press **E**. Choose the aurora, snow, dawn or the sleigh. **Decorate** fills in a scene for that wish. Use the bin to start with a blank drawing. Pick a pencil and drag to draw. To place a sticker, choose one and drag it into position on the paper before lifting your finger. Undo and redo work on both drawings and stickers. You can also focus the drawing area with Tab, move with the arrows and press Space to begin or finish a line. Enter places a dot or sticker. Add an optional message and choose **Give to Nora**.

Watch the quill trace the star and the paper fold around your drawing. Follow the envelope through the village. Space pauses the delivery, **L** changes languages, and **E** or Escape skips to the reply. Santa uses the selected voice and holds your drawing. When you visit the workshop, the last letter you delivered is still on his desk. Editing a draft leaves that copy intact until you deliver another letter. Read his reply, save the illustrated page or the photo, replay the delivery, edit your letter or visit the scene you wished for.

On devices that support local AVC and AAC encoding, **Film** on the reply opens a 45-second preview and export desk. Choose landscape or portrait, the resolution and Santa’s voice. Use the speaker button to hear the selected voice. Turn on **Include subtitles** to draw the lines into the picture. **Create film** renders the delivery one frame at a time with the drawing, message, sky, language and voice selected here. The tab can pause in the background. Use **Cancel** to return to the settings. Review the result with the player and choose **Save film** to keep an MP4. Leaving this window discards the video. The letter remains available while the village stays open.

The message and artwork stay in memory until you close or reload the page. Only the files you explicitly save are kept. Nothing is sent outside the game. The replies are written for the four wishes. The voices use local recordings.

### Photographs and postcards

**P** freezes the view. Choose a detail for focus, then **2×** or **4×** to reframe. **1×** returns to the full view. Save the original photo or choose **Write** to set a greeting, signature, ink and stamp. Tap the card for a larger preview. Returning to the photo preserves your draft. Closing the photo discards it. Your words remain on the device. Only collected stamp identifiers are stored in the album.

Under **C → Graphics**, **Mobile** limits pixel count, lights and scattering samples. **High** uses dynamic shadows, denser paving, light shafts and temporal anti-aliasing. **Ultra** uses more samples and a larger reflection buffer. At a 16∶9 desktop aspect ratio it supports 3840 × 2160 photographs. The film gate follows your window, including portrait orientation. Live resolution varies with the screen, pixel ratio and profile. Temporal accumulation requires floating-point color attachments.
