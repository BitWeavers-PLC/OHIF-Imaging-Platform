import { create } from 'zustand';

/** Fork: points clicked along a vessel for curved MPR (world coordinates, in order). */
type CenterlineState = {
  points: number[][];
  // The scan they belong to; a click on another scan starts a new line.
  frameOfReferenceUID?: string;
  add: (point: number[], frameOfReferenceUID?: string) => void;
  undoLast: () => void;
  clear: () => void;
};

export const useCenterlineStore = create<CenterlineState>(set => ({
  points: [],
  add: (point, frameOfReferenceUID) =>
    set(state => ({
      frameOfReferenceUID,
      points: [
        ...(state.frameOfReferenceUID === frameOfReferenceUID ? state.points : []),
        [...point],
      ],
    })),
  undoLast: () => set(({ points }) => ({ points: points.slice(0, -1) })),
  clear: () => set({ points: [] }),
}));
