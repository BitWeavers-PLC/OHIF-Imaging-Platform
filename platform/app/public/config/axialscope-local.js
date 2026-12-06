/** @type {AppTypes.Config} */

window.config = {
  name: 'config/axialscope-local.js',
  // AxialScopeLocal serves the viewer at /images/ and DICOMweb (behind its login) at /dicom-web.
  routerBasename: '/images/',
  whiteLabeling: {
    createLogoComponentFn: function (React) {
      return React.createElement(
        'a',
        {
          target: '_self',
          rel: 'noopener noreferrer',
          className: 'inline-flex items-center gap-2 text-white text-lg font-semibold',
          href: '/',
        },
        React.createElement('img', {
          src: `${window.PUBLIC_URL || '/'}assets/favicon-32x32.png`,
          alt: 'AxialScope logo',
          className: 'h-5 w-5 shrink-0 rounded-sm',
        }),
        React.createElement('span', null, 'AxialScope'),
        // AxialScope Local only: tells the on-site viewer apart from AxialScope cloud's (same teal as the app).
        React.createElement(
          'span',
          {
            style: {
              background: '#3F7583',
              color: '#ffffff',
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              lineHeight: 1,
              padding: '3px 6px',
              borderRadius: '4px',
            },
          },
          'LOCAL'
        )
      );
    },
  },
  // Keep default config backward-compatible; use `config/imaging-platform.js`
  // to force the overlay mode/extension entrypoint.
  extensions: [],
  modes: [],
  customizationService: {},
  showStudyList: false,
  // Decode workers (J2K decode is the slowest step); capped at hardwareConcurrency - 1.
  maxNumberOfWebWorkers: 6,
  // RadiAnt-style: the first click/drag on a viewport acts, instead of only activating it.
  activateViewportBeforeInteraction: false,
  // below flag is for performance reasons, but it might not work for all servers
  showWarningMessageForCrossOrigin: true,
  showCPUFallbackMessage: true,
  showLoadingIndicator: true,
  experimentalStudyBrowserSort: false,
  strictZSpacingForVolumeViewport: true,
  groupEnabledModesFirst: true,
  imagingPlatform: {
    brand: {
      appName: 'AxialScope',
      hideOHIFReferences: true,
      supportUrl: 'https://support.imagingplatform.local',
    },
    uiThemePreset: 'meddreamLike',
    studyBrowserDefaultView: 'thumbnails',
    toolbar: {
      responsiveOverflow: true,
      overflowMinVisible: 8,
      bufferToMoreCount: 0,
      alwaysShowMore: true,
      leftGuardPx: 12,
      // Tools start at the image area's left edge (follow the left panel).
      alignToViewport: true,
      minRightActionsPx: 44,
      rightReservationMode: 'measured',
      maxVisibleButtons: null,
      debug: false,
    },
    viewer: {
      patientInfoSingleLine: true,
      undoRedoPlacement: 'toolbar-responsive',
      panelAutoFit: true,
      // The DICOMweb proxy is read-only (GET/HEAD), so SR save would always fail.
      allowSRSave: false,
      // Studies open at /images/study?uid=<StudyInstanceUID> (see AxialScopeLocal StudyController.view).
      routeName: 'study',
      // PDFs (e.g. the stored diagnosis reports) open in a new tab from AxialScopeLocal, behind its login.
      pdfOpenUrl: '/api/studies/{StudyInstanceUID}/pdf/{SOPInstanceUID}',
      // Off: hospital PCs are shared, and images kept on disk would open again without AxialScopeLocal's
      // login or audit. false also unregisters the service worker and deletes any cache left by it.
      diskCache: { enabled: false },
    },
  },
  // Backward-compatible flat keys; migration target is `imagingPlatform`.
  uiThemePreset: 'meddreamLike',
  studyBrowserDefaultView: 'thumbnails',
  studyBrowserPanelAutoFit: true,
  toolbarResponsiveOverflow: true,
  toolbarOverflowMinVisible: 8,
  toolbarBufferToMoreCount: 0,
  toolbarMoreAlwaysVisible: true,
  toolbarOverflowDebug: false,
  toolbarLeftGuardPx: 12,
  toolbarMinRightActionsPx: 44,
  toolbarRightReservationMode: 'measured',
  patientInfoSingleLine: true,
  undoRedoPlacement: 'toolbar-responsive',
  toolbarOnlyMPRDropdown: true,
  measurementPrimaryToolId: 'Length',
  headerToolsFirstCollapse: true,
  brand: {
    appName: 'AxialScope',
    hideOHIFReferences: true,
    supportUrl: 'https://support.imagingplatform.local',
  },
  measurementTrackingMode: 'simplified',
  allowMultiSelectExport: false,
  maxNumRequests: {
    interaction: 20,
    thumbnail: 5,
    // Also the pool for MPR/MIP/3D volume slices and stack prefetch; 2 starved them.
    prefetch: 8,
  },
  studyPrefetcher: {
    // Off: it restarts on every display-set change and clears the shared prefetch queue
    // (StudyPrefetcherService clearRequestStack), cancelling volume and stack loads.
    enabled: false,
    displaySetsCount: 1,
    maxNumPrefetchRequests: 2,
    order: 'closest',
  },
  showErrorDetails: 'dev', // 'always', 'dev', 'production'
  // filterQueryParam: false,
  // Defines multi-monitor layouts
  multimonitor: [
    {
      id: 'split',
      test: ({ multimonitor }) => multimonitor === 'split',
      screens: [
        {
          id: 'ohif0',
          screen: null,
          location: {
            screen: 0,
            width: 0.5,
            height: 1,
            left: 0,
            top: 0,
          },
          options: 'location=no,menubar=no,scrollbars=no,status=no,titlebar=no',
        },
        {
          id: 'ohif1',
          screen: null,
          location: {
            width: 0.5,
            height: 1,
            left: 0.5,
            top: 0,
          },
          options: 'location=no,menubar=no,scrollbars=no,status=no,titlebar=no',
        },
      ],
    },

    {
      id: '2',
      test: ({ multimonitor }) => multimonitor === '2',
      screens: [
        {
          id: 'ohif0',
          screen: 0,
          location: {
            width: 1,
            height: 1,
            left: 0,
            top: 0,
          },
          options: 'fullscreen=yes,location=no,menubar=no,scrollbars=no,status=no,titlebar=no',
        },
        {
          id: 'ohif1',
          screen: 1,
          location: {
            width: 1,
            height: 1,
            left: 0,
            top: 0,
          },
          options: 'fullscreen=yes,location=no,menubar=no,scrollbars=no,status=no,titlebar=no',
        },
      ],
    },
  ],
  defaultDataSourceName: 'ohif',
  /* Dynamic config allows user to pass "configUrl" query string this allows to load config without recompiling application. The regex will ensure valid configuration source */
  // dangerouslyUseDynamicConfig: {
  //   enabled: true,
  //   // regex will ensure valid configuration source and default is /.*/ which matches any character. To use this, setup your own regex to choose a specific source of configuration only.
  //   // Example 1, to allow numbers and letters in an absolute or sub-path only.
  //   // regex: /(0-9A-Za-z.]+)(\/[0-9A-Za-z.]+)*/
  //   // Example 2, to restricts to either hosptial.com or othersite.com.
  //   // regex: /(https:\/\/hospital.com(\/[0-9A-Za-z.]+)*)|(https:\/\/othersite.com(\/[0-9A-Za-z.]+)*)/
  //   regex: /.*/,
  // },
  dataSources: [
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'ohif',
      configuration: {
        friendlyName: 'Image server',
        name: 'ImageServer',
        wadoUriRoot: '/wado',
        qidoRoot: '/dicom-web',
        wadoRoot: '/dicom-web',
        qidoSupportsIncludeField: false,
        imageRendering: 'wadors',
        thumbnailRendering: 'wadors',
        enableStudyLazyLoad: true,
        supportsFuzzyMatching: false,
        supportsWildcard: true,
        staticWado: true,
        singlepart: 'bulkdata,video',
        // whether the data source should use retrieveBulkData to grab metadata,
        // and in case of relative path, what would it be relative to, options
        // are in the series level or study level (some servers like series some study)
        bulkDataURI: {
          enabled: true,
          relativeResolution: 'studies',
          transform: url => url.replace('/pixeldata.mp4', '/rendered'),
        },
        omitQuotationForMultipartRequest: true,
      },
    },
  ],
  // segmentation: {
  //   segmentLabel: {
  //     enabledByDefault: true,
  //     labelColor: [255, 255, 0, 1], // must be an array
  //     hoverTimeout: 1,
  //     background: 'rgba(100, 100, 100, 0.5)', // can be any valid css color
  //   },
  // },
};
