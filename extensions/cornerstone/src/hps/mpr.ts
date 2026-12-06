import { Types } from '@ohif/core';
import i18n from 'i18next';
// Fork: the planes of one MPR layout zoom together (mprZoomSynchronizer).
export const ZOOM_SYNC_GROUP = {
  type: 'mprzoom',
  id: 'mprZoom',
  source: true,
  target: true,
};
export const VOI_SYNC_GROUP = {
  type: 'voi',
  id: 'mpr',
  source: true,
  target: true,
  options: {
    syncColormap: true,
  },
};

export const HYDRATE_SEG_SYNC_GROUP = {
  type: 'hydrateseg',
  id: 'sameFORId',
  source: true,
  target: true,
  options: {
    matchingRules: ['sameFOR'],
  },
};

const MPR_AXIAL = {
  viewportOptions: {
    viewportId: 'mpr-axial',
    toolGroupId: 'mpr',
    viewportType: 'volume',
    orientation: 'axial',
    initialImageOptions: {
      preset: 'middle',
    },
    syncGroups: [VOI_SYNC_GROUP, ZOOM_SYNC_GROUP, HYDRATE_SEG_SYNC_GROUP],
  },
  displaySets: [
    {
      id: 'activeDisplaySet',
    },
  ],
};

const MPR_SAGITTAL = {
  viewportOptions: {
    viewportId: 'mpr-sagittal',
    toolGroupId: 'mpr',
    viewportType: 'volume',
    orientation: 'sagittal',
    initialImageOptions: {
      preset: 'middle',
    },
    syncGroups: [VOI_SYNC_GROUP, ZOOM_SYNC_GROUP, HYDRATE_SEG_SYNC_GROUP],
  },
  displaySets: [
    {
      id: 'activeDisplaySet',
    },
  ],
};

const MPR_CORONAL = {
  viewportOptions: {
    viewportId: 'mpr-coronal',
    toolGroupId: 'mpr',
    viewportType: 'volume',
    orientation: 'coronal',
    initialImageOptions: {
      preset: 'middle',
    },
    syncGroups: [VOI_SYNC_GROUP, ZOOM_SYNC_GROUP, HYDRATE_SEG_SYNC_GROUP],
  },
  displaySets: [
    {
      id: 'activeDisplaySet',
    },
  ],
};

export const mpr: Types.HangingProtocol.Protocol = {
  id: 'mpr',
  name: i18n.t('Hps:MPR'),
  locked: true,
  icon: 'layout-advanced-mpr',
  isPreset: true,
  createdDate: '2021-02-23',
  modifiedDate: '2023-08-15',
  availableTo: {},
  editableBy: {},
  numberOfPriorsReferenced: 0,
  protocolMatchingRules: [],
  // Fork: load nearest-first to where the reader is (readerFirstLoader).
  imageLoadStrategy: 'readerFirst',
  callbacks: {},
  displaySetSelectors: {
    activeDisplaySet: {
      seriesMatchingRules: [
        {
          weight: 1,
          attribute: 'isReconstructable',
          constraint: {
            equals: {
              value: true,
            },
          },
          required: true,
        },
      ],
    },
  },
  stages: [
    // Fork: the axial large on the left, coronal over sagittal on the right: three columns
    // were tall and narrow, so every image was small. 1x3 stays a key (.) away.
    {
      name: 'MPR 1+2',
      viewportStructure: {
        layoutType: 'grid',
        properties: {
          rows: 2,
          columns: 2,
          layoutOptions: [
            { x: 0, y: 0, width: 1 / 2, height: 1 },
            { x: 1 / 2, y: 0, width: 1 / 2, height: 1 / 2 },
            { x: 1 / 2, y: 1 / 2, width: 1 / 2, height: 1 / 2 },
          ],
        },
      },
      viewports: [MPR_AXIAL, MPR_CORONAL, MPR_SAGITTAL],
    },
    {
      name: 'MPR 1x3',
      viewportStructure: {
        layoutType: 'grid',
        properties: {
          rows: 1,
          columns: 3,
          layoutOptions: [
            {
              x: 0,
              y: 0,
              width: 1 / 3,
              height: 1,
            },
            {
              x: 1 / 3,
              y: 0,
              width: 1 / 3,
              height: 1,
            },
            {
              x: 2 / 3,
              y: 0,
              width: 1 / 3,
              height: 1,
            },
          ],
        },
      },
      viewports: [MPR_AXIAL, MPR_SAGITTAL, MPR_CORONAL],
    },
  ],
};
