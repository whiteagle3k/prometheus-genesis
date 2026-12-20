# From a fossil to a face

[Watch Ruta](https://evosim.ai/#watch) and press **Portrait** beside her name. Drag horizontally or focus the portrait and use the arrow keys. Look at the forehead from the side. Close the card to continue at the same moment. **Next person** takes you to another activity.

![The profile viewer in the island observer](portrait.jpg)

## What can a skull tell us?

These are fictional people around 75,000 years ago. The reference individuals lived in different places and periods. A few specimens cannot represent the full variation of a population. We have no scans of the specimens in this game. The faces are artistic interpretations built on a modern human mesh. The numerical offsets in the renderer are artistic controls in game units.

- **Early Homo sapiens.** [Skhūl V](https://humanorigins.si.edu/evidence/human-fossils/fossils/skh%C5%ABl-v) combines a rounded vault and high forehead with visible brow ridges. We keep a visible ridge on this model too.
- **Neanderthals.** [La Ferrassie 1](https://humanorigins.si.edu/evidence/human-fossils/fossils/la-ferrassie) informs the receding forehead and large nasal aperture. The [Smithsonian overview and John Gurche reconstruction](https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis) inform the projecting midface and robust build. [García-Martínez and colleagues](https://www.nature.com/articles/s41467-018-06803-z) reconstructed a broader lower thorax in Kebara 2 with comparable overall size. Our silhouette widens the garment over the lower ribs and retains upright posture.
- **Denisovans.** [Xiahe](https://www.nature.com/articles/s41586-019-1139-x) provides a robust mandible. [DNA recovered from dental calculus](https://pubmed.ncbi.nlm.nih.gov/40920634/) connects the [Harbin cranium](https://pmc.ncbi.nlm.nih.gov/articles/PMC8454562/) to a Denisovan lineage. We suggest a broad face, strong jaw and brow with considerable uncertainty. Pairing these specimens in one character is speculative.
- **Mixed ancestry.** [Denisova 11](https://www.nature.com/articles/s41586-018-0455-x) is evidence of a first-generation child of Neanderthal and Denisovan parents. The game interpolates a few shape parameters using pedigree shares. Real inheritance and development are more complex. The portrait does not predict a child's face from DNA.

## Where the artists step in

Skin tone, hair, beard, eyes, marks, wraps, pendants, footwear and clothing colours are illustrative. Hair and colour choices do not encode population. [Contrebandiers Cave](https://www.sciencedirect.com/science/article/pii/S2589004221009561) provides evidence consistent with working hides and fur. The cuts, fastenings and outfits here are conjectural. We do not infer language, intelligence, abilities or the outcome of an encounter from facial shape.

The same 18-joint character drives the close-up and the portrait. The portrait has additional hair strands and a neutral light rig. Each character has individual variation in the jaw, cheeks, chin, lips, nose and eyebrows. The game uses one juvenile template, two adult templates and a simplified progression with age. The first eight nearby characters in draw order can use detailed meshes, starting with the selected person. Distant figures and the small roster icons retain simpler forms. The underlying choices and time steps remain independent of drawing.

## Expressions and movement

The portrait reads the same actor as the island camera. Blinks, glances and breathing use an individual timing offset. The renderer moves the brows, lids, cheeks, mouth and beard in response to activity, fear, energy, illness and injury. These are artistic interpretations. A smile during care does not indicate a measured emotion or a separate social decision.

The island uses the playback clock. Opening a portrait lets the face move independently while you inspect it, even with playback paused. The system preference for reduced motion stops this automatic portrait animation. You can still rotate the face. The inspection clock ends when you close the card.

Close-up legs use a two-segment solver with bounded terrain samples under each foot. The arms use the same solver with elbow targets and a shared spear axis. A load shortens the stride, and the hands lower the bundle together at the rack. Extreme slopes and crowded scenes can still cause visible intersections.

## Watching a pursuit

The observer bridges hourly positions. In close playback, it advances a private copy by one hour to find the next positions. A hunter and an animal can occupy the same simulation cell. Where there is a clear approach, the viewer spreads their final strides over a short strip of dry ground. The quarry breaks first. The hunter accelerates, plants a foot and thrusts only in reach. A successful hunt ends at the recorded carcass position. If the animal escapes, it continues along its own route.

Stride phase follows distance travelled. Hares bound, deer and wolves gallop, and heavier animals take shorter steps relative to their size. Pack members following the same target spread out when they overlap. The camera can hide foreground objects during a chase. Manual zoom overrides automatic framing. These distances and timings illustrate an encounter at the scale of the figures. They do not estimate historical speeds or change hunt success, energy costs, population counts or saved state.

## From the island to the riverbank

The land, shallows and vegetation share a local noise texture. The ground darkens under trees and changes around shelters. A fish school represents the local food supply. Individual fish in the water are visual cues, so counting fins will not measure the remaining stock. The shelter stitching, pigments, trim and clothing details are artistic choices.

At close range, ten mammal species use jointed meshes. Their feet sample the terrain at each stride, within a limited reach. The renderer draws the tracked animal first and uses simpler geometry at a distance or when a batch fills. The camera can hide foreground animals to keep its subject visible. None of these display choices changes which animals the simulation can hunt.

## Mesh sources and reproduction

[MakeHuman Community](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) supplies the hm08 base, default rig, weights and twelve macro targets under the [CC0 asset release](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md). Credits include Manuel Bastioni, Data Collection AB, Joel Palmius and Jonas Hauquier. We use only asset data. Genesis builds its own geometry, clothing, hair, materials and animation. The three geographic labels in the original file names are averaged equally for every population. Both juvenile targets contribute equally to the one child template.

The packed [mesh tables](../src/hm08.js) ship in the offline build. To regenerate them, place these files from the upstream data directory together in an empty working directory. Check [input hashes](../tools/people.sha256) before using a newer upstream revision.

- `3dobjs/base.obj`
- `rigs/default.mhskel` and `rigs/default_weights.mhw`
- `targets/macrodetails/{african,asian,caucasian}-{male,female}-{young,child}.target`

With Python 3 and NumPy 2.2.6, run from the project root with `WORK` set to that directory.

```sh
ROOT="$PWD"
(cd "$WORK" && shasum -a 256 -c "$ROOT/tools/people.sha256" && python3 "$ROOT/tools/people.py" > people.js)
cmp "$WORK/people.js" src/hm08.js
npm ci
node --test tests/portraits.mjs tests/fauna.mjs tests/performance.mjs tests/pursuit.test.mjs
npm run build
node tests/mobile.mjs
node tests/jobs.mjs
node tests/wildlands-view.mjs
node tests/herd-view.mjs
```
