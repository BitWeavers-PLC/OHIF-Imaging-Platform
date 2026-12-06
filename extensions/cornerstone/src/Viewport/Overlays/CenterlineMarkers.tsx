import React, { useEffect, useReducer } from 'react';
import { Enums } from '@cornerstonejs/core';
import { vec3 } from 'gl-matrix';
import { useCenterlineStore } from '../../stores/useCenterlineStore';
import { isMipView } from '../../utils/openAtReadingPosition';

// A clicked point shows on an MPR slice within this distance of its plane (or inside its slab).
const NEAR_PLANE_MM = 3;

/** Fork: the curved MPR points and path on every volume view. */
export default function CenterlineMarkers({ viewportId, element, servicesManager }) {
  const points = useCenterlineStore(state => state.points);
  const [, redraw] = useReducer(n => n + 1, 0);
  useEffect(() => {
    element?.addEventListener(Enums.Events.IMAGE_RENDERED, redraw);
    return () => element?.removeEventListener(Enums.Events.IMAGE_RENDERED, redraw);
  }, [element]);

  const viewport = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(
    viewportId
  ) as any;
  if (!points.length || !viewport?.getVolumeId?.() || !viewport.getImageData?.()) {
    return null;
  }
  const mip = isMipView(viewport);
  const { viewPlaneNormal, focalPoint } = viewport.getCamera();
  const onPlane = (point: number[]) =>
    mip ||
    Math.abs(
      vec3.dot(vec3.sub(vec3.create(), point as vec3, focalPoint as vec3), viewPlaneNormal as vec3)
    ) < Math.max(NEAR_PLANE_MM, (viewport.getSlabThickness?.() ?? 0) / 2);
  const canvas = points.map(point => viewport.worldToCanvas(point));

  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full">
      <polyline
        points={canvas.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke="#facc15"
        strokeWidth={1.5}
        strokeDasharray={mip ? undefined : '4 4'}
        opacity={0.7}
      />
      {canvas.map(([x, y], index) =>
        onPlane(points[index]) ? (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={4}
            fill="#facc15"
          />
        ) : null
      )}
    </svg>
  );
}
