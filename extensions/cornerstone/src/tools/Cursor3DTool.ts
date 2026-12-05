import { getEnabledElement, getRenderingEngines } from '@cornerstonejs/core';
import { ReferenceCursors, annotation } from '@cornerstonejs/tools';

/** Only views of the same scan (frame of reference) can be moved to a point of another. */
export const sameScan = (a?: string, b?: string) => Boolean(a) && a === b;

/**
 * Fork: RadiAnt's 3D cursor. While the button is held (Ctrl+Shift+left, or left after Q) a
 * cross marks the point under the mouse and the other views of the same scan go to the slice
 * through it; it disappears on release. Built on ReferenceCursors, which follows the hovering
 * mouse instead.
 */
export default class Cursor3DTool extends ReferenceCursors {
  static toolName = 'Cursor3D';
  private dragging = false;
  private sourceFrameOfReferenceUID?: string;

  constructor(toolProps = {}, defaultToolProps?) {
    super(toolProps, defaultToolProps);
    const followMouse = this.mouseMoveCallback;
    this.mouseMoveCallback = evt => (this.dragging ? followMouse(evt) : false);

    this.preMouseDownCallback = evt => {
      this.dragging = true;
      this.sourceFrameOfReferenceUID = getEnabledElement(
        evt.detail.element
      )?.viewport.getFrameOfReferenceUID();
      window.addEventListener('mouseup', this.endCursor, { once: true });
      followMouse(evt);
      return true;
    };
    this.mouseDragCallback = evt => followMouse(evt);

    const moveView = this.updateViewportImage.bind(this);
    this.updateViewportImage = viewport => {
      if (sameScan(viewport.getFrameOfReferenceUID(), this.sourceFrameOfReferenceUID)) {
        moveView(viewport);
      }
    };
  }

  private endCursor = () => {
    this.dragging = false;
    this.sourceFrameOfReferenceUID = undefined;
    annotation.state
      .getAllAnnotations()
      .filter(({ metadata }) => metadata?.toolName === Cursor3DTool.toolName)
      .forEach(({ annotationUID }) => annotation.state.removeAnnotation(annotationUID));
    getRenderingEngines().forEach(engine => engine.render());
  };
}
