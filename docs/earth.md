# Earth and random starts

[Open Genesis](../Genesis.html) · [Wizard guide](field-guide.md#set-up-a-world) · [Lower Danube in 3D](danube.jpg)

![Earth mode, centered on the lower Danube](earth.jpg)

## Choose a territory

- Select **Earth**. Drag the globe, click to center, zoom with the wheel or the + and − buttons, or choose one of six regions from the menu. For a known center, enter signed decimal degrees and press **Go**. South and west are negative. The center must be within 84° of the equator. The temperature preset follows absolute latitude.
- **View terrain** displays the actual rectangular simulation area. Widths of 70, 140 and 280 km correspond to 250, 500 and 1,000 metres per model cell on the map. The model uses a local equirectangular approximation, with longitude scaled by the cosine of the center latitude. Coordinates wrap at the date line.
- Open **Camps**. Enter a custom name in **Camp name** or keep the default. Select a camp by number or marker. Tap the map to move it, or enter latitude followed by longitude and press **Place**. The inputs show the resulting grid point. A location snaps to the nearest cell, with at most half a cell of rounding on either axis. On a synthetic island the same controls accept grid X and Z. North is up.
- A valid site needs dry ground for the hearth and shelters. Other founding camps must be at least 16 cells away. When space is scarce, reduce the number of groups or change the center or width. The wizard reports the straight-line distance to a bank. A manually selected camp may be cut off by a mountain or river. You can try areas with no mapped fresh water. Expect severe thirst after the initial supplies run out.
- Launch the simulation and open a camp to see its actual coordinates. The center, width, original sites and starting population survive snapshots and replay. Changing these settings starts a new world.

![Positioning individual camps on the local grid](position.jpg)

## Random

**Random** starts immediately with default rules. A browser-generated 32-bit seed determines the population, initial region, resource setting and initial locations. The location sampler draws a mapped river segment and a vertex on it. It tries up to 16 windows with room for all camps, requiring a nearby bank and a clear path. The lower Danube is the fallback. This favors mapped rivers and is unsuitable for estimating survival at uniformly sampled points on Earth.

Each start has two to six groups, with 10–15 people per group. Two groups include Homo sapiens and Neanderthals. From three groups onward Denisovans are included too. Additional groups draw their founding population independently. **World setup** lets you change any of these values and restart. The seed on the last page controls the simulation within the selected settings. Changing it there leaves the chosen map and camp positions intact. Save a snapshot to preserve a specific run.

The **Return to previous world** button in setup retains one previous timeline in memory. It applies to the most recent random launch and expires on reload. Manual snapshots stay in their slots.

## Scope of the geography

The globe uses present-day reference data. Coastlines, sea levels, glaciers, local vegetation, seasonal calendars and habitats have no site-specific reconstruction for the Late Pleistocene. The globe's colors and relief shading are illustrative. Local climate uses three latitude bands and the same sequence of model seasons in both hemispheres. Species, action speeds, observation range, food and energy budgets use the same rules across widths. The kilometre scale locates the territory and the camps. It does not calibrate travel time or carrying capacity per square kilometre.

The map is a closed window. Terrain outside the view cannot supply migrants, wildlife, food or water. Major rivers, lakes and land polygons are rasterized onto the simulation grid. Narrow channels and small islands may disappear. A blank river layer means the dataset lacks a mapped source there. Local springs and groundwater may exist in reality. A subset of lake features is treated as fresh water. Flow direction, salinity, connected catchments and fords are simplified. Fish exchange uses the original three longitude sectors. The scene uses a single water plane, locally normalized heights, exaggerated vertical relief and lowered banks.

## Sources and rebuild

The [Natural Earth vector collection](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) provides public-domain [land](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson), [lakes](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson) and [rivers](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson) at 1:10 million scale. See [terms of use](https://www.naturalearthdata.com/about/terms-of-use/). The packer excludes features labeled Null island, Reservoir, Alkaline Lake and Lake Centerline, and quantizes vertices to 0.001°.

[NOAA ETOPO5](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/) supplies coarse global terrain. Its [format and coverage notes](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/ETOPO5.txt) describe the five-arc-minute grid and the coarser original observations in some regions. The packer reads big-endian signed metres, keeps a land elevation scale with finer bins at low elevations and collapses below-zero values to a single class. The detailed land mask comes from the polygons. Displaying more decimal places helps reproduce the chosen cell and cannot improve the source precision.

The build uses the checked-in `src/atlas-data.js` offline. To regenerate it, download the source files into a working directory, rename them as listed below and run `node experiments/pack-earth.mjs "$WORK"` from the project root before building. SHA-256 digests of the inputs used here follow.

```text
471d3dd534144aa9a6551fe3e76320a06a45dade6fd8d45f7d6ad981d59f93c3  etopo5.dat
2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9  lakes.geojson
1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416  land.geojson
bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a  rivers_lake_centerlines.geojson
```
