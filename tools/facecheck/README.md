# facecheck
Checks exported watch faces against the official Watch Face Format 4 schema.

```sh
node tools/studio/export.cjs out papercut reverse,wake=hop
git clone -q --depth 1 --filter=blob:none --sparse https://github.com/google/watchface.git /tmp/wff
(cd /tmp/wff && git sparse-checkout set third_party/wff/specification)
pip install xmlschema
python3 -I tools/facecheck/check.py /tmp/wff/third_party/wff/specification/documents/4/watchface.xsd out/*/watchface.xml
```
