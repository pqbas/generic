import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const config = {
  maxBuildRounds: 3,
  maxCodeAttempts: 3,
  maxUsdPerAgent: 3,
  model: null,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const [stepName, feature] = process.argv.slice(2);
const say = t => console.log(`\n▸ ${t}`);
const stop = t => { console.error(`\n✗ ${t}`); process.exit(1); };
const usage = 'From the feature worktree: node ~/projects/generic/.features/loop.mjs approve|explore|build|compare|status <feature>';
if (!feature) stop(usage);

const run = (cmd, args, { input, env = process.env } = {}) => new Promise((resolve, reject) => {
  const p = spawn(cmd, args, { env });
  let stdout = '', stderr = '';
  p.stdout.on('data', d => stdout += d); p.stderr.on('data', d => stderr += d);
  p.on('error', reject); p.on('close', code => resolve({ code, stdout, stderr }));
  p.stdin.on('error', () => {}); p.stdin.end(input ?? '');
});

const root = (await run('git', ['rev-parse', '--show-toplevel'])).stdout.trim();
if (!root) stop(usage);
process.chdir(root);

const spec = join(here, `${feature}.md`);
if (!existsSync(spec)) stop(`${spec} does not exist`);
const scenarios = `tests/test_${feature.replace(/^feat-/, '').replaceAll('-', '_')}_spec.py`;
const scenariosFromCore = scenarios;
mkdirSync(join(here, 'state'), { recursive: true });
const stateFile = join(here, 'state', `${feature}.json`);
const plan = join(here, 'state', `${feature}-plan.md`);

const readState = () => existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { agents: [] };
const saveState = changes => writeFileSync(stateFile, JSON.stringify({ ...readState(), ...changes }, null, 2));
const fingerprint = (...paths) => {
  const h = createHash('sha256');
  const add = p => {
    if (!existsSync(p)) return h.update(`${p}\0missing\0`);
    if (statSync(p).isDirectory()) return readdirSync(p).sort().forEach(f => add(join(p, f)));
    h.update(p).update('\0').update(readFileSync(p)).update('\0');
  };
  paths.forEach(add);
  return h.digest('hex');
};
const referenceFingerprint = () => fingerprint('docs', spec);
const scenariosFingerprint = () => fingerprint(scenarios);

function envWithoutParentSession() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k === 'CLAUDECODE' || /^CLAUDE_CODE_(SESSION|CHILD|MESSAGING)/.test(k)) delete env[k];
  return env;
}

async function agent(name, canWrite, context = '', cannotRead = []) {
  say(`Agent ${name}`);
  const before = { reference: referenceFingerprint(), scenarios: scenariosFingerprint() };
  const args = ['-p', '--output-format', 'json', '--no-session-persistence', '--strict-mcp-config', '--setting-sources', 'project',
    '--max-budget-usd', String(config.maxUsdPerAgent), '--add-dir', here,
    '--tools', 'Read,Glob,Grep,Edit,Write', '--allowedTools', ...canWrite.flatMap(r => [`Edit(${r})`, `Write(${r})`])];
  if (cannotRead.length) args.push('--disallowedTools', ...cannotRead.map(r => `Read(${r})`));
  if (config.model) args.push('--model', config.model);
  const instructions = readFileSync(join(here, 'agents', `${name}.md`), 'utf8')
    .replaceAll('{spec}', spec).replaceAll('{scenarios}', scenarios).replaceAll('{plan}', plan).replaceAll('{specialists}', join(here, 'specialists'));
  const r = await run('claude', args, { env: envWithoutParentSession(), input: `${instructions}\n${context}` });
  let j; try { j = JSON.parse(r.stdout); } catch { stop(`Agent ${name} returned an invalid response.\n${r.stderr || r.stdout}`); }
  if (Array.isArray(j)) j = j.find(m => m.type === 'result') ?? {};
  saveState({ agents: [...readState().agents, { name, usd: j.total_cost_usd, seconds: Math.round((j.duration_ms ?? 0) / 1000) }] });
  if (r.code !== 0 || j.is_error) stop(`Agent ${name} failed.\n${j.result ?? r.stderr}`);
  if (referenceFingerprint() !== before.reference) stop(`Agent ${name} modified the reference, which is protected.`);
  if (name !== 'explorer' && scenariosFingerprint() !== before.scenarios) stop(`Agent ${name} modified ${scenarios}, which is protected.`);
  const answer = String(j.result ?? '').trim();
  console.log(answer);
  return answer;
}

