/**
 * Forest Fragmentation Mapping - Nepal
 * ------------------------------------------------------------
 * Classifies forest pixels by distance to the nearest non-forest
 * pixel (edge-distance approach) using ESA WorldCover.
 *
 * Data:    ESA WorldCover v200 (2021, 10 m) -> Zanaga et al. 2022
 * License: MIT (code). Check ESA WorldCover license (CC BY 4.0) for data.
 * Author:  Charan Bhattarai
 * Version: 1.1.0
 *
 * Usage:   Paste into the GEE Code Editor and press Run.
 *          Set EXPORT = true to export results.
 */

// =============================
// 1. PARAMETERS (edit here only)
// =============================
var CONFIG = {
  forestClass: 10,          // WorldCover "Tree cover"
  scale: 10,                // WorldCover native resolution (m)
  maxDistM: 600,            // must exceed the largest threshold below
  thresholds: {             // metres from nearest non-forest pixel
    patch: 50,              // <= 50
    perforated: 100,        // 50-100
    edge: 500               // 100-500; > 500 = core
  },
  statsScale: 30,           // scale for area statistics (m); lower = slower
  EXPORT: false,
  exportFolder: 'GEE_Exports'
};

// =============================
// 2. STUDY AREA
// =============================
// Public fallback so anyone can run the script without a private asset.
// To use your own boundary, replace with ee.FeatureCollection('users/.../Nepal').
var nepal = ee.FeatureCollection('USDOS/LSIB_SIMPLE/2017')
  .filter(ee.Filter.eq('country_na', 'Nepal'));
var aoi = nepal.geometry();

// Buffer so forest across the border is not treated as "non-forest".
// (Clipping BEFORE the distance transform creates false edges along borders.)
var bufferedAoi = aoi.buffer(CONFIG.maxDistM + 500);

Map.centerObject(nepal, 7);
Map.setOptions('SATELLITE');

// =============================
// 3. LAND COVER & FOREST MASK
// =============================
var worldcover = ee.ImageCollection('ESA/WorldCover/v200')
  .first()
  .select('Map');

// Unmask(0): areas with no data count as non-forest.
var forest = worldcover.eq(CONFIG.forestClass)
  .unmask(0)
  .clip(bufferedAoi)
  .rename('forest');

// =============================
// 4. DISTANCE FROM FOREST EDGE
// =============================
// fastDistanceTransform's neighborhood is in PIXELS and returns squared
// pixel distance. The neighborhood must cover maxDistM, otherwise core
// forest (>500 m) can never be detected.
var neighborhoodPx = Math.ceil(CONFIG.maxDistM / CONFIG.scale);

var distance = forest
  .fastDistanceTransform(neighborhoodPx)
  .sqrt()
  .multiply(CONFIG.scale)
  .rename('edge_distance_m');

// =============================
// 5. FRAGMENTATION CLASSES
// =============================
var T = CONFIG.thresholds;

// 1 = Patch, 2 = Perforated, 3 = Edge, 4 = Core
var fragmentation = ee.Image(1)
  .where(distance.gt(T.patch), 2)
  .where(distance.gt(T.perforated), 3)
  .where(distance.gt(T.edge), 4)
  .updateMask(forest)
  .clip(aoi)
  .rename('fragmentation')
  .toByte();

var classInfo = [
  {value: 1, name: 'Patch (<= ' + T.patch + ' m)',                        color: '#d73027'},
  {value: 2, name: 'Perforated (' + T.patch + '-' + T.perforated + ' m)', color: '#fc8d59'},
  {value: 3, name: 'Edge (' + T.perforated + '-' + T.edge + ' m)',        color: '#fee08b'},
  {value: 4, name: 'Core (> ' + T.edge + ' m)',                           color: '#1a9850'}
];
var palette = classInfo.map(function(c) { return c.color; });

// =============================
// 6. MAP LAYERS
// =============================
Map.addLayer(forest.clip(aoi).selfMask(), {palette: ['1b5e20']}, 'Forest', false);
Map.addLayer(distance.updateMask(forest).clip(aoi),
  {min: 0, max: CONFIG.maxDistM, palette: ['#d73027', '#fee08b', '#1a9850']},
  'Distance to forest edge (m)', false);
Map.addLayer(fragmentation, {min: 1, max: 4, palette: palette}, 'Forest fragmentation');
Map.addLayer(nepal.style({color: 'white', fillColor: '00000000', width: 1}), {}, 'Nepal boundary');

// =============================
// 7. AREA STATISTICS
// =============================
var areaHa = ee.Image.pixelArea().divide(10000).rename('area_ha');

var stats = areaHa.addBands(fragmentation).reduceRegion({
  reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'class'}),
  geometry: aoi,
  scale: CONFIG.statsScale,
  maxPixels: 1e13,
  tileScale: 8,
  bestEffort: true
});

var statsFc = ee.FeatureCollection(
  ee.List(stats.get('groups')).map(function(g) {
    g = ee.Dictionary(g);
    return ee.Feature(null, {
      class_value: g.get('class'),
      area_ha: g.get('sum')
    });
  })
);

var totalForest = ee.Number(statsFc.aggregate_sum('area_ha'));
statsFc = statsFc.map(function(f) {
  return f.set('percent', ee.Number(f.get('area_ha')).divide(totalForest).multiply(100));
});

print('Forest area by fragmentation class', statsFc);
print('Total forest area (ha)', totalForest);

print(ui.Chart.feature.byFeature(statsFc, 'class_value', 'area_ha')
  .setChartType('ColumnChart')
  .setOptions({
    title: 'Forest area by fragmentation class (ha)',
    hAxis: {title: 'Class (1 Patch, 2 Perforated, 3 Edge, 4 Core)'},
    vAxis: {title: 'Area (ha)'},
    legend: {position: 'none'},
    colors: ['#1a9850']
  }));

// =============================
// 8. LEGEND
// =============================
var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 12px'}});
legend.add(ui.Label('Forest fragmentation', {fontWeight: 'bold', fontSize: '15px', margin: '0 0 6px 0'}));

classInfo.forEach(function(c) {
  var box = ui.Label('', {backgroundColor: c.color, padding: '8px', margin: '0 6px 4px 0'});
  var text = ui.Label(c.name, {margin: '0 0 4px 0'});
  legend.add(ui.Panel([box, text], ui.Panel.Layout.Flow('horizontal')));
});
legend.add(ui.Label('Data: ESA WorldCover v200 (2021)', {fontSize: '10px', color: 'gray'}));
Map.add(legend);

// =============================
// 9. EXPORT (optional)
// =============================
if (CONFIG.EXPORT) {
  Export.image.toDrive({
    image: fragmentation,
    description: 'Nepal_forest_fragmentation_10m',
    folder: CONFIG.exportFolder,
    region: aoi,
    scale: CONFIG.scale,
    crs: 'EPSG:32645',        // UTM 45N (Nepal)
    maxPixels: 1e13
  });

  Export.table.toDrive({
    collection: statsFc,
    description: 'Nepal_fragmentation_stats',
    folder: CONFIG.exportFolder,
    fileFormat: 'CSV'
  });
}
