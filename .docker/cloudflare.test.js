const { spawnSync } = require('node:child_process');
const {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { parse } = require('jsonc-parser');

const root = join(__dirname, '..');
const parseErrors = [];
const config = parse(readFileSync(join(root, 'wrangler.jsonc'), 'utf8'), parseErrors, {
  allowTrailingComma: true,
});

describe('AxialScope Cloudflare mise tasks', () => {
  let fixture;
  let staged;
  let log;
  let env;

  beforeEach(() => {
    fixture = mkdtempSync(join(tmpdir(), 'axialscope-cloudflare-'));
    staged = join(fixture, config.assets.directory);
    mkdirSync(staged, { recursive: true });
    writeFileSync(join(staged, 'index.html'), 'previous build');
    writeFileSync(join(staged, 'old.js'), 'previous bundle');
    writeFileSync(join(fixture, 'mise.toml'), readFileSync(join(root, 'mise.toml')));
    const bin = join(fixture, 'bin');
    mkdirSync(bin);
    log = join(fixture, 'commands');
    writeFileSync(log, '');
    writeFileSync(
      join(bin, 'yarn'),
      `#!/bin/sh
printf '%s\\n' "yarn $* $PUBLIC_URL $APP_CONFIG $QUICK_BUILD" >> "$TEST_LOG"
[ "\${TEST_BUILD_STATUS:-0}" = 0 ] || exit "$TEST_BUILD_STATUS"
mkdir -p platform/app/dist
printf 'fresh build' > platform/app/dist/index.html
touch platform/app/dist/viewer.js.map platform/app/dist/_redirects
`,
      { mode: 0o755 }
    );
    writeFileSync(
      join(bin, 'npx'),
      `#!/bin/sh
printf '%s\\n' "npx $*" >> "$TEST_LOG"
test "$(cat platform/app/build/cloudflare/index.html)" = 'fresh build'
`,
      { mode: 0o755 }
    );
    env = {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      MISE_CONFIG_DIR: join(fixture, 'config'),
      MISE_CACHE_DIR: join(fixture, 'cache'),
      MISE_STATE_DIR: join(fixture, 'state'),
      MISE_CEILING_PATHS: join(fixture, '..'),
      MISE_TRUSTED_CONFIG_PATHS: fixture,
      TEST_LOG: log,
    };
  });

  afterEach(() => rmSync(fixture, { recursive: true, force: true }));

  function publish(input, flags = []) {
    const result = spawnSync('mise', ['run', ...flags, 'cloudflare:publish'], {
      cwd: fixture,
      env,
      input,
      encoding: 'utf8',
      timeout: 4000,
    });
    return {
      status: result.status,
      stderr: result.stderr,
      commands: readFileSync(log, 'utf8').trim().split('\n'),
    };
  }

  const buildCommand =
    'yarn --cwd platform/app run build:viewer --no-cache /pacs/viewer/ config/default.js false';

  it.each(['y\n', 'Y\n'])('publishes the fresh staged build after approval %j', answer => {
    expect(publish(answer)).toMatchObject({
      status: 0,
      stderr: expect.stringContaining('[y/N]'),
      commands: [buildCommand, 'npx wrangler@4.171.0 deploy --config wrangler.jsonc'],
    });
    expect(readdirSync(staged)).toEqual(['index.html']);
  });

  it.each(['n\n', '\n', ''])('preserves the staged build on cancellation %j', answer => {
    expect(publish(answer)).toMatchObject({
      status: 1,
      stderr: expect.stringContaining('Publish cancelled.'),
      commands: [buildCommand],
    });
    expect(readdirSync(staged)).toEqual(['index.html']);
    expect(readFileSync(join(staged, 'index.html'), 'utf8')).toBe('fresh build');
  });

  it.each([{ flags: [] }, { flags: ['--continue-on-error'] }])(
    'does not deploy the existing staged build if the fresh build fails with flags $flags',
    ({ flags }) => {
      env.TEST_BUILD_STATUS = '1';
      const result = publish('y\n', flags);
      expect(result).toMatchObject({ status: 1, commands: [buildCommand] });
      expect(result.stderr).not.toContain('[y/N]');
      expect(readFileSync(join(staged, 'index.html'), 'utf8')).toBe('previous build');
    }
  );

  it('stops before Wrangler if staging fails', () => {
    rmSync(staged, { recursive: true, force: true });
    writeFileSync(staged, 'not a directory');
    const result = publish('y\n');
    expect(result).toMatchObject({ status: 1, commands: [buildCommand] });
    expect(result.stderr).not.toContain('[y/N]');
  });
});

describe('AxialScope Cloudflare deployment', () => {
  it('serves the staged viewer and supports study deep links', () => {
    expect(parseErrors).toEqual([]);
    expect(config.assets).toMatchObject({
      directory: './platform/app/build/cloudflare',
      base_path: '/pacs/viewer',
      not_found_handling: 'single-page-application',
    });
    expect(config).not.toHaveProperty('main');
  });

  it('leaves production routing to the dashboard and disables public preview URLs', () => {
    expect(config).toMatchObject({ workers_dev: false, preview_urls: false });
    expect(config).not.toHaveProperty('route');
    expect(config).not.toHaveProperty('routes');
  });
});
