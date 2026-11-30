import React, { useEffect, useState, useRef } from 'react';
import PropTypes from 'prop-types';
import { useViewportRef } from '@ohif/core';
import './OHIFCornerstonePdfViewport.css';

function OHIFCornerstonePdfViewport({ displaySets, viewportId = 'pdf-viewport' }) {
  const [url, setUrl] = useState(null);
  const viewportElementRef = useRef(null);
  const viewportRef = useViewportRef(viewportId);

  useEffect(() => {
    document.body.addEventListener('drag', makePdfDropTarget);
    return function cleanup() {
      document.body.removeEventListener('drag', makePdfDropTarget);
      viewportRef.unregister();
    };
  }, []);

  const [style, setStyle] = useState('pdf-yes-click');

  const makePdfScrollable = () => {
    setStyle('pdf-yes-click');
  };

  const makePdfDropTarget = () => {
    setStyle('pdf-no-click');
  };

  if (displaySets && displaySets.length > 1) {
    throw new Error(
      'OHIFCornerstonePdfViewport: only one display set is supported for dicom pdf right now'
    );
  }

  const { renderedUrl, StudyInstanceUID, SOPInstanceUID, SeriesDescription } = displaySets[0];
  // Browsers do not draw an embedded PDF on a cross-origin isolated page (the viewer needs isolation for its
  // decoders), so there the PDF opens in a new tab: from config.imagingPlatform.viewer.pdfOpenUrl when the host
  // serves it outside the isolated page, else from the downloaded copy.
  const pdfOpenUrl = (window as any).config?.imagingPlatform?.viewer?.pdfOpenUrl as string | undefined;
  const openUrl = pdfOpenUrl
    ? pdfOpenUrl
        .replace('{StudyInstanceUID}', encodeURIComponent(StudyInstanceUID))
        .replace('{SOPInstanceUID}', encodeURIComponent(SOPInstanceUID))
    : url;

  useEffect(() => {
    const load = async () => {
      setUrl(await renderedUrl);
    };

    load();
  }, [renderedUrl]);

  return (
    <div
      className="bg-primary-black text-foreground h-full w-full"
      onClick={makePdfScrollable}
      ref={el => {
        viewportElementRef.current = el;
        if (el) {
          viewportRef.register(el);
        }
      }}
      data-viewport-id={viewportId}
    >
      {window.crossOriginIsolated ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center">
          <div className="text-lg">{SeriesDescription || 'PDF document'}</div>
          {openUrl ? (
            <a
              href={openUrl}
              target="_blank"
              rel="noreferrer"
              className="bg-primary hover:bg-primary/80 rounded px-4 py-2 font-semibold text-white"
            >
              Open PDF
            </a>
          ) : (
            <div className="text-muted-foreground">Loading...</div>
          )}
          <div className="text-muted-foreground text-sm">The document opens in a new tab.</div>
        </div>
      ) : (
        <object
          data={url}
          type="application/pdf"
          className={style}
        >
          <div>No online PDF viewer installed</div>
        </object>
      )}
    </div>
  );
}

OHIFCornerstonePdfViewport.propTypes = {
  displaySets: PropTypes.arrayOf(PropTypes.object).isRequired,
  viewportId: PropTypes.string,
};

export default OHIFCornerstonePdfViewport;
