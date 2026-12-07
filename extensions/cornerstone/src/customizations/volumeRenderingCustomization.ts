import { CONSTANTS } from '@cornerstonejs/core';
import { Icons } from '@ohif/ui-next';

const { VIEWPORT_PRESETS } = CONSTANTS;

// Fork: RadiAnt-style 3D presets. The stock ones show low-density tissue as a coloured fog;
// these start each structure at a sharp HU cut-off and share one lighting. Presets are looked
// up by name in CS3D's shared list, so they are patched into it and every 3D layout sees them.
// ponytail: HU ranges only. Contrast and low-density bone overlap (~200-500 HU), so "Vessels"
// still shows the skeleton; vessels without bone needs a bone-removal segmentation.
const lighting = {
  gradientOpacity: '4 0 1 255 1',
  shade: '1',
  ambient: '0.2',
  diffuse: '0.9',
  specular: '0.3',
  specularPower: '15',
  interpolation: '1',
};
const preset = (name: string, opacity: number[], color: number[], light: Partial<typeof lighting> = {}) => ({
  name,
  ...lighting,
  ...light,
  scalarOpacity: `${opacity.length} ${opacity.join(' ')}`,
  colorTransfer: `${color.length} ${color.join(' ')}`,
});

// [HU, opacity, ...] and [HU, r, g, b, ...]; names stay short (the menu cuts labels at 11).
const fork = [
  // Retunes the stock CT-Bone in place (the default in every 3D hanging protocol), matched by eye
  // to RadiAnt's bone VR on the same chest CT: a short ramp (opaque by ~300 HU, like RadiAnt's
  // WL 287 / WW 332) gives solid bone with no see-through ribs or noise grain at the threshold;
  // colour runs red-brown (thin, low-density bone) to orange to ivory (cortex), for depth; glossier,
  // darker lighting makes the shapes stand out.
  preset(
    'CT-Bone',
    [-3024, 0, 120, 0, 300, 0.85, 450, 1, 3071, 1],
    [
      -3024, 0, 0, 0, 120, 0.5, 0.15, 0.07, 200, 0.75, 0.35, 0.15, 300, 0.92, 0.62, 0.32, 450, 0.98,
      0.82, 0.58, 700, 1, 0.94, 0.82, 1200, 1, 1, 0.95, 3071, 1, 1, 1,
    ],
    { ambient: '0.15', diffuse: '0.85', specular: '0.5', specularPower: '25' }
  ),
  preset(
    'Vessels',
    [-3024, 0, 120, 0, 200, 0.5, 400, 0.8, 3071, 0.9],
    [-3024, 0, 0, 0, 120, 0.7, 0.08, 0.06, 350, 0.9, 0.2, 0.15, 450, 0.95, 0.9, 0.8, 3071, 1, 1, 1]
  ),
  preset(
    'Lungs',
    [-3024, 0, -920, 0, -800, 0.03, -600, 0.15, -400, 0.3, -250, 0, 3071, 0],
    [-3024, 0.85, 0.55, 0.5, -600, 1, 0.8, 0.75, 3071, 1, 1, 1]
  ),
  preset(
    'Muscle',
    [-3024, 0, -20, 0, 40, 0.25, 120, 0.4, 250, 0.8, 3071, 0.9],
    [-3024, 0, 0, 0, 0, 0.7, 0.3, 0.25, 100, 0.8, 0.4, 0.33, 250, 0.95, 0.9, 0.8, 3071, 1, 1, 1]
  ),
  preset(
    'Skin',
    [-3024, 0, -500, 0, -300, 0.9, 3071, 0.9],
    [-3024, 0, 0, 0, -500, 0.93, 0.72, 0.6, 0, 0.95, 0.78, 0.68, 3071, 1, 1, 1]
  ),
];
// Put them first in the menu, replacing a stock preset of the same name.
for (const p of [...fork].reverse()) {
  const i = VIEWPORT_PRESETS.findIndex(s => s.name === p.name);
  if (i >= 0) {
    VIEWPORT_PRESETS.splice(i, 1);
  }
  VIEWPORT_PRESETS.unshift(p);
}
// Menu thumbnails: reuse the closest stock picture (the old CT-Bone one shows muscle).
Icons.addIcon('Muscle', Icons['CT-Bone']);
Icons.addIcon('CT-Bone', Icons['CT-Coronary-Arteries']);
Icons.addIcon('Vessels', Icons['CT-AAA']);
Icons.addIcon('Lungs', Icons['CT-Lung']);
Icons.addIcon('Skin', Icons['CT-Muscle']);

export default {
  'cornerstone.3dVolumeRendering': {
    volumeRenderingPresets: VIEWPORT_PRESETS,
    volumeRenderingQualityRange: {
      min: 1,
      max: 4,
      step: 1,
    },
  },
};
