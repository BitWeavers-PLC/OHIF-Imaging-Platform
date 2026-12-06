import React, { useEffect, useRef, useState } from 'react';
import { cache, Enums, eventTarget, type Types } from '@cornerstonejs/core';
import { Enums as ToolsEnums, ToolGroupManager } from '@cornerstonejs/tools';
import '@kitware/vtk.js/Rendering/Profiles/Volume';
import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';
import vtkImageCPRMapper from '@kitware/vtk.js/Rendering/Core/ImageCPRMapper';
import vtkImageSlice from '@kitware/vtk.js/Rendering/Core/ImageSlice';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkPolyData from '@kitware/vtk.js/Common/DataModel/PolyData';
import { quat, vec3 } from 'gl-matrix';
import i18n from 'i18next';
import { useCenterlineStore } from '../../stores/useCenterlineStore';
import { resampleCentripetal } from '../../utils/centerline';

const WIDTH_MM = 40;
const ROTATE_STEP = Math.PI / 18; // 10° per wheel notch

// The CPR mapper samples its own copy of the volume: one at a time, kept while the layout lives.
// ponytail: a second copy of the CT on the GPU (~200 MB for a run-off); share Cornerstone's
// texture if memory becomes the limit.
let copy: { volumeId: string; imageData: any } | undefined;
function imageDataFor(volumeId: string) {
  if (copy?.volumeId !== volumeId) {
    const volume = cache.getVolume(volumeId);
    const imageData = vtkImageData.newInstance();
    imageData.setDimensions(volume.dimensions);
    imageData.setSpacing(volume.spacing);
    imageData.setOrigin(volume.origin);
    imageData.setDirection(volume.direction);
    imageData.getPointData().setScalars(
      vtkDataArray.newInstance({
        numberOfComponents: 1,
        values: volume.voxelManager.getCompleteScalarDataArray(),
      })
    );
    copy = { volumeId, imageData };
  }
  return copy.imageData;
}

/** The original CT behind the MIP, also when it shows the bone-free copy. */
const sourceVolumeId = (viewport: Types.IVolumeViewport) => {
  const volume = cache.getVolume(viewport.getVolumeId());
  return volume?.referencedVolumeId ?? volume?.volumeId;
};

/**
 * Sampling direction across the straightened vessel: perpendicular to the vessel's overall
 * course, in the MIP's plane to start with (the vessel as seen on the MIP), then turned by
 * `angle` around the vessel.
 */
function orientation(curve: number[][], mipNormal: number[], angle: number) {
  const axis = vec3.normalize(
    vec3.create(),
    vec3.sub(vec3.create(), curve[curve.length - 1] as vec3, curve[0] as vec3)
  );
  let across = vec3.cross(vec3.create(), axis, mipNormal as vec3);
  if (vec3.length(across) < 1e-3) {
    across = vec3.cross(vec3.create(), axis, [1, 0, 0]);
  }
  vec3.normalize(across, across);
  const toAcross = quat.rotationTo(quat.create(), [1, 0, 0], across);
  const turn = quat.setAxisAngle(quat.create(), axis, angle);
  return [...quat.multiply(quat.create(), turn, toAcross)];
}

/**
 * Fork: curved MPR. Over the rotating MIP, once two or more points are clicked along a vessel:
 * the vessel straightened along its centreline. Wheel turns the cut around the vessel,
 * Ctrl+wheel zooms; the window is the layout's.
 */
