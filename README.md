# La Vigilia · Christmas Eve

**Fire and Snow** is a first-person walk through Santa’s village. Cross the bridge at dusk, step inside the workshop or send a drawing with the village post. Three.js renders the walk in the browser. The Blender project includes the village, the workshop performance and the lantern crossing.

[Download and play](https://github.com/alexiocassanifm/la-vigilia/releases/latest) · [Player guide](docs/play.md) · [How the village was made](docs/production.md) · [Sources and credits](docs/production.md#sources-and-credits) · [Build from source](docs/build.md#browser-build)

![Wishing Bridge at dusk, with the workshop clock and decorated tree beyond the lanterns](village/maps/arrival.webp)

## Start here

Choose a file from the [latest release](https://github.com/alexiocassanifm/la-vigilia/releases/latest).

| Goal | Download | Next step |
| --- | --- | --- |
| Play offline | `La-Vigilia-Fuoco-e-neve.html` | Save the file locally and open it in a browser. |
| Hear the cast | `La-Vigilia-Fuoco-e-neve-Voices.html` | Open the listening edition without 3D. |
| Host the game | `La-Vigilia-Fuoco-e-neve-Web.zip` | Serve the extracted folder over HTTP or HTTPS. |
| Watch a 102-second tour | `La-Vigilia-Fuoco-e-neve-1080p.mp4` | Play the film with sound. |
| Edit the scenes | `La-Vigilia-Fuoco-e-neve-Blender.zip` | Extract the whole folder and keep `Voci` beside the Blender file. |

If you downloaded the source code, follow the [browser build](docs/build.md#browser-build) first. Open `village/visit.html` to play.

## Your first visit

Open the game in a hardware-accelerated browser with WebGL 2. Choose **Guided tour** and press **E** at any stop to start walking. **Explore the village** starts on Wishing Bridge. **Enter the workshop** takes you straight to Santa’s desk.

| On the bridge | In the workshop |
| --- | --- |
| ![A robin perched on a red glove](docs/images/robin.jpg) | ![Santa greeting the visitor across the desk](docs/images/workshop.jpg) |
| Press **M** to find the robin or **H** to light your lantern. | Press **1** to hear Santa, then **Z** for a close-up. |

English is the default. Press **L** to switch between English and Italian, or append `?lang=en` or `?lang=it` to the URL. The [player guide](docs/play.md) covers touch controls, letters, postcards, the train and the fireplace.

The single HTML file works offline. Voices are prerecorded. All 48 clips play locally without an account, microphone or API key. The browser remembers language, graphics and stamp choices when it can write to local storage. Private browsing and some local file configurations may limit persistence.
