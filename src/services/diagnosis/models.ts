/* eslint-disable @typescript-eslint/no-require-imports -- Metro needs static require() to bundle assets */
// Static require() of each bundled model so Metro packages them as assets
// (metro.config.js adds 'tflite' to assetExts). Keyed by calibration.json's
// `tflite_file`.

export const MODEL_REQUIRES: Record<string, number> = {
  'router_float16.tflite': require('../../../assets/models/router_float16.tflite'),
  'cashew_float16.tflite': require('../../../assets/models/cashew_float16.tflite'),
  'cassava_float16.tflite': require('../../../assets/models/cassava_float16.tflite'),
  'tomato_float16.tflite': require('../../../assets/models/tomato_float16.tflite'),
  'cocoa_seed1337_float16.tflite': require('../../../assets/models/cocoa_seed1337_float16.tflite'),
  'cocoa_seed42_float16.tflite': require('../../../assets/models/cocoa_seed42_float16.tflite'),
  'maize_seed1337_float16.tflite': require('../../../assets/models/maize_seed1337_float16.tflite'),
  'maize_seed42_float16.tflite': require('../../../assets/models/maize_seed42_float16.tflite'),
};

// Version tag for the bundled cascade, attached to every contributed scan so we know
// which model produced a prediction when reviewing field data.
export const MODEL_VERSION = 'cascade-v2';

// Typed view over calibration.json (the source of truth, never hardcode these).
export interface ModelSpec {
  tflite_file: string;
  temperature: number;
  class_names: string[];
  input_size: number;
}

export interface Calibration {
  router_confidence_threshold: number;
  specialist_confidence_threshold: number;
  other_class_label: string;
  ensembles: Record<string, string[]>;
  models: Record<string, ModelSpec>;
}
