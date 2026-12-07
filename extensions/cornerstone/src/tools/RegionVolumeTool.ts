import { getEnabledElement } from '@cornerstonejs/core';
import { BaseTool } from '@cornerstonejs/tools';
import measureRegionAt from '../utils/measureRegion';

/** Fork: click a lesion, bleed, chamber or organ to get its volume (utils/measureRegion.ts). */
export default class RegionVolumeTool extends BaseTool {
  static toolName = 'RegionVolume';
  // Set in init.tsx: the tool writes a labelmap through the segmentation service.
  static services;

  constructor(toolProps = {}, defaultToolProps = { supportedInteractionTypes: ['Mouse'] }) {
    super(toolProps, defaultToolProps);
  }

  mouseClickCallback = evt => {
    const { element, currentPoints } = evt.detail;
    const viewport = getEnabledElement(element)?.viewport;
    if (viewport) {
      measureRegionAt(viewport, currentPoints.world, RegionVolumeTool.services);
    }
  };
}
