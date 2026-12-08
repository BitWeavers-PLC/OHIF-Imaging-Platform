const { spawnSync } = require('node:child_process');
const {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

describe('AxialScope image tasks', () => {
  let fixture;
  let env;
  let log;

  beforeEach(() => {
    fixture = mkdtempSync(join(tmpdir(), 'axialscope-images-'));
    mkdirSync(join(fixture, '.docker'));
    copyFileSync(join(__dirname, '..', 'mise.toml'), join(fixture, 'mise.toml'));
    copyFileSync(join(__dirname, 'images.sh'), join(fixture, '.docker', 'images.sh'));
    const bin = join(fixture, 'bin');
    mkdirSync(bin);
    log = join(fixture, 'commands');
    writeFileSync(log, '');
    writeFileSync(join(bin, 'docker'), '#!/bin/sh\nprintf \'%s\\n\' "docker $*" >> "$TEST_LOG"\n', {
      mode: 0o755,
    });
    writeFileSync(
      join(bin, 'git'),
      '#!/bin/sh\n[ "$*" = "rev-parse --short HEAD" ] && echo abc1234\n',
      {
        mode: 0o755,
      }
    );
    env = {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      MISE_CONFIG_DIR: join(fixture, 'config'),
      MISE_CACHE_DIR: join(fixture, 'cache'),
      MISE_DATA_DIR: join(fixture, 'data'),
      MISE_STATE_DIR: join(fixture, 'state'),
      // Avoid finding the real global publisher through a parent directory.
      MISE_CEILING_PATHS: join(fixture, '..'),
      MISE_TRUSTED_CONFIG_PATHS: fixture,
      TEST_LOG: log,
    };
  });

  afterEach(() => {
    rmSync(fixture, { recursive: true, force: true });
  });

  function run(...args) {
    return spawnSync('mise', ['run', ...args], {
      cwd: join(fixture, '.docker'),
      encoding: 'utf8',
      env,
    });
  }

  function installPublisher() {
    const tasks = join(env.MISE_CONFIG_DIR, 'tasks', 'bitweavers');
    mkdirSync(tasks, { recursive: true });
    writeFileSync(
      join(tasks, 'push-image'),
      `#!/bin/sh
#MISE raw_args=true
printf '%s\\n' "publisher $*" >> "$TEST_LOG"
`,
      { mode: 0o755 }
    );
  }

  const buildCommand =
    'docker build --platform linux/amd64 . -t ohif-axialscope:abc1234 --build-arg PUBLIC_URL=/pacs/viewer/';

  it('builds the viewer image and prints the retry command without global setup', () => {
    const result = run('images:build');
    expect(result).toMatchObject({ status: 0 });
    expect(result.stdout).toContain('mise run images:push --tag abc1234');
    expect(readFileSync(log, 'utf8').trim()).toBe(buildCommand);
  });

  it('fails before Docker work if the global publisher is missing', () => {
    const result = run('images:publish');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('bitweavers:push-image');
    expect(readFileSync(log, 'utf8')).toBe('');
  });

  it.each([
    [['images:push', '--tag', 'abc1234', '--auto'], false],
    [['images:publish', '--auto'], true],
  ])('uses the global publisher for %j', (args, buildsImage) => {
    installPublisher();
    const result = run(...args);
    const commands = readFileSync(log, 'utf8').trim().split('\n');
    expect(result).toMatchObject({ status: 0 });
    const publishCommand = 'publisher --auto ohif-axialscope:abc1234';
    expect(commands).toEqual(
      buildsImage ? ['publisher --check-config', buildCommand, publishCommand] : [publishCommand]
    );
  });
});
