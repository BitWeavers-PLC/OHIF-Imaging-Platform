const instance: { ContrastBolusAgent?: string } = {};
jest.mock('@cornerstonejs/core', () => ({
  BaseVolumeViewport: class {},
  metaData: { get: (_, imageId) => (imageId === 'ct:1' ? instance : undefined) },
  cache: { getVolume: () => ({ imageIds: ['ct:1'] }) },
}));

import { BaseVolumeViewport } from '@cornerstonejs/core';
import openAtReadingPosition from './openAtReadingPosition';

const volume = (slab: number) =>
  Object.assign(Object.create(BaseVolumeViewport.prototype), {
    getActors: () => [{}],
    getSlabThickness: () => slab,
    getImageData: () => ({ metadata: { Modality: 'CT' } }),
    getVolumeId: () => 'ct',
    jumpToWorld: jest.fn(),
    setSlabThickness: jest.fn(),
    setProperties: jest.fn(),
    render: jest.fn(),
  });

const lung = { lower: -1350, upper: 150 };

async function open(withMip = true) {
  const stack = {
    getCamera: () => ({ focalPoint: [1, 2, 1591] }),
    getProperties: () => ({ voiRange: lung }),
  };
  const axial = volume(0);
  const mip = volume(756);
  let layout: Record<string, any> = { default: stack };
  const services = {
    viewportGridService: {
      getState: () => ({ viewports: new Map(Object.keys(layout).map(id => [id, {}])) }),
      getActiveViewportId: () => 'default',
    },
    cornerstoneViewportService: { getCornerstoneViewport: id => layout[id] },
  };
  const commandsManager = { runCommand: jest.fn() };
  const done = openAtReadingPosition({ servicesManager: { services }, commandsManager });
  layout = withMip ? { 'mpr-axial': axial, 'mip-mip': mip } : { 'mpr-axial': axial }; // the switch
  await done;
  return { axial, mip, commandsManager };
}

it('opens MPR views at the level being read and gives a contrast CT the angio window', async () => {
  instance.ContrastBolusAgent = 'CE';
  const { axial, mip, commandsManager } = await open();
  expect(axial.jumpToWorld).toHaveBeenCalledWith([1, 2, 1591]);
  expect(mip.jumpToWorld).not.toHaveBeenCalled(); // keeps its whole-volume slab
  expect(mip.setSlabThickness).not.toHaveBeenCalled();
  expect(mip.setProperties).toHaveBeenCalledWith({ voiRange: { lower: 0, upper: 600 } });
  expect(axial.setProperties).toHaveBeenCalledWith({ voiRange: { lower: 0, upper: 600 } });
  expect(commandsManager.runCommand).toHaveBeenCalledWith('resetCrosshairs', {});
});

it('keeps the window being read (lung) on a plain CT, its MIP a 20 mm slab at the level', async () => {
  delete instance.ContrastBolusAgent;
  const { axial, mip } = await open();
  expect(mip.setProperties).toHaveBeenCalledWith({ voiRange: lung });
  expect(axial.setProperties).toHaveBeenCalledWith({ voiRange: lung });
  expect(mip.setSlabThickness).toHaveBeenCalledWith(20);
  expect(mip.jumpToWorld).toHaveBeenCalledWith([1, 2, 1591]);
});

it('MPR (no MIP view) opens in the window being read', async () => {
  const { axial } = await open(false);
  expect(axial.setProperties).toHaveBeenCalledWith({ voiRange: lung });
});
