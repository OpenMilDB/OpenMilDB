# Simulation Engine Data Requirements

This document tracks the requirements for the simulation engine and how they should be reflected in the `specs_json` fields of the hardware catalog.

## Platform Signatures
Platforms require signature data for detection algorithms.

### Radar Cross Section (RCS)
- **Requirement**: RCS values (in square meters) from 6 primary aspects.
- **Placeholder Structure**:
  ```json
  "signatures": {
    "radar": {
      "rcs_sm_front": 1.0,
      "rcs_sm_rear": 1.5,
      "rcs_sm_left": 2.5,
      "rcs_sm_right": 2.5,
      "rcs_sm_top": 5.0,
      "rcs_sm_bottom": 4.0
    }
  }
  ```

## Munition Lethality & Kinematics
Missiles and projectiles need physical properties for flight modeling and damage calculation.

### Kinematics
- `max_range_km`: Maximum aerodynamic range.
- `max_speed_mach`: Maximum velocity reached.
- `maneuverability_g`: Maximum sustained G-load for terminal guidance.

### Lethality
- `warhead_type`: e.g., "HE-FRAG", "KINETIC", "HEAT".
- `explosive_weight_kg`: Net explosive weight.
- `fusing`: "Proximity", "Impact", "Delayed".

## Sensor Performance
Radars and Sonars need detection probabilities and scanning parameters.

### Detection Curve
- `rcs_1sqm_range_km`: Range at which a 1m² target has a 50% (or 90%) probability of detection.
- `prob_detect_base`: Baseline probability constant.
- `scan_rate_hz`: Frequency of volume coverage.

### Electronic Warfare
- `frequency_band`: e.g., "X", "S", "L".
- `agile`: Boolean for frequency hopping capability.
