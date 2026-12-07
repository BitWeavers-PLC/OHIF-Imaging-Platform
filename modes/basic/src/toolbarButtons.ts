import type { Button } from '@ohif/core/types';

import { ViewportGridService } from '@ohif/core';
import i18n from 'i18next';
// Fork: the file, not the package index, which imports this mode back.
import { toolbarButtons as segmentationButtons } from '../../segmentation/src/toolbarButtons';

const callbacks = (toolName: string) => [
  {
    commandName: 'setViewportForToolConfiguration',
    commandOptions: {
      toolName,
    },
  },
];

export const setToolActiveToolbar = {
  commandName: 'setToolActiveToolbar',
  commandOptions: {
    toolGroupIds: ['default', 'mpr', 'SRToolGroup', 'volume3d'],
  },
};

/**
 * Fork: primary toolbar, grouped like RadiAnt. Common tools sit directly on the bar;
 * lists only hold presets and rarer tools. Each group is separated by a divider (Toolbar.tsx
 * reads the `group` prop set below); overflow goes to More from the right.
 */
export const primaryToolbarGroups = {
  navigate: ['StackScroll', 'WindowLevelTools', 'Pan', 'Zoom', 'Magnify', 'Reset'],
  measure: [
    'Length',
    'Angle',
    'EllipticalROI',
    'RectangleROI',
    'Bidirectional',
    'ArrowAnnotate',
    'Probe',
    'MeasurementTools',
  ],
  image: ['rotate-left', 'rotate-right', 'flipHorizontal', 'flipVertical', 'invert', 'Subtract'],
  // 'SlabTools' is the single MIP control: MIP layout first, then slab projections.
  layout: ['Layout', 'MPR', 'Panoramic', 'SlabTools', 'VolumeRendering3D', 'Crosshairs'],
  sync: ['ImageSliceSync', 'AutoAlign', 'VOISync', 'ReferenceLines'],
  output: ['Cine', 'Capture', 'ImageOverlayViewer', 'TagBrowser'],
  edit: ['Undo', 'Redo', 'MoreTools'],
};

