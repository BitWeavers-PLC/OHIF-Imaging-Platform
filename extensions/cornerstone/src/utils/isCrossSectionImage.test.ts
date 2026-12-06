import { isCrossSection } from './isCrossSectionImage';

describe('isCrossSection', () => {
  const axial = {
    SOPClassUID: '1.2.840.10008.5.1.4.1.1.2',
    ImageOrientationPatient: [1, 0, 0, 0, 1, 0],
    ImageType: ['ORIGINAL', 'PRIMARY', 'AXIAL'],
  };

  it('accepts a CT slice', () => {
    expect(isCrossSection(axial)).toBe(true);
  });

  it('rejects 3D renders, vessel views and images without orientation', () => {
    const vr = {
      ...axial,
      SOPClassUID: '1.2.840.10008.5.1.4.1.1.7',
      ImageType: 'DERIVED\\SECONDARY\\VR',
    };
    const vrAsCt = { ...axial, ImageType: ['DERIVED', 'SECONDARY', 'VR'] };
    const vessel = {
      SOPClassUID: '1.2.840.10008.5.1.4.1.1.7',
      ImageType: 'DERIVED\\SECONDARY\\CTVESSEL',
    };
    [vr, vrAsCt, vessel, { ...axial, ImageOrientationPatient: undefined }, undefined].forEach(i =>
      expect(isCrossSection(i)).toBe(false)
    );
  });
});
