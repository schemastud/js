// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { FrameVocabulary } from '../src/vocabulary';

/**
 * frame-foundation 33 Part B: the bin loads a host's SOURCE --widgets/--readers modules under CI=true. The loader reads
 * the host's vite.config (aliases, resolve) but runs none of its plugins, and recovers a plugin-supplied alias from
 * tsconfig `paths`. Each fixture host is one graph shape of a real host (GRILL-33B), and each case asserts that the
 * exports were actually extracted, not merely that the bin exited 0.
 */

const FRAME = resolve(import.meta.dirname, '..');
const BIN = join(FRAME, 'bin/frame-vocabulary.mjs');
const fromFrame = createRequire(join(FRAME, 'package.json'));
const packageDir = (name: string) => dirname(fromFrame.resolve(`${name}/package.json`));

/** laravel-vite-plugin's refusal, as its `config` hook makes it: no dev server under CI unless bypassed. */
const SERVE_GUARD = `{ name: 'laravel-style-guard', config(_config, { command }) {
    if (command === 'serve' && process.env.CI && !process.env.LARAVEL_BYPASS_ENV_CHECK) {
        throw new Error('You should not run the Vite HMR server in CI environments.');
    }
} }`;
/** A plugin that supplies '@' the way laravel-vite-plugin does (resources/js). */
const aliasPlugin = (host: string) =>
    `{ name: 'host-alias', config() { return { resolve: { alias: { '@': ${JSON.stringify(join(host, 'resources/js'))} } } }; } }`;

type Files = Record<string, string>;

function fixtureHost(name: string, files: Files): string {
    const host = mkdtempSync(join(tmpdir(), `frame-vocabulary-${name}-`));
    mkdirSync(join(host, 'node_modules'));
    for (const dep of ['vite', 'react']) symlinkSync(packageDir(dep), join(host, 'node_modules', dep));
    const all: Files = {
        'package.json': JSON.stringify({ name, private: true, type: 'module' }),
        ...files,
    };
    for (const [path, body] of Object.entries(all)) {
        mkdirSync(dirname(join(host, path)), { recursive: true });
        writeFileSync(join(host, path), body);
    }
    return host;
}

const tsconfig = (paths: boolean) =>
    JSON.stringify({ compilerOptions: { jsx: 'react-jsx', ...(paths ? { paths: { '@/*': ['./resources/js/*'] } } : {}) } });

/** Runs the bin in the host under CI=true with no bypass in its env; returns the run and the written vocabulary. */
function vocabularyUnderCi(host: string, args: string[]) {
    const env: NodeJS.ProcessEnv = { ...process.env, CI: 'true' };
    delete env.LARAVEL_BYPASS_ENV_CHECK;
    const out = join(host, 'vocabulary.json');
    const run = spawnSync(process.execPath, [BIN, ...args, '--out', out, '--write'], { cwd: host, env, encoding: 'utf8' });
    expect(run.status, run.stderr).toBe(0);
    return JSON.parse(readFileSync(out, 'utf8')) as FrameVocabulary;
}