const toolbarButtons: Button[] = [
  // sections
  {
    id: 'MeasurementTools',
    uiType: 'ohif.toolButtonList',
    props: {
      buttonSection: true,
    },
  },
  {
    id: 'WindowLevelTools',
    uiType: 'ohif.toolButtonList',
    props: {
      buttonSection: true,
    },
  },
  {
    id: 'MoreTools',
    uiType: 'ohif.toolButtonList',
    props: {
      buttonSection: true,
    },
  },
  {
    id: 'AdvancedRenderingControls',
    uiType: 'ohif.advancedRenderingControls',
    props: {
      buttonSection: true,
    },
  },
  // tool defs
  {
    id: 'modalityLoadBadge',
    uiType: 'ohif.modalityLoadBadge',
    props: {
      icon: 'Status',
      label: i18n.t('Buttons:Status'),
      tooltip: i18n.t('Buttons:Status'),
      evaluate: {
        name: 'evaluate.modalityLoadBadge',
        hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'navigationComponent',
    uiType: 'ohif.navigationComponent',
    props: {
      icon: 'Navigation',
      label: i18n.t('Buttons:Navigation'),
      tooltip: i18n.t('Buttons:Navigate between segments/measurements and manage their visibility'),
      evaluate: {
        name: 'evaluate.navigationComponent',
        hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'trackingStatus',
    uiType: 'ohif.trackingStatus',
    props: {
      icon: 'TrackingStatus',
      label: i18n.t('Buttons:Tracking Status'),
      tooltip: i18n.t('Buttons:View and manage tracking status of measurements and annotations'),
      evaluate: {
        name: 'evaluate.trackingStatus',
        hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'dataOverlayMenu',
    uiType: 'ohif.dataOverlayMenu',
    props: {
      icon: 'ViewportViews',
      label: i18n.t('Buttons:Data Overlay'),
      tooltip: i18n.t(
        'Buttons:Configure data overlay options and manage foreground/background display sets'
      ),
      evaluate: 'evaluate.dataOverlayMenu',
    },
  },
  {
    id: 'orientationMenu',
    uiType: 'ohif.orientationMenu',
    props: {
      icon: 'OrientationSwitch',
      label: i18n.t('Buttons:Orientation'),
      tooltip: i18n.t(
        'Buttons:Change viewport orientation between axial, sagittal, coronal and reformat planes'
      ),
      evaluate: {
        name: 'evaluate.orientationMenu',
        // hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'windowLevelMenuEmbedded',
    uiType: 'ohif.windowLevelMenuEmbedded',
    props: {
      icon: 'WindowLevel',
      label: i18n.t('Buttons:Window Level'),
      tooltip: i18n.t('Buttons:Adjust window/level presets and customize image contrast settings'),
      evaluate: {
        name: 'evaluate.windowLevelMenuEmbedded',
        hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'windowLevelMenu',
    uiType: 'ohif.windowLevelMenu',
    props: {
      icon: 'WindowLevel',
      label: i18n.t('Buttons:Window Level'),
      tooltip: i18n.t('Buttons:Adjust window/level presets and customize image contrast settings'),
      evaluate: {
        name: 'evaluate.windowLevelMenu',
      },
    },
  },
  {
    id: 'voiManualControlMenu',
    uiType: 'ohif.voiManualControlMenu',
    props: {
      icon: 'WindowLevelAdvanced',
      label: i18n.t('Buttons:Advanced Window Level'),
      tooltip: i18n.t('Buttons:Advanced window/level settings with manual controls and presets'),
      evaluate: 'evaluate.voiManualControlMenu',
    },
  },
  {
    id: 'thresholdMenu',
    uiType: 'ohif.thresholdMenu',
    props: {
      icon: 'Threshold',
      label: i18n.t('Buttons:Threshold'),
      tooltip: i18n.t('Buttons:Image threshold settings'),
      evaluate: {
        name: 'evaluate.thresholdMenu',
        hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'opacityMenu',
    uiType: 'ohif.opacityMenu',
    props: {
      icon: 'Opacity',
      label: i18n.t('Buttons:Opacity'),
      tooltip: i18n.t('Buttons:Image opacity settings'),
      evaluate: {
        name: 'evaluate.opacityMenu',
        hideWhenDisabled: true,
      },
    },
  },
  {
    id: 'Colorbar',
    uiType: 'ohif.colorbar',
    props: {
      type: 'tool',
      label: i18n.t('Buttons:Colorbar'),
    },
  },
  {
    id: 'Reset',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-reset',
      label: i18n.t('Buttons:Reset View'),
      tooltip: i18n.t('Buttons:Reset View'),
      commands: 'resetViewport',
      evaluate: 'evaluate.action',
    },
  },
  {
    id: 'rotate-left',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-rotate-left',
      label: i18n.t('Buttons:Rotate Left'),
      tooltip: i18n.t('Buttons:Rotate -90'),
      commands: 'rotateViewportCCW',
      evaluate: [
        'evaluate.action',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'rotate-right',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-rotate-right',
      label: i18n.t('Buttons:Rotate Right'),
      tooltip: i18n.t('Buttons:Rotate +90'),
      commands: 'rotateViewportCW',
      evaluate: [
        'evaluate.action',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'flipVertical',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-flip-vertical',
      label: i18n.t('Buttons:Flip Vertical'),
      tooltip: i18n.t('Buttons:Flip Vertically'),
      commands: 'flipViewportVertical',
      evaluate: [
        'evaluate.viewportProperties.toggle',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video', 'volume3d'],
        },
      ],
    },
  },
  {
    id: 'flipHorizontal',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-flip-horizontal',
      label: i18n.t('Buttons:Flip Horizontal'),
      tooltip: i18n.t('Buttons:Flip Horizontally'),
      commands: 'flipViewportHorizontal',
      evaluate: [
        'evaluate.viewportProperties.toggle',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video', 'volume3d'],
        },
      ],
    },
  },
  {
    id: 'ImageSliceSync',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'link',
      label: i18n.t('Buttons:Image Slice Sync'),
      tooltip: i18n.t('Buttons:Enable position synchronization on stack viewports'),
      commands: {
        commandName: 'toggleSynchronizer',
        commandOptions: {
          type: 'imageSlice',
        },
      },
      evaluate: [
        'evaluate.cornerstone.synchronizer',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video', 'volume3d'],
        },
      ],
    },
  },
  {
    // Fork: CT vs CT, moves the other viewports to the matching anatomy (alignByAnatomy).
    id: 'AutoAlign',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-stack-image-sync',
      label: i18n.t('Buttons:Auto-align (CT)'),
      tooltip: i18n.t('Buttons:Move other CT viewports to the matching anatomy'),
      commands: 'alignByAnatomy',
      evaluate: {
        name: 'evaluate.viewport.supported',
        unsupportedViewportTypes: ['video', 'volume3d'],
      },
    },
  },
  {
    id: 'VOISync',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-voi-sync',
      label: i18n.t('Buttons:Window Level Sync'),
      tooltip: i18n.t('Buttons:Link window/level across viewports of the same modality'),
      commands: {
        commandName: 'toggleSynchronizer',
        commandOptions: {
          type: 'voi',
        },
      },
      evaluate: [
        'evaluate.cornerstone.synchronizer',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video', 'volume3d'],
        },
      ],
    },
  },
  {
    id: 'ReferenceLines',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-referenceLines',
      label: i18n.t('Buttons:Reference Lines'),
      tooltip: i18n.t('Buttons:Show Reference Lines'),
      commands: 'toggleEnabledDisabledToolbar',
      listeners: {
        [ViewportGridService.EVENTS.ACTIVE_VIEWPORT_ID_CHANGED]: callbacks('ReferenceLines'),
        [ViewportGridService.EVENTS.VIEWPORTS_READY]: callbacks('ReferenceLines'),
      },
      evaluate: [
        'evaluate.cornerstoneTool.toggle',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'ImageOverlayViewer',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'toggle-dicom-overlay',
      label: i18n.t('Buttons:Image Overlay'),
      tooltip: i18n.t('Buttons:Toggle Image Overlay'),
      commands: 'toggleEnabledDisabledToolbar',
      evaluate: [
        'evaluate.cornerstoneTool.toggle',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'StackScroll',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-stack-scroll',
      label: i18n.t('Buttons:Browse'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'invert',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-invert',
      label: i18n.t('Buttons:Invert'),
      tooltip: i18n.t('Buttons:Invert Colors'),
      commands: 'invertViewport',
      evaluate: [
        'evaluate.viewportProperties.toggle',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'Probe',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-probe',
      label: i18n.t('Buttons:Probe'),
      tooltip: i18n.t('Buttons:Probe'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Cine',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-cine',
      label: i18n.t('Buttons:Cine'),
      tooltip: i18n.t('Buttons:Cine'),
      commands: 'toggleCine',
      evaluate: [
        'evaluate.cine',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['volume3d'],
        },
      ],
    },
  },
  {
    id: 'Angle',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-angle',
      label: i18n.t('Buttons:Angle'),
      tooltip: i18n.t('Buttons:Angle'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'CobbAngle',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-cobb-angle',
      label: i18n.t('Buttons:Cobb Angle'),
      tooltip: i18n.t('Buttons:Cobb Angle'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Magnify',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-magnify',
      label: i18n.t('Buttons:Zoom-in'),
      tooltip: i18n.t('Buttons:Zoom-in'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'CalibrationLine',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-calibration',
      label: i18n.t('Buttons:Calibration'),
      tooltip: i18n.t('Buttons:Calibration Line'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  // Fork: extra measuring tools (in the Measure menu).
  {
    id: 'Polyline',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-polyline',
      label: i18n.t('Buttons:Polyline'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'HeightDifference',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-height-difference',
      label: i18n.t('Buttons:Height difference'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'CTR',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-ctr',
      label: i18n.t('Buttons:CTR'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'Label',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-text-label',
      label: i18n.t('Buttons:Text'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'SpineLabel',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-spine-label',
      label: i18n.t('Buttons:Spine labels'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'TTTG',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-tttg',
      label: i18n.t('Buttons:TT-TG'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  // Fork: side panels for occasional studies, opened from More (PanelButtons OPENED_FROM_MORE).
  ...[
    [
      'CalciumScorePanel',
      'tab-calcium',
      i18n.t('Buttons:Calcium score'),
      '@ohif/extension-cornerstone.panelModule.calciumScore',
    ],
    [
      'TimeIntensityPanel',
      'tab-time-intensity',
      i18n.t('Buttons:Time–intensity curves'),
      '@ohif/extension-imaging-platform.panelModule.timeIntensity',
    ],
  ].map(([id, icon, label, panelId]) => ({
    id,
    uiType: 'ohif.toolButton',
    props: {
      icon,
      label,
      tooltip: label,
      commands: { commandName: 'togglePanel', commandOptions: { panelId } },
    },
  })),
  {
    id: 'TagBrowser',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'dicom-tag-browser',
      label: i18n.t('Buttons:Dicom Tag Browser'),
      tooltip: i18n.t('Buttons:Dicom Tag Browser'),
      commands: 'openDICOMTagViewer',
    },
  },
  {
    id: 'AdvancedMagnify',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-loupe',
      label: i18n.t('Buttons:Magnify Probe'),
      tooltip: i18n.t('Buttons:Magnify Probe'),
      commands: 'toggleActiveDisabledToolbar',
      evaluate: [
        'evaluate.cornerstoneTool.toggle.ifStrictlyDisabled',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'UltrasoundDirectionalTool',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-ultrasound-bidirectional',
      label: i18n.t('Buttons:Ultrasound Directional'),
      tooltip: i18n.t('Buttons:Ultrasound Directional'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        {
          name: 'evaluate.modality.supported',
          supportedModalities: ['US'],
        },
      ],
    },
  },
  {
    id: 'WindowLevelRegion',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-window-region',
      label: i18n.t('Buttons:Window Level Region'),
      tooltip: i18n.t('Buttons:Window Level Region'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video'],
        },
      ],
    },
  },
  {
    id: 'Length',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-length',
      label: i18n.t('Buttons:Length'),
      tooltip: i18n.t('Buttons:Length Tool'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Bidirectional',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-bidirectional',
      label: i18n.t('Buttons:Bidirectional'),
      tooltip: i18n.t('Buttons:Bidirectional Tool'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'ArrowAnnotate',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-annotate',
      label: i18n.t('Buttons:Annotation'),
      tooltip: i18n.t('Buttons:Arrow Annotate'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'EllipticalROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-ellipse',
      label: i18n.t('Buttons:Ellipse'),
      tooltip: i18n.t('Buttons:Ellipse ROI'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'RegionVolume',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-freehand-roi',
      label: i18n.t('Buttons:Volume'),
      tooltip: i18n.t('Buttons:Click a structure to measure its volume'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'CalciumScore',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-probe',
      label: i18n.t('Buttons:Calcium'),
      tooltip: i18n.t('Buttons:Coronary calcium score'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'RectangleROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-rectangle',
      label: i18n.t('Buttons:Rectangle'),
      tooltip: i18n.t('Buttons:Rectangle ROI'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'CircleROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-circle',
      label: i18n.t('Buttons:Circle'),
      tooltip: i18n.t('Buttons:Circle Tool'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'PlanarFreehandROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-freehand-roi',
      label: i18n.t('Buttons:Freehand ROI'),
      tooltip: i18n.t('Buttons:Freehand ROI'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'SplineROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-spline-roi',
      label: i18n.t('Buttons:Spline ROI'),
      tooltip: i18n.t('Buttons:Spline ROI'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'LivewireContour',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-livewire',
      label: i18n.t('Buttons:Edge-snap ROI'),
      tooltip: i18n.t(
        'Buttons:Click points around a structure; the outline snaps to the edges between them (livewire)'
      ),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  // Fork: RadiAnt-style window presets under the W/L split button (keys 0-9).
  ...(
    [
      ['WLDefault', 'Default window', 'resetWindowLevel', {}],
      ['WLFull', 'Full dynamic range', 'fullDynamicRange', {}],
      ['WLAbdomen', 'Abdomen', 'setWindowLevelPreset', { presetName: 'ct-abdomen' }],
      ['WLAngio', 'Angio', 'setWindowLevelPreset', { presetName: 'ct-angio' }],
      ['WLBone', 'Bone', 'setWindowLevelPreset', { presetName: 'ct-bone' }],
      ['WLBrain', 'Brain', 'setWindowLevelPreset', { presetName: 'ct-brain' }],
      ['WLChest', 'Chest', 'setWindowLevelPreset', { presetName: 'ct-mediastinum' }],
      ['WLLung', 'Lung', 'setWindowLevelPreset', { presetName: 'ct-lung' }],
      ['WLStroke', 'Stroke', 'setWindowLevelPreset', { presetName: 'ct-stroke' }],
      ['WLSubdural', 'Subdural', 'setWindowLevelPreset', { presetName: 'ct-subdural' }],
      ['WLADC', 'ADC (MR)', 'setWindowLevelPreset', { presetName: 'mr-adc' }],
    ] as const
  ).map(([id, label, commandName, commandOptions]) => ({
    id,
    uiType: 'ohif.toolButton',
    // No icon: a plain text list, like RadiAnt's presets menu.
    props: {
      label: i18n.t(`Buttons:${label}`),
      commands: { commandName, commandOptions },
      evaluate: 'evaluate.action',
    },
  })),
  {
    // Fork: MR post − pre contrast (imaging-platform subtractSeries).
    id: 'Subtract',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-subtract',
      label: i18n.t('Buttons:Subtraction'),
      tooltip: i18n.t('Buttons:Post minus pre contrast (MR)'),
      commands: 'subtractSeries',
      evaluate: [
        'evaluate.action',
        { name: 'evaluate.modality.supported', supportedModalities: ['MR'] },
      ],
    },
  },
  // Window Level
  {
    id: 'WindowLevel',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-window-level',
      label: i18n.t('Buttons:Window Level'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['wholeSlide'],
        },
      ],
    },
  },
  {
    id: 'Pan',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-move',
      label: i18n.t('Buttons:Pan'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Zoom',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-zoom',
      label: i18n.t('Buttons:Zoom'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'MPR',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-mpr',
      label: i18n.t('Buttons:MPR'),
      tooltip: i18n.t('Buttons:MPR'),
      commands: {
        commandName: 'toggleHangingProtocol',
        commandOptions: {
          protocolId: 'mpr',
        },
      },
      evaluate: 'evaluate.displaySetIsReconstructable',
    },
  },
  {
    id: 'MIP',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'layout-advanced-mpr',
      label: i18n.t('Buttons:MIP layout (rotating)'),
      tooltip: i18n.t(
        'Buttons:MIP: wheel rotates, click jumps, middle or Ctrl+drag adjusts brightness/contrast, Shift+drag pans'
      ),
      commands: {
        commandName: 'toggleHangingProtocol',
        commandOptions: {
          protocolId: 'mip',
        },
      },
      evaluate: 'evaluate.displaySetIsReconstructable',
    },
  },
  {
    id: 'SlabTools',
    uiType: 'ohif.toolButtonList',
    props: {
      buttonSection: true,
    },
  },
  // Slab projections on the active MPR viewport (setViewportSlab). Thin slice = normal MPR.
  ...[
    ['SlabMIP10', 'MIP slab 10 mm', 'mip', 10, 'tool-slab'],
    ['SlabMIP20', 'MIP slab 20 mm', 'mip', 20, 'tool-slab'],
    ['SlabMIPFull', 'MIP slab full volume', 'mip', 'fullVolume', 'tool-slab'],
    ['SlabMinIP10', 'MinIP slab 10 mm (airways)', 'minip', 10, 'tool-slab'],
    ['SlabAvgIP5', 'AvgIP slab 5 mm', 'avg', 5, 'tool-slab'],
    ['SlabOff', 'Thin slice (slab off)', undefined, undefined, 'tool-reset'],
  ].map(([id, label, blendMode, slabThickness, icon]) => ({
    id,
    uiType: 'ohif.toolButton',
    props: {
      icon,
      label: i18n.t(`Buttons:${label}`),
      tooltip: i18n.t(`Buttons:${label}`),
      commands: { commandName: 'setViewportSlab', commandOptions: { blendMode, slabThickness } },
      evaluate: [
        'evaluate.action',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['stack', 'video', 'volume3d', 'wholeSlide'],
          disabledText: i18n.t('Buttons:Open MPR to use slab projections'),
        },
      ],
    },
  })),
  // Fork: CT angio bone removal on the rotating MIP (MIP layout only).
  {
    id: 'BoneRemoval',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-eraser',
      label: i18n.t('Buttons:Remove bone'),
      tooltip: i18n.t('Buttons:Remove bone: click a bone on the MIP view; click again to stop'),
      commands: {
        commandName: 'toggleActiveDisabledToolbar',
        commandOptions: { toolGroupId: 'mip', activeOnly: true, offTool: 'MIPJumpToClickTool' },
      },
      evaluate: {
        name: 'evaluate.mipLayout',
        toolName: 'BoneRemoval',
        disabledText: i18n.t('Buttons:Open the MIP layout to remove bone'),
      },
    },
  },
  // Fork: dental panoramic; opens MPR, then clicks along the arch on the axial view.
  {
    id: 'Panoramic',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-spline-roi',
      label: i18n.t('Buttons:Panoramic'),
      tooltip: i18n.t(
        'Buttons:Dental panoramic: opens MPR; click along the arch on the axial view, Backspace takes the last point back, Esc starts over'
      ),
      commands: { commandName: 'togglePanoramic' },
      evaluate: [
        'evaluate.displaySetIsReconstructable',
        { name: 'evaluate.mprLayout', toolName: 'Centerline' },
      ],
    },
  },
  // Fork: curved MPR; click along a vessel on the MIP or MPR views (MIP layout only).
  {
    id: 'Centerline',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-spline-roi',
      label: i18n.t('Buttons:Curved MPR'),
      tooltip: i18n.t(
        'Buttons:Curved MPR: click along a vessel on any view; Backspace takes the last point back, Esc starts over'
      ),
      commands: [
        {
          commandName: 'toggleActiveDisabledToolbar',
          commandOptions: { toolGroupId: 'mip', activeOnly: true, offTool: 'MIPJumpToClickTool' },
        },
        {
          commandName: 'toggleActiveDisabledToolbar',
          commandOptions: { toolGroupId: 'mpr', activeOnly: true },
        },
      ],
      evaluate: {
        name: 'evaluate.mipLayout',
        toolName: 'Centerline',
        disabledText: i18n.t('Buttons:Open the MIP layout to use curved MPR'),
      },
    },
  },
  ...[
    ['BoneRemovalUndo', 'Undo bone removal', 'undoBoneRemoval', 'Undo'],
    ['BoneRestore', 'Restore all bone', 'restoreBone', 'tool-reset'],
  ].map(([id, label, commandName, icon]) => ({
    id,
    uiType: 'ohif.toolButton',
    props: {
      icon,
      label: i18n.t(`Buttons:${label}`),
      tooltip: i18n.t(`Buttons:${label}`),
      commands: { commandName },
      evaluate: {
        name: 'evaluate.mipLayout',
        disabledText: i18n.t('Buttons:Open the MIP layout to remove bone'),
      },
    },
  })),
  {
    id: 'VolumeRendering3D',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'layout-advanced-3d-only',
      label: '3D VR',
      tooltip: '3D Volume Rendering',
      commands: {
        commandName: 'toggleHangingProtocol',
        commandOptions: {
          protocolId: 'only3D',
        },
      },
      evaluate: 'evaluate.displaySetIsReconstructable',
    },
  },
  {
    id: 'TrackballRotate',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-3d-rotate',
      label: i18n.t('Buttons:3D Rotate'),
      commands: setToolActiveToolbar,
      evaluate: {
        name: 'evaluate.cornerstoneTool',
        disabledText: i18n.t('Buttons:Select a 3D viewport to enable this tool'),
      },
    },
  },
  {
    id: 'VolumeCropping',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-3d-rotate',
      label: i18n.t('Buttons:3D Crop'),
      tooltip: i18n.t('Buttons:Drag the coloured handles to crop the 3D volume'),
      commands: setToolActiveToolbar,
      evaluate: {
        name: 'evaluate.cornerstoneTool',
        disabledText: i18n.t('Buttons:Select a 3D viewport to enable this tool'),
      },
    },
  },
  // Image filters on the active viewport (setViewportFilter).
  ...[
    ['FilterSharpenLow', 'Sharpen (low)', { sharpening: 0.2 }],
    ['FilterSharpenHigh', 'Sharpen (high)', { sharpening: 0.5 }],
    ['FilterSmooth', 'Smooth', { smoothing: 2 }],
    ['FilterOff', 'Filter off', {}],
  ].map(([id, label, commandOptions]) => ({
    id,
    uiType: 'ohif.toolButton',
    props: {
      icon:
        id === 'FilterOff'
          ? 'tool-reset'
          : id === 'FilterSmooth'
            ? 'filter-smooth'
            : 'filter-sharpen',
      label: i18n.t(`Buttons:${label}`),
      tooltip: i18n.t(`Buttons:${label}`),
      commands: { commandName: 'setViewportFilter', commandOptions },
      evaluate: [
        'evaluate.action',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video', 'volume3d', 'wholeSlide'],
        },
      ],
    },
  })),
  {
    id: 'Capture',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-capture',
      label: i18n.t('Buttons:Capture'),
      commands: 'showDownloadViewportModal',
      evaluate: [
        'evaluate.action',
        {
          name: 'evaluate.viewport.supported',
          unsupportedViewportTypes: ['video', 'wholeSlide'],
        },
      ],
    },
  },
  {
    id: 'Layout',
    // Fork: our layout menu (extensions/imaging-platform LayoutMenu), not OHIF's panel.
    uiType: 'imagingPlatform.layoutMenu',
    props: {
      rows: 3,
      columns: 4,
      evaluate: 'evaluate.action',
    },
  },
  {
    id: 'Crosshairs',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-crosshair',
      label: i18n.t('Buttons:Crosshairs'),
      tooltip: i18n.t(
        'Buttons:Crosshairs: drag a line to rotate, drag its end handles for a slab MIP'
      ),
      commands: {
        commandName: 'setToolActiveToolbar',
        commandOptions: {
          toolGroupIds: ['mpr'],
        },
      },
      evaluate: {
        name: 'evaluate.cornerstoneTool',
        disabledText: i18n.t('Buttons:Select an MPR viewport to enable this tool'),
      },
    },
  },
  {
    id: 'SegmentLabelTool',
    uiType: 'ohif.toolBoxButton',
    props: {
      icon: 'tool-segment-label',
      label: i18n.t('Buttons:Segment Label Display'),
      tooltip: i18n.t(
        'Buttons:Click to show or hide segment labels when hovering with your mouse.'
      ),
      commands: { commandName: 'toggleSegmentLabel' },
      evaluate: [
        'evaluate.cornerstoneTool.toggle',
        {
          name: 'evaluate.cornerstone.hasSegmentation',
        },
      ],
    },
  },
  {
    id: 'Undo',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'Undo',
      label: i18n.t('Buttons:Undo'),
      commands: {
        commandName: 'undo',
      },
      evaluate: 'evaluate.action',
    },
  },
  {
    id: 'Redo',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'Redo',
      label: i18n.t('Buttons:Redo'),
      commands: {
        commandName: 'redo',
      },
      evaluate: 'evaluate.action',
    },
  },
];

for (const [group, ids] of Object.entries(primaryToolbarGroups)) {
  for (const id of ids) {
    const button = toolbarButtons.find(b => b.id === id);
    if (button) {
      button.props = { ...button.props, group };
    }
  }
}

// Fork: sections of the More menu (a divider between groups); bar tools that move into More
// keep their bar group (above).
const moreGroups: Record<string, string> = {
  TrackballRotate: 'more-3d',
  VolumeCropping: 'more-3d',
  FilterSharpenLow: 'more-filter',
  FilterSharpenHigh: 'more-filter',
  FilterSmooth: 'more-filter',
  FilterOff: 'more-filter',
  WindowLevelRegion: 'more-view',
  AdvancedMagnify: 'more-view',
  UltrasoundDirectionalTool: 'more-other',
  SegmentLabelTool: 'more-other',
};
for (const [id, group] of Object.entries(moreGroups)) {
  const button = toolbarButtons.find(b => b.id === id);
  if (button && !button.props?.group) {
    button.props = { ...button.props, group };
  }
}

// Fork: segmentation editing tools for the segmentation panel (sections in index.tsx).
const ownIds = new Set(toolbarButtons.map(button => button.id));
toolbarButtons.push(...segmentationButtons.filter(button => !ownIds.has(button.id)));

// Fork: grow cut accepts ±1.8 SD around the click and needs >3.2 SD to the background, so on
// contrast CT (noise ~15-25 HU) low-contrast lesions such as liver cysts are refused.
// ponytail: "roughly 100 HU" is an estimate from that rule and testing, not a measured cut-off.
const oneClick = toolbarButtons.find(button => button.id === 'RegionSegmentPlus');
if (oneClick) {
  oneClick.props = {
    ...oneClick.props,
    tooltip: i18n.t(
      'Buttons:One Click Segment works best on PET. On CT the lesion must differ from its surroundings by roughly 100 HU or more, with a clear edge. Rest the mouse on it until a + cursor appears, then click; a ⊘ cursor means it cannot segment there.'
    ),
  };
}

// Fork: AxialScope tool names (clinical wording, one name per tool; tooltips say what you get).
// Applied here so the upstream button definitions, including the segmentation mode's, stay as-is.
export const toolNames: Record<string, [string, string?]> = {
  ArrowAnnotate: [i18n.t('Buttons:Arrow'), i18n.t('Buttons:Arrow with a text label')],
  Probe: [i18n.t('Buttons:Pixel value'), i18n.t('Buttons:Value at a point (HU on CT)')],
  Length: [i18n.t('Buttons:Length'), i18n.t('Buttons:Distance between two points')],
  Bidirectional: [
    i18n.t('Buttons:Bidirectional'),
    i18n.t('Buttons:Longest diameter and perpendicular width (RECIST)'),
  ],
  Angle: [i18n.t('Buttons:Angle'), i18n.t('Buttons:Angle at a vertex between two lines')],
  CobbAngle: [i18n.t('Buttons:Cobb angle'), i18n.t('Buttons:Angle between two separate lines')],
  EllipticalROI: [
    i18n.t('Buttons:Ellipse'),
    i18n.t('Buttons:Ellipse ROI: area, mean, min and max'),
  ],
  RectangleROI: [
    i18n.t('Buttons:Rectangle'),
    i18n.t('Buttons:Rectangle ROI: area, mean, min and max'),
  ],
  CircleROI: [i18n.t('Buttons:Circle'), i18n.t('Buttons:Circle ROI: area, mean, min and max')],
  PlanarFreehandROI: [
    i18n.t('Buttons:Freehand ROI'),
    i18n.t('Buttons:Draw an outline by hand: area and mean'),
  ],
  SplineROI: [
    i18n.t('Buttons:Spline ROI'),
    i18n.t('Buttons:Smooth outline through clicked points: area and mean'),
  ],
  CalibrationLine: [
    i18n.t('Buttons:Calibrate'),
    i18n.t('Buttons:Set the true length of a line (images without pixel spacing)'),
  ],
  WindowLevel: [i18n.t('Buttons:Window/level')],
  windowLevelMenu: [i18n.t('Buttons:Window/level'), i18n.t('Buttons:Window presets and color map')],
  windowLevelMenuEmbedded: [
    i18n.t('Buttons:Window/level'),
    i18n.t('Buttons:Window presets and color map'),
  ],
  voiManualControlMenu: [
    i18n.t('Buttons:Manual window/level'),
    i18n.t('Buttons:Type window and level values'),
  ],
  dataOverlayMenu: [
    i18n.t('Buttons:Overlay'),
    i18n.t('Buttons:Overlay another series or a segmentation'),
  ],
  invert: [i18n.t('Buttons:Invert'), i18n.t('Buttons:Invert grayscale (negative)')],
  Magnify: [i18n.t('Buttons:Magnifier'), i18n.t('Buttons:Magnify the area under the mouse')],
  AdvancedMagnify: [
    i18n.t('Buttons:Magnifier window'),
    i18n.t('Buttons:A movable magnified window'),
  ],
  WindowLevelRegion: [
    i18n.t('Buttons:Window from area'),
    i18n.t('Buttons:Drag a box; the window fits the values inside it'),
  ],
  'rotate-left': [i18n.t('Buttons:Rotate left'), i18n.t('Buttons:Rotate 90° counter-clockwise')],
  'rotate-right': [i18n.t('Buttons:Rotate right'), i18n.t('Buttons:Rotate 90° clockwise')],
  flipHorizontal: [i18n.t('Buttons:Flip horizontal'), i18n.t('Buttons:Mirror left to right')],
  flipVertical: [i18n.t('Buttons:Flip vertical'), i18n.t('Buttons:Mirror top to bottom')],
  Reset: [i18n.t('Buttons:Reset view'), i18n.t('Buttons:Reset zoom, pan, rotation and window')],
  ReferenceLines: [
    i18n.t('Buttons:Reference lines'),
    i18n.t('Buttons:Show where the other views cut this image'),
  ],
  ImageOverlayViewer: [
    i18n.t('Buttons:DICOM overlay'),
    i18n.t('Buttons:Show the overlay graphics stored in the image'),
  ],
  TagBrowser: [i18n.t('Buttons:DICOM tags'), i18n.t('Buttons:Show the DICOM header of this image')],
  Capture: [i18n.t('Buttons:Save image'), i18n.t('Buttons:Save the viewport as an image file')],
  UltrasoundDirectionalTool: [
    i18n.t('Buttons:US distance'),
    i18n.t('Buttons:Ultrasound directional distance'),
  ],
  SegmentLabelTool: [
    i18n.t('Buttons:Show segment names'),
    i18n.t('Buttons:Show the segment name when the mouse is over it'),
  ],
  ImageSliceSync: [
    i18n.t('Buttons:Sync scrolling'),
    i18n.t('Buttons:Scroll linked series together (F5)'),
  ],
  VOISync: [
    i18n.t('Buttons:Sync window/level'),
    i18n.t('Buttons:Link window/level across viewports of the same modality'),
  ],
  MIP: [i18n.t('Buttons:Rotating MIP')],
  TrackballRotate: [i18n.t('Buttons:Rotate 3D'), i18n.t('Buttons:Drag to rotate the 3D volume')],
  VolumeCropping: [i18n.t('Buttons:Crop 3D')],
  // Segmentation (Paint / Outline, as the panel tabs are named)
  Threshold: [
    i18n.t('Buttons:Threshold brush'),
    i18n.t('Buttons:Paint only pixels within a value range (HU on CT)'),
  ],
  Shapes: [i18n.t('Buttons:Shape fill'), i18n.t('Buttons:Fill a circle, sphere or rectangle')],
  RegionSegmentPlus: [i18n.t('Buttons:One-click region')],
  LabelMapEditWithContour: [
    i18n.t('Buttons:Edit with outline'),
    i18n.t('Buttons:Draw an outline to add to or cut from the painted region'),
  ],
  InterpolateLabelmap: [i18n.t('Buttons:Fill between slices')],
  SegmentBidirectional: [i18n.t('Buttons:Longest diameters (RECIST)')],
  PlanarFreehandContourSegmentationTool: [
    i18n.t('Buttons:Freehand outline'),
    i18n.t('Buttons:Draw an outline by hand'),
  ],
  SculptorTool: [
    i18n.t('Buttons:Sculpt outline'),
    i18n.t('Buttons:Push the outline with a round tool'),
  ],
  SplineContourSegmentationTool: [
    i18n.t('Buttons:Spline outline'),
    i18n.t('Buttons:Smooth outline through clicked points'),
  ],
  LogicalContourOperations: [i18n.t('Buttons:Combine outlines')],
  SimplifyContours: [i18n.t('Buttons:Simplify outline')],
  SmoothContours: [i18n.t('Buttons:Smooth outline')],
  Polyline: [
    i18n.t('Buttons:Polyline'),
    i18n.t('Buttons:Length along a path: click points, double-click to finish'),
  ],
  HeightDifference: [
    i18n.t('Buttons:Height difference'),
    i18n.t('Buttons:Vertical offset between two points (e.g. leg length, pelvic tilt)'),
  ],
  CTR: [
    i18n.t('Buttons:CTR'),
    i18n.t('Buttons:Cardiothoracic ratio: draw the heart width, then the chest width'),
  ],
  Label: [i18n.t('Buttons:Text'), i18n.t('Buttons:A text note on the image')],
  SpineLabel: [
    i18n.t('Buttons:Spine labels'),
    i18n.t('Buttons:Click each vertebra: the first asks its level, the rest follow (L1, L2, ...)'),
  ],
  TTTG: [
    i18n.t('Buttons:TT-TG'),
    i18n.t(
      'Buttons:Knee: click the medial and lateral posterior condyles, the trochlear groove, then the tibial tuberosity'
    ),
  ],
};
for (const [id, [label, tooltip]] of Object.entries(toolNames)) {
  const button = toolbarButtons.find(b => b.id === id);
  if (button) {
    button.props = { ...button.props, label, ...(tooltip ? { tooltip } : {}) };
  }
}

// Fork: short captions under the header icons (the label stays the tooltip). Applied to the
// segmentation mode's own header buttons too.
export const toolCaptions: Record<string, string> = {
  StackScroll: i18n.t('Buttons:Browse'),
  WindowLevel: i18n.t('Buttons:Window'),
  Pan: i18n.t('Buttons:Pan'),
  Zoom: i18n.t('Buttons:Zoom'),
  Magnify: i18n.t('Buttons:Magnify'),
  Reset: i18n.t('Buttons:Reset'),
  Length: i18n.t('Buttons:Length'),
  Angle: i18n.t('Buttons:Angle'),
  EllipticalROI: i18n.t('Buttons:Ellipse'),
  RectangleROI: i18n.t('Buttons:Rectangle'),
  Bidirectional: i18n.t('Buttons:Diameters'),
  ArrowAnnotate: i18n.t('Buttons:Arrow'),
  Probe: i18n.t('Buttons:Value'),
  CobbAngle: i18n.t('Buttons:Cobb'),
  CircleROI: i18n.t('Buttons:Circle'),
  PlanarFreehandROI: i18n.t('Buttons:Freehand'),
  SplineROI: i18n.t('Buttons:Spline'),
  LivewireContour: i18n.t('Buttons:Edge-snap'),
  CalibrationLine: i18n.t('Buttons:Calibrate'),
  RegionVolume: i18n.t('Buttons:Volume'),
  CalciumScore: i18n.t('Buttons:Calcium'),
  'rotate-left': i18n.t('Buttons:Rotate L'),
  'rotate-right': i18n.t('Buttons:Rotate R'),
  flipHorizontal: i18n.t('Buttons:Flip H'),
  flipVertical: i18n.t('Buttons:Flip V'),
  invert: i18n.t('Buttons:Invert'),
  Subtract: i18n.t('Buttons:Subtract'),
  MPR: i18n.t('Buttons:MPR'),
  MIP: i18n.t('Buttons:MIP'),
  SlabMIP10: i18n.t('Buttons:MIP 10'),
  SlabMIP20: i18n.t('Buttons:MIP 20'),
  SlabMIPFull: i18n.t('Buttons:MIP full'),
  SlabMinIP10: i18n.t('Buttons:MinIP'),
  SlabAvgIP5: i18n.t('Buttons:AvgIP'),
  SlabOff: i18n.t('Buttons:Thin'),
  BoneRemoval: i18n.t('Buttons:Remove bone'),
  BoneRemovalUndo: i18n.t('Buttons:Undo bone'),
  BoneRestore: i18n.t('Buttons:Restore bone'),
  Centerline: i18n.t('Buttons:Curved MPR'),
  Panoramic: i18n.t('Buttons:Panoramic'),
  VolumeRendering3D: i18n.t('Buttons:3D'),
  Crosshairs: i18n.t('Buttons:Crosshair'),
  ImageSliceSync: i18n.t('Buttons:Sync'),
  AutoAlign: i18n.t('Buttons:Align'),
  VOISync: i18n.t('Buttons:Sync W/L'),
  ReferenceLines: i18n.t('Buttons:Ref lines'),
  Cine: i18n.t('Buttons:Cine'),
  Capture: i18n.t('Buttons:Save'),
  ImageOverlayViewer: i18n.t('Buttons:Overlay'),
  TagBrowser: i18n.t('Buttons:Tags'),
  Undo: i18n.t('Buttons:Undo'),
  Redo: i18n.t('Buttons:Redo'),
  TrackballRotate: i18n.t('Buttons:Rotate 3D'),
  Polyline: i18n.t('Buttons:Polyline'),
  HeightDifference: i18n.t('Buttons:Height'),
  CTR: i18n.t('Buttons:CTR'),
  Label: i18n.t('Buttons:Text'),
  SpineLabel: i18n.t('Buttons:Spine'),
  TTTG: i18n.t('Buttons:TT-TG'),
};
for (const [id, caption] of Object.entries(toolCaptions)) {
  for (const button of [toolbarButtons, segmentationButtons].flat()) {
    if (button.id === id) {
      button.props = { ...button.props, caption };
    }
  }
}

export default toolbarButtons;
