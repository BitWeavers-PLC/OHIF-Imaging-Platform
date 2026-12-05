jest.mock('@cornerstonejs/core', () => ({}));
jest.mock('@cornerstonejs/tools', () => ({ ReferenceCursors: class {}, annotation: {} }));
import { sameScan } from './Cursor3DTool';

describe('Cursor3DTool sameScan', () => {
  it('moves only views of the same frame of reference', () => {
    expect(sameScan('1.2.3', '1.2.3')).toBe(true);
    expect(sameScan('1.2.3', '1.2.4')).toBe(false);
    expect(sameScan(undefined, undefined)).toBe(false);
  });
});