export default function CurvedMprView({ viewportId, element, servicesManager }) {
  const { cornerstoneViewportService, viewportGridService } = servicesManager.services;
  const isMip =
    viewportGridService.getState().viewports.get(viewportId)?.viewportOptions?.toolGroupId ===
    'mip';
  const points = useCenterlineStore(state => state.points);
  // Tracing on a maximized MIP: it is the only view to click on, so it stays visible (with
  // its markers) until Curved MPR is switched off; in the layout, tracing goes on in MPR views.
  const tracingHere = () =>
    viewportGridService.getState().viewports.size === 1 &&
    ToolGroupManager.getToolGroup('mip')?.getActivePrimaryMouseButtonTool() === 'Centerline';
  const [tracing, setTracing] = useState(tracingHere);
  useEffect(() => {
    const update = () => setTracing(tracingHere());
    const events = [ToolsEnums.Events.TOOL_ACTIVATED, ToolsEnums.Events.TOOL_MODE_CHANGED];
    events.forEach(name => eventTarget.addEventListener(name, update));
    return () => events.forEach(name => eventTarget.removeEventListener(name, update));
  }, []);
  const show = isMip && points.length >= 2 && !tracing;
  const container = useRef<HTMLDivElement>(null);
  const scene = useRef<any>(null);

  // The render window lives while the view is shown.
  useEffect(() => {
    if (!show || !container.current) {
      return;
    }
    const renderWindow = vtkGenericRenderWindow.newInstance({ background: [0, 0, 0] });
    renderWindow.setContainer(container.current);
    renderWindow.getInteractor().unbindEvents();
    const mapper = vtkImageCPRMapper.newInstance();
    mapper.useStraightenedMode();
    mapper.setWidth(WIDTH_MM);
    mapper.setUseUniformOrientation(true);
    mapper.setBackgroundColor(0, 0, 0, 1);
    const actor = vtkImageSlice.newInstance();
    actor.setMapper(mapper);
    const renderer = renderWindow.getRenderer();
    renderer.addActor(actor);
    renderer.getActiveCamera().setParallelProjection(true);
    scene.current = { renderWindow, mapper, actor, renderer, angle: 0, fitted: false };

    const mipViewport = () =>
      cornerstoneViewportService.getCornerstoneViewport(viewportId) as Types.IVolumeViewport;
    const applyWindow = () => {
      const range = mipViewport()?.getProperties().voiRange;
      if (range) {
        actor.getProperty().setColorWindow(range.upper - range.lower);
        actor.getProperty().setColorLevel((range.upper + range.lower) / 2);
        renderWindow.getRenderWindow().render();
      }
    };
    scene.current.applyWindow = applyWindow;
    element.addEventListener(Enums.Events.VOI_MODIFIED, applyWindow);
    const onResize = () => renderWindow.resize();
    window.addEventListener('resize', onResize);
    return () => {
      element.removeEventListener(Enums.Events.VOI_MODIFIED, applyWindow);
      window.removeEventListener('resize', onResize);
      renderWindow.delete();
      scene.current = null;
    };
  }, [show, element, viewportId]);

  // New points: a new centreline (and the volume, the first time).
  useEffect(() => {
    const current = scene.current;
    const viewport = cornerstoneViewportService.getCornerstoneViewport(
      viewportId
    ) as Types.IVolumeViewport;
    if (!show || !current || !viewport) {
      return;
    }
    const curve = resampleCentripetal(points);
    const centerline = vtkPolyData.newInstance();
    centerline.getPoints().setData(Float32Array.from(curve.flat()), 3);
    centerline.getLines().setData(Uint32Array.from([curve.length, ...curve.keys()]));
    current.curve = curve;
    current.mapper.setImageData(imageDataFor(sourceVolumeId(viewport)));
    current.mapper.setCenterlineData(centerline);
    current.mapper.setUniformOrientation(
      orientation(curve, viewport.getCamera().viewPlaneNormal, current.angle)
    );
    current.renderWindow.resize(); // sized (and first drawn) once it has data
    current.renderer.resetCamera();
    current.applyWindow();
  }, [show, points, viewportId]);

  if (!show) {
    return null;
  }

  const onWheel = (event: React.WheelEvent) => {
    event.stopPropagation();
    const current = scene.current;
    if (!current?.curve) {
      return;
    }
    const direction = Math.sign(event.deltaY);
    if (event.ctrlKey) {
      current.renderer.getActiveCamera().zoom(direction < 0 ? 1.1 : 1 / 1.1);
    } else {
      current.angle += direction * ROTATE_STEP;
      const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId) as any;
      current.mapper.setUniformOrientation(
        orientation(current.curve, viewport.getCamera().viewPlaneNormal, current.angle)
      );
    }
    current.renderWindow.getRenderWindow().render();
  };

  // Middle drag windows the whole layout (as on the other views); the view follows VOI_MODIFIED.
  const onMouseDown = (event: React.MouseEvent) => {
    if (event.button !== 1) {
      return;
    }
    event.preventDefault();
    const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId) as any;
    const start = viewport?.getProperties().voiRange;
    if (!start) {
      return;
    }
    const [x0, y0] = [event.clientX, event.clientY];
    const move = (e: MouseEvent) => {
      const width = Math.max(1, start.upper - start.lower + (e.clientX - x0) * 2);
      const centre = (start.upper + start.lower) / 2 + (e.clientY - y0) * 2;
      viewport.setProperties({
        voiRange: { lower: centre - width / 2, upper: centre + width / 2 },
      });
      viewport.render();
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', () => window.removeEventListener('mousemove', move), {
      once: true,
    });
  };

  return (
    <div
      className="absolute inset-0 z-20 bg-black"
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onContextMenu={event => event.preventDefault()}
    >
      <div
        ref={container}
        className="h-full w-full"
      />
      <div className="pointer-events-none absolute left-2 top-2 text-xs text-white/80">
        {i18n.t('Common:Curved MPR')} · {i18n.t('Common:wheel turns it around the vessel')}
      </div>
      <button
        type="button"
        className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white hover:bg-white/20"
        onClick={() => useCenterlineStore.getState().clear()}
      >
        {i18n.t('Common:Close')}
      </button>
    </div>
  );
}