describe('frame-vocabulary loads host source modules under CI', () => {
    it('(a) tower: a laravel-style serve guard and a plugin-supplied @/ that tsconfig also maps, plus a package reader', () => {
        const host = fixtureHost('tower', {
            'tsconfig.json': tsconfig(true),
            'vite.config.mjs': `export default { plugins: [${SERVE_GUARD}, ${aliasPlugin('HOST')}] };\n`,
            'resources/js/frame/names.ts': "export const RATING: string = 'tower-rating';\n",
            'resources/js/frame/rating.tsx': 'export function Rating() { return <span>rating</span>; }\n',
            'resources/js/frame/widgets.ts': [
                "import { RATING } from '@/frame/names';",
                "import { Rating } from './rating';",
                'export default function widgets(registry: { registerWidget(name: string, widget: unknown): void }): void {',
                '    registry.registerWidget(RATING, Rating);',
                '}',
            ].join('\n'),
            'node_modules/@fixture/tower-kit/package.json': JSON.stringify({
                name: '@fixture/tower-kit', type: 'module', exports: { './readers': './readers.mjs' },
            }),
            'node_modules/@fixture/tower-kit/readers.mjs': "export default { 'manifest:tower-kit': () => {} };\n",
        });
        rewriteHostToken(host, 'vite.config.mjs');
        const written = vocabularyUnderCi(host, ['--readers', '@fixture/tower-kit/readers', '--widgets', './resources/js/frame/widgets.ts']);
        expect(written.widgets['tower-rating']).toEqual([{}]);
        expect(written.reads).toContain('manifest:tower-kit');
    }, 60_000);

    it('(b) entreport: a runtime @/components/ui import whose alias a plugin supplied, resolved from tsconfig paths', () => {
        const host = fixtureHost('entreport', {
            'tsconfig.json': tsconfig(true),
            'vite.config.mjs': `export default { plugins: [${aliasPlugin('HOST')}] };\n`,
            'resources/js/components/ui/badge.tsx': "export const BADGE_NAME = 'entreport-badge';\nexport function Badge() { return <b>badge</b>; }\n",
            'resources/js/frame/widgets.ts': [
                "import { BADGE_NAME, Badge } from '@/components/ui/badge';",
                'export default function widgets(registry: { registerWidget(name: string, widget: unknown): void }): void {',
                '    registry.registerWidget(BADGE_NAME, Badge);',
                '}',
            ].join('\n'),
        });
        rewriteHostToken(host, 'vite.config.mjs');
        const written = vocabularyUnderCi(host, ['--widgets', './resources/js/frame/widgets.ts']);
        expect(written.widgets['entreport-badge']).toEqual([{}]);
    }, 60_000);

    it('(c) audiostud: a React.lazy dynamic package import is not invoked when the registration module loads', () => {
        const host = fixtureHost('audiostud', {
            'tsconfig.json': tsconfig(false),
            'vite.config.mjs': 'export default { plugins: [] };\n',
            // A package that refuses to be imported: loading the registration module must not reach it.
            'node_modules/@fixture/heavy-player/package.json': JSON.stringify({ name: '@fixture/heavy-player', type: 'module', exports: './index.mjs' }),
            'node_modules/@fixture/heavy-player/index.mjs': "throw new Error('the lazy player was imported at load');\n",
            'resources/js/frame/timeline-widgets.tsx': [
                "import { lazy } from 'react';",
                "import type { ComponentType } from 'react';",
                "const Player = lazy(() => import('@fixture/heavy-player'));",
                'function Timeline(): JSX.Element { return <Player />; }',
                'export default function widgets(registry: { registerWidget(name: string, widget: ComponentType): void }): void {',
                "    registry.registerWidget('audiostud-timeline', Timeline);",
                '}',
            ].join('\n'),
        });
        const written = vocabularyUnderCi(host, ['--widgets', './resources/js/frame/timeline-widgets.tsx']);
        expect(written.widgets['audiostud-timeline']).toEqual([{}]);
    }, 60_000);

    it('(d) standwell: two --widgets and one --readers source module, type-only @/ aliases, behind the serve guard', () => {
        const widgetsModule = (name: string) => [
            "import type { Merchant } from '@/types/merchant';",
            `const ${name.replace(/-/g, '_')} = (props: { merchant?: Merchant }) => <span>{props.merchant?.name ?? '${name}'}</span>;`,
            'export default function widgets(registry: { registerWidget(name: string, widget: unknown): void }): void {',
            `    registry.registerWidget('${name}', ${name.replace(/-/g, '_')});`,
            '}',
        ].join('\n');
        const host = fixtureHost('standwell', {
            'tsconfig.json': tsconfig(true),
            'vite.config.mjs': `export default { plugins: [${SERVE_GUARD}, ${aliasPlugin('HOST')}] };\n`,
            'resources/js/types/merchant.ts': 'export interface Merchant { name: string }\n',
            'resources/js/frame/merchant-widgets.tsx': widgetsModule('standwell-merchant'),
            'resources/js/frame/partner-widgets.tsx': widgetsModule('standwell-partner'),
            'resources/js/frame/readers.ts': [
                "import type { Merchant } from '@/types/merchant';",
                "export default { 'manifest:standwell-merchant': (merchant: Merchant) => merchant.name };",
            ].join('\n'),
        });
        rewriteHostToken(host, 'vite.config.mjs');
        const written = vocabularyUnderCi(host, [
            '--widgets', './resources/js/frame/merchant-widgets.tsx',
            '--widgets', './resources/js/frame/partner-widgets.tsx',
            '--readers', './resources/js/frame/readers.ts',
        ]);
        expect(written.widgets['standwell-merchant']).toEqual([{}]);
        expect(written.widgets['standwell-partner']).toEqual([{}]);
        expect(written.reads).toContain('manifest:standwell-merchant');
    }, 60_000);

    it("(e) an alias written in the host's own vite.config, with no tsconfig paths, still resolves", () => {
        const host = fixtureHost('file-alias', {
            'tsconfig.json': tsconfig(false),
            'vite.config.mjs': `export default { resolve: { alias: { '@': ${JSON.stringify('HOST/resources/js')} } }, plugins: [${SERVE_GUARD}] };\n`,
            'resources/js/names.ts': "export const NAME: string = 'file-alias-name';\n",
            'widgets.ts': [
                "import { NAME } from '@/names';",
                'export default function widgets(registry: { registerWidget(name: string, widget: unknown): void }): void {',
                "    registry.registerWidget(NAME, 'textarea');",
                '}',
            ].join('\n'),
        });
        rewriteHostToken(host, 'vite.config.mjs');
        const written = vocabularyUnderCi(host, ['--widgets', './widgets.ts']);
        expect(written.widgets['file-alias-name']).toEqual([{ stock: ['string'] }]);
    }, 60_000);
});

/** The config names the host's own absolute path, which is only known once the temp dir exists. */
function rewriteHostToken(host: string, path: string): void {
    const file = join(host, path);
    writeFileSync(file, readFileSync(file, 'utf8').replaceAll('HOST', host));
}
