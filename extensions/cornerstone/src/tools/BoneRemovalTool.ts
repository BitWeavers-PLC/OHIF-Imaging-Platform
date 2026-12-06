import { getEnabledElement } from '@cornerstonejs/core';
import { BaseTool } from '@cornerstonejs/tools';
import { removeBoneAt } from '../utils/boneRemoval';
import brightestPointUnder from '../utils/brightestPointUnder';

/**
 * Fork: click a bone on the rotating MIP to take it out of the MIP (CT angio). The brightest
 * point under the click is the seed, as for jump-to-click.
 */
export default class BoneRemovalTool extends BaseTool {
  static toolName = 'BoneRemoval';

  constructor(toolProps = {}, defaultToolProps = { supportedInteractionTypes: ['Mouse'] }) {
    super(toolProps, defaultToolProps);
  }

  mouseClickCallback = evt => {
    const { element, currentPoints } = evt.detail;
    const viewport = getEnabledElement(element)?.viewport as any;
    const point = viewport?.getVolumeId?.() && brightestPointUnder(viewport, currentPoints.world);
    if (point) {
      removeBoneAt(viewport, point);
    }
  };
}
