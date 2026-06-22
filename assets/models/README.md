# On-device models

The 8 TFLite models (`*_float16.tflite`) are bundled into the app but kept out of
git for size (~66 MB). They are sourced from the export bundle
`crop_care_tflite_bundle.zip`.

To populate this folder on a fresh checkout, extract the bundle here:

```
Expand-Archive crop_care_tflite_bundle.zip -DestinationPath assets/models -Force
```

`calibration.json` (the model manifest — input sizes, class names, temperatures,
ensembles, thresholds) is committed at `src/services/diagnosis/calibration.json`
and is the source of truth the inference engine reads. Never hardcode those values.
