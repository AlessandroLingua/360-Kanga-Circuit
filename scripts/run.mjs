import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline/promises';

const require = createRequire(import.meta.url);
const capacitor = require.resolve('@capacitor/cli/bin/capacitor');
const nativePlatforms = process.platform === 'darwin' ? ['android', 'ios'] : ['android'];
const platforms = ['web', 'desktop', ...nativePlatforms];
const usage = `npm run run -- <${platforms.join('|')}> [opzioni]
npm run devices [-- <${nativePlatforms.join('|')}>]

Usa npm run run per scegliere la piattaforma dal terminale.
Su Android e iOS usa --target <id> per selezionare un dispositivo specifico.`;

function runNode(script, args, env = process.env) {
  const result = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit', env });
  if (result.error) console.error(result.error.message);
  return result.status ?? (result.signal === 'SIGINT' ? 130 : 1);
}

function androidEnvironment() {
  if (process.env.JAVA_HOME || process.platform !== 'darwin') return process.env;
  const java = spawnSync('/usr/libexec/java_home', ['-F', '-v', '21'], { encoding: 'utf8' });
  return java.status === 0 ? { ...process.env, JAVA_HOME: java.stdout.trim() } : process.env;
}

let [platform, ...args] = process.argv.slice(2);

if (platform === '--help' || platform === '-h') {
  console.log(usage);
} else if (platform === '--list') {
  const [filter] = args;
  if (args.length > 1 || (filter && !nativePlatforms.includes(filter))) {
    console.error(usage);
    process.exitCode = 1;
  } else {
    if (!filter) console.log('Target locali: web, desktop');
    for (const name of filter ? [filter] : nativePlatforms) {
      console.log(`\n${name === 'ios' ? 'iOS' : 'Android'}`);
      const status = runNode(capacitor, ['run', name, '--list']);
      if (status) process.exitCode = status;
    }
  }
} else {
  if (!platform && process.stdin.isTTY) {
    const input = createInterface({ input: process.stdin, output: process.stdout });
    try {
      console.log(platforms.map((name, index) => `  ${index + 1}. ${name}`).join('\n'));
      const choice = await input.question('Scegli la piattaforma: ');
      platform = platforms[Number(choice.trim()) - 1];
    } finally {
      input.close();
    }
  }

  if (!platforms.includes(platform)) {
    console.error(usage);
    process.exitCode = 1;
  } else if (platform === 'web' || platform === 'desktop') {
    process.exitCode = runNode(process.env.npm_execpath, ['run', platform === 'web' ? 'dev' : 'desktop', '--', ...args]);
  } else {
    const status = args.some((arg) => ['--help', '-h', '--list'].includes(arg))
      ? 0
      : runNode(process.env.npm_execpath, ['run', 'build']);
    const env = platform === 'android' ? androidEnvironment() : process.env;
    process.exitCode = status || runNode(capacitor, ['run', platform, ...args], env);
  }
}