const clean = t => t.replace(/\x1b\[[0-9;]*m/g, '').replace(/ in [\d.]+s/g, '').trim();
const pytest = args => run('uv', ['run', 'pytest', '-q', '--tb=short', '-p', 'no:cacheprovider', ...args]);

async function scenarioFailures() {
  say('Scenarios against the system');
  const r = await pytest([scenariosFromCore]);
  const output = clean(r.stdout + r.stderr);
  console.log(output.split('\n').at(-1));
  return r.code === 0 ? '' : output.slice(-6000);
}

async function verificationError() {
  for (const args of [['format'], ['check', '--fix']]) {
    const r = await run('uv', ['run', 'ruff', ...args, '.']);
    if (r.code !== 0) return clean(r.stdout + r.stderr);
  }
  const r = await pytest(['--ignore', scenariosFromCore]);
  return r.code === 0 ? '' : clean(r.stdout + r.stderr).slice(-4000);
}

async function codeLoop() {
  let error = '';
  for (let i = 1; i <= config.maxCodeAttempts; i++) {
    await agent('builder', ['app/**', 'agents/**', 'pyproject.toml', 'uv.lock', 'tests/**'],
      error && `\n## Verification failed\n${error}`);
    const latest = await verificationError();
    if (!latest) return console.log('Verification passed');
    if (latest === error) stop(`Verification failed twice with the same error.\n${error}`);
    error = latest;
    console.log(`Verification failed, attempt ${i} of ${config.maxCodeAttempts}`);
  }
  stop(`The builder ran out of attempts.\n${error}`);
}

const steps = {
  approve() {
    const hasScenarios = existsSync(scenarios);
    saveState({ reference: referenceFingerprint(), scenarios: hasScenarios ? scenariosFingerprint() : null });
    say(hasScenarios ? 'Reference and scenarios approved' : 'Reference approved');
  },

  async explore() {
    if (readState().reference !== referenceFingerprint()) stop(`The reference is not approved or changed. Review docs/ and ${feature}.md, then run approve.`);
    let error = '';
    for (let i = 1; i <= config.maxCodeAttempts; i++) {
      const questions = await agent('explorer', [scenarios], error && `\n## The scenarios cannot run\n${error}`, ['app/**']);
      const r = await pytest([scenariosFromCore]);
      const runnable = r.code === 0 || r.code === 1;
      if (runnable) {
        saveState({ scenarios: null, questions });
        say(`Review ${scenarios} and the open questions. Answer them in ${feature}.md if needed, then run approve.`);
        return;
      }
      error = clean(r.stdout + r.stderr).slice(-3000);
    }
    stop('The scenarios cannot run. Review them by hand.');
  },

  async build() {
    const s = readState();
    if (s.reference !== referenceFingerprint()) stop('The reference changed. Run approve.');
    if (!s.scenarios || s.scenarios !== scenariosFingerprint()) stop('The scenarios are not approved. Review them and run approve.');
    let failures = await scenarioFailures(), previous = '';
    for (let round = 1; failures; round++) {
      saveState({ round: round - 1, failures });
      if (failures === previous) stop('The same failure happened twice. Your call, with the failures in the state file.');
      if (round > config.maxBuildRounds) stop(`Ran out of ${config.maxBuildRounds} rounds. Your call, with the failures in the state file.`);
      previous = failures;
      say(`Round ${round} of ${config.maxBuildRounds}`);
      await agent('planner', [plan], `\n## Failing scenarios\n\n${failures}`);
      await codeLoop();
      failures = await scenarioFailures();
      saveState({ round, failures });
    }
    const usd = readState().agents.reduce((t, a) => t + (a.usd ?? 0), 0);
    say(`All scenarios pass. Total cost: ${usd.toFixed(2)} USD`);
    console.log(`Your review is next. Read the assumptions in ${plan} and run sh ${join(here, 'checks.sh')} before the PR.`);
  },

  async compare() { if (await scenarioFailures()) process.exit(1); },

  status() { console.log(JSON.stringify(readState(), null, 2)); },
};

const step = steps[stepName];
if (!step) stop(usage);
await step();
