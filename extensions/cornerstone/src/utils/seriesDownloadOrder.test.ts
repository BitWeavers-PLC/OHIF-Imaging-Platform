// The loader pulls in wasm codecs Jest cannot resolve; only the pure ordering is tested.
jest.mock('@cornerstonejs/dicom-image-loader', () => ({}));
import { downloadOrder, outwardFrom } from './seriesDownloadOrder';
import { getImagePlane } from '../../../default/src/hangingprotocols/utils/crossSectionalAttributes';

const AXIAL = [1, 0, 0, 0, 1, 0];
const CORONAL = [1, 0, 0, 0, 0, -1];
const SAGITTAL = [0, 1, 0, 0, 0, -1];
const ds = (name, ImageOrientationPatient, SliceThickness?) => ({
  name,
  instances: [{ ImageOrientationPatient, SliceThickness }],
});

describe('downloadOrder', () => {
  it('thick axial > thin axial > sagittal > others, series order kept within a rank', () => {
    const series = [
      ds('scout', undefined),
      ds('coronal', CORONAL, 3),
      ds('thin axial', AXIAL, 1),
      ds('sagittal', SAGITTAL, 3),
      ds('thick axial', AXIAL, 5),
      ds('mid axial', AXIAL, 2),
    ];
    expect(downloadOrder(series, getImagePlane).map(s => s.name)).toEqual([
      'thick axial',
      'mid axial',
      'thin axial',
      'sagittal',
      'scout',
      'coronal',
    ]);
  });

  it('puts the series on screen first, whatever its plane', () => {
    const series = [
      ds('thick axial', AXIAL, 5),
      ds('sagittal', SAGITTAL, 3),
      ds('coronal', CORONAL, 3),
    ];
    const order = downloadOrder(series, getImagePlane, s => s.name === 'coronal');
    expect(order.map(s => s.name)).toEqual(['coronal', 'thick axial', 'sagittal']);
  });

  it('a scout of a few images goes before the big series, after the one on screen', () => {
    const scout = { ...ds('scout', undefined), numImageFrames: 2 };
    const axial = { ...ds('axial', AXIAL, 1), numImageFrames: 271 };
    const shown = { ...ds('shown', AXIAL, 2), numImageFrames: 300 };
    const order = downloadOrder([axial, scout, shown], getImagePlane, s => s.name === 'shown');
    expect(order.map(s => s.name)).toEqual(['shown', 'scout', 'axial']);
  });
});

describe('outwardFrom', () => {
  it('starts at the slice being read and alternates outwards', () => {
    expect(outwardFrom(['a', 'b', 'c', 'd', 'e'], 1)).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(outwardFrom(['a', 'b', 'c'], 0)).toEqual(['a', 'b', 'c']);
    expect(outwardFrom(['a', 'b', 'c'], 99)).toEqual(['c', 'b', 'a']);
    expect(outwardFrom([], 3)).toEqual([]);
  });
});
