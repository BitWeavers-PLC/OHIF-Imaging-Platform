import { isReaderZoom, isZoomStep, zoomAbout } from './mprZoomSynchronizer';

describe('zoomAbout', () => {
  it('keeps the centre in place and scales the distance to it', () => {
    const { focalPoint, position } = zoomAbout([10, 0, 0], [10, 0, 100], [0, 0, 0], 0.5);
    expect(focalPoint).toEqual([5, 0, 0]);
    expect(position).toEqual([5, 0, 100]);
  });

  it('zooming about the focal point leaves the camera where it is', () => {
    expect(zoomAbout([1, 2, 3], [1, 2, 9], [1, 2, 3], 2)).toEqual({
      focalPoint: [1, 2, 3],
      position: [1, 2, 9],
    });
  });
});

describe('isZoomStep', () => {
  it('follows zoom steps, not pans, first images or resets', () => {
    expect(isZoomStep(1.1)).toBe(true);
    expect(isZoomStep(0.9)).toBe(true);
    expect(isZoomStep(1)).toBe(false);
    expect(isZoomStep(Infinity)).toBe(false);
    expect(isZoomStep(NaN)).toBe(false);
    expect(isZoomStep(40)).toBe(false);
  });
});

describe('isReaderZoom', () => {
  it('follows a wheel just now, not a layout re-fit later', () => {
    window.dispatchEvent(new Event('wheel'));
    expect(isReaderZoom()).toBe(true);
    expect(isReaderZoom(performance.now() + 1000)).toBe(false);
  });
});
