import React, { useCallback, useEffect, useState } from 'react';
import { useSystem } from '@ohif/core';
import { Button } from '@ohif/ui-next';
import i18n from '@ohif/i18n';
import { useCalciumStore } from '../stores/useCalciumStore';
import { ARTERIES, CANDIDATE, calciumScores, calciumSegmentationId } from '../utils/calciumScore';

const rgb = ([r, g, b]) => `rgb(${r},${g},${b})`;

/** Fork: coronary calcium score per artery (CalciumScoreTool); assign spots on the image. */
export default function CalciumScorePanel() {
  const { servicesManager, commandsManager } = useSystem();
  const { segmentationService, viewportGridService } = servicesManager.services;
  const { artery, setArtery } = useCalciumStore();
  const [scores, setScores] = useState<ReturnType<typeof calciumScores>>();

  const compute = useCallback(() => {
    const uid = viewportGridService.getDisplaySetsUIDsForViewport(
      viewportGridService.getActiveViewportId()
    )?.[0];
    setScores(uid ? calciumScores(segmentationService, calciumSegmentationId(uid)) : undefined);
  }, [segmentationService, viewportGridService]);

  useEffect(() => {
    compute();
    const subscriptions = [
      segmentationService.subscribe(segmentationService.EVENTS.SEGMENTATION_DATA_MODIFIED, compute),
      segmentationService.subscribe(segmentationService.EVENTS.SEGMENTATION_ADDED, compute),
      viewportGridService.subscribe(viewportGridService.EVENTS.ACTIVE_VIEWPORT_ID_CHANGED, compute),
    ];
    return () => subscriptions.forEach(s => s.unsubscribe());
  }, [compute, segmentationService, viewportGridService]);

  const start = () =>
    commandsManager.run({
      commandName: 'setToolActiveToolbar',
      commandOptions: { toolName: 'CalciumScore', itemId: 'CalciumScore' },
    });

  // Opening the panel (toolbar Calcium) starts marking: the button alone did nothing visible.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void start(), []);

  const choices = [
    ...ARTERIES.map((a, i) => ({ ...a, key: String(i + 1) })),
    {
      segmentIndex: CANDIDATE,
      label: i18n.t('Messages:Not coronary'),
      color: [255, 105, 180],
      key: '0',
    },
  ];

  return (
    <div className="flex flex-col gap-2 p-2 text-sm text-white">
      <Button
        variant="ghost"
        size="sm"
        className="self-start !rounded-sm"
        onClick={start}
      >
        {i18n.t('Messages:Mark calcium (≥130 HU)')}
      </Button>
      <div className="text-muted-foreground text-xs">
        {i18n.t(
          'Messages:Pick the artery, then click each spot on it. Pink spots are not counted.'
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {choices.map(c => (
          <button
            key={c.segmentIndex}
            type="button"
            onClick={() => setArtery(c.segmentIndex)}
            className={`flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs ${
              artery === c.segmentIndex ? 'border-primary bg-primary/20' : 'border-border'
            }`}
            title={`${c.label} (${c.key})`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: rgb(c.color) }}
            />
            {c.label}
          </button>
        ))}
      </div>
      {scores && (
        <table className="w-full text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="text-left font-normal" />
              <th className="text-right font-normal">{i18n.t('Messages:Agatston')}</th>
              <th className="text-right font-normal">{i18n.t('Messages:Volume (mm³)')}</th>
              <th className="text-right font-normal">{i18n.t('Messages:Spots')}</th>
            </tr>
          </thead>
          <tbody>
            {[...scores.rows, { label: i18n.t('Messages:Total'), ...scores.total }].map(row => (
              <tr
                key={row.label}
                className={
                  row.label === i18n.t('Messages:Total')
                    ? 'border-border border-t font-semibold'
                    : ''
                }
              >
                <td>{row.label}</td>
                <td className="text-right">{Math.round(row.agatston)}</td>
                <td className="text-right">{Math.round(row.volumeMm3)}</td>
                <td className="text-right">{row.lesions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {scores?.warnings.map(w => (
        <div
          key={w}
          className="text-xs text-yellow-400"
        >
          {w}
        </div>
      ))}
    </div>
  );
}
