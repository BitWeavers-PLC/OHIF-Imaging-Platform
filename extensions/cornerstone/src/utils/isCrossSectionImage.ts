import { metaData } from '@cornerstonejs/core';

const SECONDARY_CAPTURE = '1.2.840.10008.5.1.4.1.1.7';

/** A 3D render or screenshot: its own orientation cube, if any, is the only valid one. */
export const isSecondaryCapture = (imageId?: string) =>
  String(imageId && metaData.get('instance', imageId)?.SOPClassUID).startsWith(SECONDARY_CAPTURE);

/**
 * Fork: a real slice of the scan, which can share position and zoom with the scan's other
 * series. Not a 3D render, curved vessel view or screenshot: those carry the scan's frame of
 * reference but no (or made-up) orientation, and Cornerstone then assumes an axial plane.
 */
export function isCrossSection(instance?: {
  SOPClassUID?: string;
  ImageOrientationPatient?: unknown;
  ImageType?: string | string[];
}): boolean {
  const imageType = [].concat(instance?.ImageType ?? []).join('\\');
  return (
    Boolean(instance?.ImageOrientationPatient) &&
    !String(instance?.SOPClassUID).startsWith(SECONDARY_CAPTURE) &&
    !imageType.split('\\').includes('SECONDARY')
  );
}

export default (imageId?: string) =>
  Boolean(imageId) && isCrossSection(metaData.get('instance', imageId));
