import { describe, it, expect } from 'vitest';
import { translations } from './i18n/translations';

describe('NAMMA VOICE Internationalization', () => {
  it('contains English, Tamil, and Hindi brand names and taglines', () => {
    expect(translations.en.brandName).toBe('NAMMA VOICE');
    expect(translations.ta.brandName).toBe('நம்ம குரல்');
    expect(translations.hi.brandName).toBe('नम्मा वॉइस');
    expect(translations.en.tagline).toBe('Speak Up. Team Up. Make Change.');
    expect(translations.ta.tagline).toBe('நம்ம குரல், நம்ம ஊரின் மாற்றம்.');
  });

  it('contains all required issue statuses in all languages', () => {
    const statuses = [
      'statusSUBMITTED',
      'statusUNDER_REVIEW',
      'statusVERIFIED',
      'statusPARTNER_MATCHING',
      'statusIN_PROGRESS',
      'statusON_HOLD',
      'statusRESOLVED',
      'statusREJECTED',
      'statusDUPLICATE',
    ] as const;

    statuses.forEach((statusKey) => {
      expect(translations.en[statusKey]).toBeDefined();
      expect(translations.ta[statusKey]).toBeDefined();
      expect(translations.hi[statusKey]).toBeDefined();
    });
  });

  it('contains the exact required Tamil voice assistant button label', () => {
    expect(translations.ta.voiceMapButton).toBe('அருகிலுள்ள சாலைப் பாதிப்புகளைப் பார்க்கவும்');
  });

  it('contains road damage categories in English, Tamil, and Hindi', () => {
    const damageKeys = [
      'damagePOTHOLE',
      'damageCRACKED_ROAD',
      'damageBROKEN_SURFACE',
      'damageWATERLOGGING',
      'damageOTHER_ROAD_DAMAGE',
    ] as const;

    damageKeys.forEach((key) => {
      expect(translations.en[key]).toBeDefined();
      expect(translations.ta[key]).toBeDefined();
      expect(translations.hi[key]).toBeDefined();
    });

    expect(translations.en.damagePOTHOLE).toBe('Pothole');
    expect(translations.ta.damagePOTHOLE).toContain('குழி');
  });

  it('contains GIS location precision classifications', () => {
    const locKeys = [
      'locPrecisionGPS',
      'locPrecisionManual',
      'locPrecisionLandmark',
      'locPrecisionUnavailable',
    ] as const;

    locKeys.forEach((key) => {
      expect(translations.en[key]).toBeDefined();
      expect(translations.ta[key]).toBeDefined();
      expect(translations.hi[key]).toBeDefined();
    });
  });

  it('aligns with UN SDG 17', () => {
    expect(translations.en.sdgGoal).toContain('SDG 17');
    expect(translations.ta.sdgGoal).toContain('SDG 17');
  });
});

