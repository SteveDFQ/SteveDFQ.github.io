# Stefan Nikolić · Cartography & GIS portfolio

Live site: https://stevedfq.github.io/

## Projects
- **Ägerital: from photo to map** (`/aegerital/`): a 2 × 2 km map of the Ägeri valley (Switzerland) drawn from swisstopo LiDAR and aerial photos, with 7,066 detected trees in 2D and 3D, and a field check: draw a field, set a 3 to 50 m strip without fertiliser along streams, hedges and woods, and get the usable area as an A4 PDF or GeoJSON. MapLibre GL JS, three.js, Python.
- **Novi Sad basemap style** (`/novisad/`): GL style JSON on MapTiler Planet v4, zoom 5 to 18, light and night themes, Serbian Latin/Cyrillic/English labels, custom icon sprites, 3D buildings and a glTF model of Liberty Bridge.
- **Danube River Basin** (`/danube/`): print poster (QGIS/PyQGIS, GDAL, NumPy) and an interactive 3D web map (MapLibre GL JS, MapTiler terrain, PMTiles).

## Source code
- Ägerital: [aegerital-source](https://github.com/SteveDFQ/aegerital-source)
- Novi Sad style: [novi-sad-map-style](https://github.com/SteveDFQ/novi-sad-map-style)
- Danube processing and layout, Novi Sad generator scripts: [danube-basin-map](https://github.com/SteveDFQ/danube-basin-map)

Data: swisstopo (SWISSIMAGE, swissSURFACE3D, swissALTI3D, base map), Copernicus DEM GLO-90/GLO-30 (© DLR e.V., © Airbus DS, provided under COPERNICUS by the EU and ESA), HydroSHEDS (HydroBASINS, HydroRIVERS),
Natural Earth, © OpenStreetMap contributors, © MapTiler.

The world map in the page margins is drawn from Natural Earth (public domain).
