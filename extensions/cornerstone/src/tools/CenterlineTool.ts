import { Enums, getEnabledElement } from '@cornerstonejs/core';
import { BaseTool, ToolGroupManager } from '@cornerstonejs/tools';
import { useCenterlineStore } from '../stores/useCenterlineStore';
import brightestPointUnder, { brightestPointNear } from '../utils/brightestPointUnder';
import { isMipView } from '../utils/openAtReadingPosition';

// mip: curved MPR; mpr: dental panoramic.
const isOn = () =>
  ['mip', 'mpr'].some(
    id =>
      ToolGroupManager.getToolGroup(id)?.getActivePrimaryMouseButtonTool() ===
      CenterlineTool.toolName
  );

// One listener for all tool groups: Backspace takes the last point back, Esc starts over.
let keysBound = false;
function bindKeys() {
  if (keysBound) {
    return;
  }
  keysBound = true;
  window.addEventListener(
    'keydown',
    event => {
      const typing = (event.target as HTMLElement)?.closest?.('input, textarea, [contenteditable]');
      if (!isOn() || typing) {
        return;
      }
      if (event.key === 'Backspace') {
        useCenterlineStore.getState().undoLast();
      } else if (event.key === 'Escape') {
        useCenterlineStore.getState().clear();
      } else {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    },
    true
  ); // capture: before the viewer's own hotkeys
}

/**
 * Fork: curved MPR. Each click adds a point along the vessel: the brightest point under the
 * mouse on a MIP, else the brightest within 2 mm of the click and inside the slab (the
 * contrast-filled lumen of the vessel clicked, even if the click is just beside it).
 */
export default class CenterlineTool extends BaseTool {
  static toolName = 'Centerline';

  constructor(toolProps = {}, defaultToolProps = { supportedInteractionTypes: ['Mouse'] }) {
    super(toolProps, defaultToolProps);
    bindKeys();
  }

  // The crosshair lines and handles lie over the vessel being clicked: hidden while tracing.
  private crosshairsMode?: string;

  onSetToolActive = () => {
    const group = ToolGroupManager.getToolGroup(this.toolGroupId);
    const mode = group?.getToolOptions('Crosshairs')?.mode;
    if (mode && mode !== 'Disabled') {
      this.crosshairsMode = mode;
      group.setToolDisabled('Crosshairs');
    }
  };

  onSetToolPassive = () => this.restoreCrosshairs();
  onSetToolEnabled = () => this.restoreCrosshairs();
  onSetToolDisabled = () => this.restoreCrosshairs();

  private restoreCrosshairs() {
    const group = ToolGroupManager.getToolGroup(this.toolGroupId);
    if (group && this.crosshairsMode) {
      group[`setTool${this.crosshairsMode}`]?.('Crosshairs');
    }
    this.crosshairsMode = undefined;
  }

  mouseClickCallback = evt => {
    const { element, currentPoints } = evt.detail;
    const viewport = getEnabledElement(element)?.viewport as any;
    if (!viewport?.getVolumeId?.()) {
      return;
    }
    const world = currentPoints.world;
    const slab = viewport.getBlendMode() === Enums.BlendModes.MAXIMUM_INTENSITY_BLEND;
    // MPR layout: a dental panoramic is traced along the arch, not snapped to bright voxels.
    const point = viewport.id.startsWith('mpr-')
      ? world
      : isMipView(viewport)
        ? brightestPointUnder(
            viewport,
            world,
            0,
            useCenterlineStore.getState().points.at(-1) as any
          )
        : brightestPointNear(viewport, world, slab ? viewport.getSlabThickness() / 2 : 0);
    point && useCenterlineStore.getState().add(point, viewport.getFrameOfReferenceUID());
  };
}
