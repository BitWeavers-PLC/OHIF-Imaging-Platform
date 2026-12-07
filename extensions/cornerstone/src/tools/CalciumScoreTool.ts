import { getEnabledElement } from '@cornerstonejs/core';
import { BaseTool, ToolGroupManager } from '@cornerstonejs/tools';
import { assignCalcium, showCalciumCandidates, ARTERIES, CANDIDATE } from '../utils/calciumScore';
import { useCalciumStore } from '../stores/useCalciumStore';

const activeViewport = services =>
  services?.cornerstoneViewportService.getCornerstoneViewport(
    services.viewportGridService.getActiveViewportId()
  );

// 1–4: LM, LAD, LCx, RCA; 0: not coronary. Only while this tool is on (they are window presets).
const KEYS = {
  '0': CANDIDATE,
  ...Object.fromEntries(ARTERIES.map((a, i) => [String(i + 1), a.segmentIndex])),
};
let listening = false;

/**
 * Fork: coronary calcium score. Activating it marks every ≥130 HU spot as a candidate; a click
 * gives the spot to the artery picked (keys 1–4 or the Calcium score panel). utils/calciumScore.ts.
 */
export default class CalciumScoreTool extends BaseTool {
  static toolName = 'CalciumScore';
  // Set in init.tsx.
  static services;

  constructor(toolProps = {}, defaultToolProps = { supportedInteractionTypes: ['Mouse'] }) {
    super(toolProps, defaultToolProps);
    if (!listening) {
      listening = true;
      window.addEventListener(
        'keydown',
        event => {
          const viewport = activeViewport(CalciumScoreTool.services);
          const group =
            viewport &&
            ToolGroupManager.getToolGroupForViewport(viewport.id, viewport.renderingEngineId);
          const target = event.target as HTMLElement;
          if (
            group?.getActivePrimaryMouseButtonTool() !== CalciumScoreTool.toolName ||
            !(event.key in KEYS) ||
            event.ctrlKey ||
            event.metaKey ||
            target?.isContentEditable ||
            ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName)
          ) {
            return;
          }
          useCalciumStore.getState().setArtery(KEYS[event.key]);
          event.preventDefault();
          event.stopPropagation();
        },
        true
      );
    }
  }

  onSetToolActive() {
    const viewport = activeViewport(CalciumScoreTool.services);
    const group =
      viewport && ToolGroupManager.getToolGroupForViewport(viewport.id, viewport.renderingEngineId);
    if (group?.id === this.toolGroupId) {
      showCalciumCandidates(viewport, CalciumScoreTool.services);
    }
  }

  mouseClickCallback = evt => {
    const { element, currentPoints } = evt.detail;
    const viewport = getEnabledElement(element)?.viewport;
    if (viewport) {
      assignCalcium(
        viewport,
        currentPoints.world,
        useCalciumStore.getState().artery,
        CalciumScoreTool.services
      );
    }
  };
}
