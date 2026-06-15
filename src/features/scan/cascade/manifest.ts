// Types for the model bundle's calibration.json. Read everything from here.

export interface ModelMeta {
  tflite_file: string;
  temperature: number;
  class_names: string[];
  input_size: number;
}

export interface CalibrationManifest {
  router_confidence_threshold: number;
  specialist_confidence_threshold: number;
  other_class_label: string;
  ensembles: Record<string, string[]>;
  models: Record<string, ModelMeta>;
}
