import { create } from 'zustand';

/** Fork: the artery the next calcium click goes to (a segment index of utils/calciumScore.ts). */
export const useCalciumStore = create<{ artery: number; setArtery: (artery: number) => void }>(
  set => ({ artery: 3, setArtery: artery => set({ artery }) })
);
