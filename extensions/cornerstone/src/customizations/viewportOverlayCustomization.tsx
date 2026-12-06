import React, { useEffect, useState } from 'react';
import { Enums, getEnabledElement } from '@cornerstonejs/core';
import i18n from 'i18next';

/** Fork: a MIP/MinIP slab shows its own thickness, not that of the slices it is made of. */
function Thickness({ slice, element }) {
  const readSlab = () =>
    Number((getEnabledElement(element)?.viewport as any)?.getSlabThickness?.()) || 0;
  const [slab, setSlab] = useState(readSlab);
  useEffect(() => {
    const update = () => setSlab(readSlab());
    element.addEventListener(Enums.Events.IMAGE_RENDERED, update);
    return () => element.removeEventListener(Enums.Events.IMAGE_RENDERED, update);
  }, [element]);
  const thickness = Math.max(slice, slab);
  return thickness ? <>{`${+thickness.toFixed(slab > slice ? 0 : 2)} mm`}</> : null;
}

/**
 * Fork: the plane a volume view shows when it is not the plane the series was acquired in
 * (an MPR coronal of an axial series), else undefined. By the view normal's largest axis.
 */
export function reformatPlane(viewNormal: number[], iop?: number[]): string | undefined {
  if (!viewNormal || !iop || iop.length < 6) {
    return undefined;
  }
  const [a, b, c, d, e, f] = iop.map(Number);
  const acquired = [b * f - c * e, c * d - a * f, a * e - b * d];
  if (Math.abs(acquired.reduce((sum, v, i) => sum + v * viewNormal[i], 0)) > 0.99) {
    return undefined;
  }
  const n = viewNormal.map(Math.abs);
  const max = Math.max(...n);
  return max < 0.95 ? 'Oblique' : max === n[2] ? 'Axial' : max === n[1] ? 'Coronal' : 'Sagittal';
}

/**
 * Fork: the series description as the strip shows it (a cardiac phase reads "70% · ..."; the
 * DICOM description is the same for all ten), and an MPR view's starts with its plane
 * ("Coronal · Chest 1.0 ax").
 */
function SeriesDescription({ element, referenceInstance, description }) {
  const read = () => {
    const viewport = element && (getEnabledElement(element)?.viewport as any);
    return viewport?.getVolumeId
      ? reformatPlane(
          viewport.getCamera().viewPlaneNormal,
          referenceInstance.ImageOrientationPatient
        )
      : undefined;
  };
  const [plane, setPlane] = useState(read);
  useEffect(() => {
    const update = () => setPlane(read());
    element?.addEventListener(Enums.Events.CAMERA_MODIFIED, update);
    return () => element?.removeEventListener(Enums.Events.CAMERA_MODIFIED, update);
  }, [element, referenceInstance]);
  return <>{plane ? `${i18n.t(`Common:${plane}`)} · ${description}` : description}</>;
}

export default {
  'viewportOverlay.topLeft': [
    {
      id: 'StudyDate',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Study date',
      condition: ({ referenceInstance }) => referenceInstance?.StudyDate,
      contentF: ({ referenceInstance, formatters: { formatDate } }) =>
        formatDate(referenceInstance.StudyDate),
    },
    {
      id: 'SeriesDescription',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Series description',
      condition: ({ referenceInstance }) => {
        return referenceInstance && referenceInstance.SeriesDescription;
      },
      contentF: ({ referenceInstance, element, viewportId, servicesManager }) => {
        const { displaySetService, viewportGridService } = servicesManager.services;
        const [uid] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
        return (
          <SeriesDescription
            element={element}
            referenceInstance={referenceInstance}
            description={
              displaySetService.getDisplaySetByUID(uid)?.SeriesDescription ??
              referenceInstance.SeriesDescription
            }
          />
        );
      },
    },
  ],
  // Fork: patient identity and slice geometry in the corners, as radiologists expect.
  'viewportOverlay.topRight': [
    {
      id: 'PatientName',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Patient name',
      condition: ({ referenceInstance }) => referenceInstance?.PatientName,
      contentF: ({ referenceInstance, formatters: { formatPN } }) =>
        formatPN(referenceInstance.PatientName),
    },
    {
      id: 'PatientAgeSex',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Patient age / sex',
      contentF: ({ referenceInstance }) =>
        [referenceInstance?.PatientAge, referenceInstance?.PatientSex].filter(Boolean).join(' '),
    },
  ],
  'viewportOverlay.bottomLeft': [
    // Fork: live value under the mouse (HU for CT), no Probe needed.
    {
      id: 'PixelValue',
      inheritsFrom: 'ohif.overlayItem.pixelValue',
    },
    {
      id: 'WindowLevel',
      inheritsFrom: 'ohif.overlayItem.windowLevel',
    },
    {
      id: 'ZoomLevel',
      inheritsFrom: 'ohif.overlayItem.zoomLevel',
      condition: props => {
        const activeToolName = props.toolGroupService.getActiveToolForViewport(props.viewportId);
        return activeToolName === 'Zoom';
      },
    },
    // Fork: whether this view scrolls with the others.
    {
      id: 'Sync',
      inheritsFrom: 'axialscope.overlayItem.sync',
    },
  ],
  'viewportOverlay.bottomRight': [
    {
      id: 'SliceThickness',
      inheritsFrom: 'ohif.overlayItem',
      label: 'Thick:',
      title: 'Slice thickness (mm)',
      contentF: ({ instance, referenceInstance, element }) => {
        const slice = Number((instance ?? referenceInstance)?.SliceThickness) || 0;
        const viewport = element && (getEnabledElement(element)?.viewport as any);
        return slice || viewport?.getSlabThickness ? (
          <Thickness
            slice={slice}
            element={element}
          />
        ) : null;
      },
    },
    {
      id: 'SliceLocation',
      inheritsFrom: 'ohif.overlayItem',
      label: 'Loc:',
      title: 'Slice location (mm)',
      // Per-image value, only meaningful on stack viewports (not reformatted MPR).
      contentF: ({ instance, viewportData }) => {
        const location = instance?.SliceLocation;
        return viewportData?.viewportType === 'stack' && location != null && location !== ''
          ? `${Number(location).toFixed(1)} mm`
          : null;
      },
    },
    {
      id: 'InstanceNumber',
      inheritsFrom: 'ohif.overlayItem.instanceNumber',
    },
  ],
};
