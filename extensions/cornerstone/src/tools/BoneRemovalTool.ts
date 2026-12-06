import { getEnabledElement } from '@cornerstonejs/core';
import { BaseTool } from '@cornerstonejs/tools';
import { removeBoneAt } from '../utils/boneRemoval';
import brightestPointUnder from '../utils/brightestPointUnder';

// A whole-body MIP is several mm per pixel: a click this close to a bone takes it.
const SNAP_PX = 6;

/**
 * Fork: click a bone on the rotating MIP to take it out of the MIP (CT angio). The brightest
 * point under or just around the click is the seed.
 */
export default class BoneRemovalTool extends BaseTool {
  static toolName = 'BoneRemoval';

  constructor(toolProps = {}, defaultToolProps = { supportedInteractionTypes: ['Mouse'] }) {
    super(toolProps, defaultToolProps);
  }

  mouseClickCallback = evt => {
    const { element, currentPoints } = evt.detail;
    const viewport = getEnabledElement(element)?.viewport as any;
    const point =
      viewport?.getVolumeId?.() && brightestPointUnder(viewport, currentPoints.world, SNAP_PX);
    if (point) {
      removeBoneAt(viewport, point);
    }
  };
}
