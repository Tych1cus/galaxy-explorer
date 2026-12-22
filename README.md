# Galaxy Explorer

A calm space exploration game that runs in a web browser. Fly a small ship around the Lumen
system, dive into the atmospheres of six worlds, collect stardust, sky gas and tech parts, find
lost probes, and upgrade your ship to fly faster, farther and deeper.

There's no combat and no timer: it's about flying and looking around.

## How to play

Open the game page, click **Start exploring**, and fly with a mouse and keyboard.

| Control | What it does |
| --- | --- |
| Mouse | Steer: move the mouse away from the centre of the screen to turn |
| Arrow keys | Steer without the mouse |
| W / S or scroll wheel | Speed up / slow down |
| A / D | Roll |
| Shift (hold) | Boost (uses fuel) |
| Space | Warp on or off, in open space only (uses fuel) |
| X | Stop |
| C | Level out the ship |
| U / L / H | Upgrades / Logbook / Help |
| M | Sound on or off |

- **Stardust** (gold) drifts around every world and in open space.
- **Sky gas** (blue) floats inside atmospheres. The deepest pockets need a better heat shield.
- **Tech parts** (purple) hide in the three asteroid fields and in Aurelia's rings.
- **Survey data** (green) comes from flying into a new world's atmosphere for the first time, and
  from the eight lost probes.
- Fuel refills on its own while you cruise, and faster near Lumen, the sun.
- Progress saves automatically in the browser.

## The Lumen system

| World | Type |
| --- | --- |
| Ember | Lava world, closest to the sun |
| Sabulon | Desert world with blue sunsets |
| Verdana | Living world of oceans and forests (you start here) |
| Maren | Ocean world |
| Aurelia | Ringed gas giant with a giant storm |
| Glacia | Ice world at the edge of the system |

Between Maren and Aurelia lies the Lumen Belt, an asteroid belt with three denser fields.

## How it's made

- Plain HTML, CSS and JavaScript, with no build step. 3D graphics use
  [three.js](https://threejs.org) (MIT licence), included in `lib/`.
- The planets aren't image files. Shaders generate them (`src/shaders.js`) from noise,
  so all six worlds, their clouds and their atmospheres take up only a few kilobytes. The whole
  game is under 1 MB.
- The atmosphere is drawn with a light-scattering shader, so it looks right from space and
  from inside the sky, with sunsets at the edge between day and night.
- On slower computers the game lowers its resolution on its own to keep flying smooth.
- Sound is generated in the browser, so there are no audio files either.

| File | What's in it |
| --- | --- |
| `index.html`, `style.css` | The page, the in-flight display and the menus |
| `src/main.js` | Flying, the camera, warp, collecting, saving |
| `src/world.js` | The sun, planets, rings, asteroid belt and starry sky |
| `src/shaders.js` | How planets, clouds, atmospheres, rings and the sky are drawn |
| `src/ship.js` | The ship model and engine glow |
| `src/pickups.js` | Stardust, sky gas, tech parts and probes |
| `src/state.js` | Upgrades, their costs, and saving |
| `src/ui.js` | The HUD, upgrade menu, logbook and help |
| `src/audio.js` | Ambient music, engine sound and chimes |

## Running it

The game must be served from a web address. Opening `index.html` straight from your disk
won't work, because browsers block the game's code files there.

- **GitHub Pages:** in the repository's **Settings → Pages**, choose *Deploy from a branch*,
  branch `main`, folder `/ (root)`. GitHub Pages on a private repository needs a paid GitHub plan.
  On a free plan, the repository must be public.
- **On your own computer:** in this folder run `python -m http.server 8000`, then open
  <http://localhost:8000>.

## Ideas for later

- Real telescope photos (NASA, ESA/Hubble, ESA/Webb) as the sky in different regions and as
  unlockable logbook pictures. NASA images are generally free to use. ESA images need credit.
  Neither may be used in a way that suggests they endorse the game.
- An interstellar drive to reach other star systems and galaxies.
- Moons, comets, and a home station.
- Touch controls for phones and tablets.
