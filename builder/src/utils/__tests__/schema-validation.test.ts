// builder/src/utils/__tests__/schema-validation.test.ts
import { describe, it, expect } from 'vitest';
import { validateAgainstSchema } from '../validate-schemas';

describe('Schema Validation', () => {
  describe('Kinematics Schema', () => {
    it('should validate correct kinematics data', () => {
      const data = {
        max_range_km: 100,
        max_speed_mach: 2.0,
        maneuverability_g: 9.0,
        ceiling_m: 15000
      };
      const { valid, errors } = validateAgainstSchema('kinematics', data);
      expect(valid).toBe(true);
      expect(errors).toBeNull();
    });

    it('should fail on invalid data types', () => {
      const data = {
        max_range_km: "100km" // Should be number
      };
      const { valid, errors } = validateAgainstSchema('kinematics', data);
      expect(valid).toBe(false);
      expect(errors).toBeDefined();
    });
  });

  describe('Signatures Schema', () => {
    it('should validate correct signature data', () => {
      const data = {
        radar: {
          rcs_sm_avg: 1.0,
          rcs_sm_front: 0.1
        },
        infrared: {
          ir_signature_base: 0.5
        }
      };
      const { valid } = validateAgainstSchema('signatures', data);
      expect(valid).toBe(true);
    });
  });

  describe('Lethality Schema', () => {
    it('should validate correct lethality data', () => {
      const data = {
        warhead_type: "HE-FRAG",
        explosive_weight_kg: 25.5,
        fusing: "Proximity"
      };
      const { valid } = validateAgainstSchema('lethality', data);
      expect(valid).toBe(true);
    });

    it('should fail on invalid enum values', () => {
      const data = {
        warhead_type: "NUKE", // Not in enum
        fusing: "Unknown"     // Not in enum
      };
      const { valid } = validateAgainstSchema('lethality', data);
      expect(valid).toBe(false);
    });
  });

  describe('Sensor Schema', () => {
    it('should validate correct sensor data', () => {
      const data = {
        rcs_1sqm_range_km: 150,
        prob_detect_base: 0.9,
        scan_rate_hz: 1.0,
        frequency_band: "X-Band",
        agile: true
      };
      const { valid } = validateAgainstSchema('sensor', data);
      expect(valid).toBe(true);
    });

    it('should fail if prob_detect_base is out of range', () => {
      const data = {
        prob_detect_base: 1.1 // Max 1.0
      };
      const { valid } = validateAgainstSchema('sensor', data);
      expect(valid).toBe(false);
    });
  });
});
