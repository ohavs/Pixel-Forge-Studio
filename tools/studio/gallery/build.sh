# the gallery of design families as one page: bash tools/studio/gallery/build.sh OUT.html
cd "$(dirname "$0")"; (cat head.html engine.js families.js families2.js page.js; echo '</script></body></html>') > "$1"
