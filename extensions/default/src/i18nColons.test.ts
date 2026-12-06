import i18n from '@ohif/i18n';

// Fork: the i18n patch for keys with a colon after the namespace (platform/i18n/src/index.js).
it('keeps colons in a key ("Remove bone: click", not "Remove bonefalse click")', () => {
  expect(i18n.t('Buttons:Remove bone: click a bone on the MIP view; click again to stop')).toBe(
    'Remove bone: click a bone on the MIP view; click again to stop'
  );
  expect(i18n.t('Buttons:Curved MPR')).toBe('Curved MPR');
});
