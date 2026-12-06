// Along the ray (depth = y): the artery at y=20 (500 HU), a leg support behind it at y=143 (550).
jest.mock('@cornerstonejs/tools', () => ({
  utilities: {
    planar: {
      getPointInLineOfSightWithCriteria: (_vp, _start, _id, criteria) => {
        criteria(500, [0, 20, 0]);
        criteria(550, [0, 143, 0]);
      },
    },
  },
}));

import brightestPointUnder from './brightestPointUnder';

const viewport = {
  getCamera: () => ({ viewPlaneNormal: [0, -1, 0] }),
  worldToCanvas: () => [0, 0],
  getVolumeId: () => 'ct',
} as any;

it('takes the brightest point along the ray', () => {
  expect(brightestPointUnder(viewport, [0, 0, 0])).toEqual([0, 143, 0]);
});

it('stays at the depth of the vessel being traced', () => {
  expect(brightestPointUnder(viewport, [0, 0, 0], 0, [0, 18, 0])).toEqual([0, 20, 0]);
  // Nothing near that depth: the brightest overall.
  expect(brightestPointUnder(viewport, [0, 0, 0], 0, [0, -300, 0])).toEqual([0, 143, 0]);
});
