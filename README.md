# Forest Fragmentation Mapping – Nepal

A Google Earth Engine (GEE) script that maps forest fragmentation in Nepal at 10 m resolution using ESA WorldCover. Forest pixels are classified by their distance to the nearest non-forest pixel.

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)
![Platform: Google Earth Engine](https://img.shields.io/badge/Platform-Google%20Earth%20Engine-blue)

<!-- Add a screenshot: put an image in docs/ and uncomment -->
<!-- ![Map preview](docs/preview.png) -->

## Classes

| Value | Class      | Distance to non-forest |
|------:|------------|------------------------|
| 1     | Patch      | ≤ 50 m                 |
| 2     | Perforated | 50–100 m               |
| 3     | Edge       | 100–500 m              |
| 4     | Core       | > 500 m                |

Thresholds can be changed in the `CONFIG` block of the script.

## Data

- **Land cover:** ESA WorldCover v200 (2021, 10 m) – `ESA/WorldCover/v200` (CC BY 4.0)
- **Boundary:** USDOS LSIB simplified (`USDOS/LSIB_SIMPLE/2017`); replace with your own boundary if needed.

## How to run

1. Sign up for Google Earth Engine: https://earthengine.google.com
2. Open the [Code Editor](https://code.earthengine.google.com).
3. Copy the contents of `scripts/forest_fragmentation_nepal.js` into a new script.
4. Click **Run**.
5. To export the raster and CSV, set `EXPORT: true` in `CONFIG` and start the tasks in the **Tasks** tab.

## Outputs

- Forest fragmentation map (4 classes) with legend
- Area (ha) and percentage per class, plus a chart
- Optional GeoTIFF (10 m, EPSG:32645) and CSV export

## Method and limitations

- Edge-distance method (not a Riitters-style moving-window analysis).
- Accuracy depends on WorldCover's tree-cover class; no independent validation is included yet.
- Distance is computed on a buffered area so border forest is not artificially cut.

## Roadmap

- [ ] Province / district zonal statistics
- [ ] Protected area (WDPA) analysis
- [ ] Change detection between years
- [ ] `geemap` Python notebook
- [ ] GEE App with threshold sliders

## Citation

See `CITATION.cff`.

> Bhattarai, C. (2026). *Forest Fragmentation Mapping for Nepal (Google Earth Engine)*. GitHub. https://github.com/YOUR-USERNAME/forest-fragmentation-nepal

Please also cite the data: Zanaga, D. et al. (2022). ESA WorldCover 10 m 2021 v200. https://doi.org/10.5281/zenodo.7254221

## License

Code: MIT License © 2026 Charan Bhattarai. Data licenses belong to their providers.

## Author

**Charan Bhattarai** – Nepal
