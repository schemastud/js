# @schemastud/messages

Typed messages with package-owned English defaults. The dependency-free core uses Laravel's colon placeholders and pipe plurals. It does not resolve PHP locale or realm fallback ladders: the host supplies an already resolved catalog, including each line's answering `sourceLocale`.

```ts
import { createMessages } from '@schemastud/messages';
const messages = createMessages({ 'messages.saved': 'Saved :name' });
messages.t('messages.saved', { name: 'Ada' });
```

`choice(key, count, parameters?)` applies explicit/interval conditions before positional selection and replaces parameters afterwards. Plural indexes follow the pinned Laravel selector, including normalization of locale aliases. Negative positional counts use Laravel 13's absolute-count behavior; explicit conditions and `:count` retain the original count. The committed shared fixture deliberately excludes negatives. Missing translated lines use the declared English default and English plural rules.

`number`, `date`, `relativeTime`, and `list` use the requested catalog locale. Without a catalog, formatters use `en-US`, realm is null and direction is `ltr`. Scalar parameters are strings, finite numbers, booleans or null; replacement is one pass and supports Laravel's capitalization variants. `pseudo: true` marks and expands text before substitution, preserving parameter values.

## Notices (root entry)

A failure or a stored status message stays a `Notice`, translated when it renders, so a live locale switch re-renders it. Never store `m.t(...)`. These helpers are React-free and live at the root; `/react` does not re-export them.

```ts
import { notice, say, NoticeError, isNoticeError, noticeOf, type Notice } from '@schemastud/messages';
const saved: Notice<Key> = notice('pkg::messages.saved', { name: 'Ada' }); // plain data: strings, {key, parameters}, arrays
say(m, saved);                                              // in the reader's locale
throw new NoticeError(notice('pkg::messages.failed'), englishMessages); // `.message` stays English for logs
noticeOf(m, caught, notice('pkg::messages.failed'));       // what a catch shows
```

`isNoticeError` checks a brand (`Symbol.for('schemastud.messages.notice-error.v1')`) and the notice's shape, so it recognises an error from another installed copy of this runtime, where `instanceof` is false; catch with it, never `instanceof NoticeError`. `noticeOf(messages, failure, fallback)` returns a `NoticeError`'s notice only when `messages.has(key)` holds for every key in it; another package's `NoticeError` shows as its English `message`, and any other `Error` as its `message`. `Messages.has(key)` answers whether a key belongs to the catalog.

## React

Import `MessageProvider`, `useMessages` and `useMessageLocale` from `@schemastud/messages/react`. Mount the provider beside the host's frame kit, outside its construction. Its `value` is a `ClientCatalog`:

```tsx
<MessageProvider value={{ version: 1, locale: 'es', realm: null, direction: 'ltr',
  messages: { 'messages.saved': { text: 'Guardado :name', sourceLocale: 'es' } } }}>
  <App />
</MessageProvider>
```

`value` may be `null` when no catalog is served: the provider then passes the outer provider's options through unchanged (and ignores its own `pseudo`); at the root it is the same as no provider. Render `<MessageProvider value={catalog ?? null}>` rather than switching between a provider and a fragment, so a page that gains or loses a catalog keeps one tree shape and its state.

`RichMessage` and `richMessage(messages, key, parts, { emphasis? })` render one complete translated sentence whose parameters are React nodes: each node travels as an opaque slot and is swapped back after translation, a slot used twice keeps distinct keys, and translated text is never parsed as markup. With `emphasis`, the line's `:emphasis_start` … `:emphasis_end` run is wrapped by it; `RichMessage` also takes `wrapText` for each plain-text run.

```tsx
richMessage(m, 'pkg::messages.invited', { email: <b>{email}</b>, team: <b>{team}</b> });
```

Hooks work without a provider using English defaults. The context identity is shared through `Symbol.for('schemastud.messages.context.v1')`; catalogs remain scoped to each React render tree, including SSR. An incompatible ABI or React version refuses initialization. The installed dependency graph must contain one real messages runtime: the collector rejects duplicate copies even when versions match. Keep React and this package as peer dependencies in consuming packages.

Money formatting in `@schemastud/ui` uses an explicit money locale first, the message locale second, and `en-US` last. Currency remains required in a supplied money format and is never inferred from locale.

## Committed package catalogs

Export a static, committed JSON file at `./messages`, include it in the published files, and declare the marker in package.json:

```json
{"schemastud":{"messages":{"version":1,"catalog":"./messages"}}}
```

The JSON shape is `{ "version": 1, "package": "@vendor/package", "sourceLocale": "en", "namespace": "vendor-package", "sharesWith": null, "messages": { "vendor-package::messages.saved": "Saved" } }`. `sharesWith` may name the matching Composer owner, permitting the intentional PHP/JS shared namespace. Unrelated owners cannot claim the same namespace. The messages runtime itself additionally declares `runtimeAbi: 1` in its marker.

Package imperative keys use the allocated namespace and an item such as `messages.saved`. The six derived identity groups (`resources`, `data`, `enums`, `actions`, `nav`, `groups`) are reserved. Catalogs contain English strings, never executable modules or generated build output.

A catalog may carry translator notes: an optional `"notes": { "vendor-package::messages.remaining": "Shown after an amount drawn separately." }`. Each note names a key in the same catalog's `messages` and is a non-empty string of at most 500 characters; the collector refuses anything else. A note tells a translator what a fragment means where the key alone cannot (a word beside a separately drawn amount, a separator, a unit). The runtime never reads notes. A host catalog takes `notes` with the same rules.

## Collector

Run from the host root:

```
schemastud-messages collect --out resources/messages/catalog.json --write
schemastud-messages collect --out resources/messages/catalog.json
```

`--out` is mandatory. Without `--write`, the command compares exact output bytes and fails on drift without rewriting. `--write` replaces the artifact atomically. Optional `--host-catalog <path>` supplies explicit unnamespaced host messages with `{ "version": 1, "sourceLocale": "en", "messages": { "messages.saved": "Saved" } }`.

Discovery includes the host root’s dependencies and devDependencies, since Vite hosts bundle production code from both, plus declared public workspace packages. Below the root it follows production/optional/peer dependencies, never transitive devDependencies. Private workspaces participate when reachable. Repeat `--exclude <package-name>` for genuinely dev-only fixtures; an excluded installed package with a catalog marker always fails collection, so a catalog cannot be silently dropped. Missing required root devDependencies also fail unless explicitly excluded. Workspace patterns support `*` path segments in package.json. pnpm-workspace.yaml is not read: mirror public workspace declarations in package.json before using the collector. The collector reads package metadata and static JSON exports only, never arbitrary JS or a recursive node_modules sweep. Missing required packages, conflicting catalogs/defaults/owners, unsupported versions, multiple runtime copies and malformed JSON fail before output is written.

The artifact is `{ "payload": { "version": 1, "packages": [...], "messages": { "key": { "default": "English", "owner": "@vendor/package" } } }, "digest": "sha256:…" }`. Translator notes, when any catalog has them, are collected into a sibling `payload.notes` (`{ "key": "note" }`), never into a `{default, owner}` entry. Two copies of a catalog that note one key differently are refused as "Conflicting catalog copies", because the catalog digest covers its notes. With no notes, `payload` has no `notes` member, so the artifact and its digest are unchanged. Package entries contain `name`, `namespace`, `sharesWith`, and `catalogDigest`. Digests use RFC 8785 canonical JSON and UTF-8 SHA-256; versions, timestamps and filesystem paths do not enter identity. Duplicate JSON members, lone surrogates, non-finite numbers and unsafe integer literals are rejected. The cross-language canonicalization fixture is in `tests/fixtures/jcs.json`.

Within this monorepo, UI resolves the adapter's types from source so its existing npm `prepare` can run before messages has built declarations. Published consumers use the adapter's exported declarations; the runtime import remains external.

Explicit/interval plural conditions in the shared contract use numeric endpoints, or one numeric endpoint and one `*`. PHP 8 nonnumeric comparison quirks for empty endpoints (such as `[,5]`) or `[*,*]` are outside this contract. Condition results use PHP’s ASCII trim set; non-ASCII whitespace is preserved.

Publish messages before or with UI. Hosts must install and dedupe the compatible messages peer before upgrading UI or linking its build into beam/tower-ux. React is an optional peer for core/collector-only installations; the React adapter requires it when used.


## Static display-copy ratchet

The Node-only `schemastud-message-ratchet --config <file>` compares current
counts to a committed baseline and never writes it. Comparison requires exact
counts: a lower count refuses as a stale baseline until `--write` records the
decrease, preventing removed copy from becoming a budget that can be spent again.
`--write` initializes a
missing baseline, lowers existing counts, or re-measures a baseline taken by another
scanner; an increase under the same scanner, or a package-set mismatch, refuses. UI/frame budgets are zero. The optional TypeScript >=5 peer is needed
only by this source scanner; the browser/core exports do not load it.

Config v1: `{ "version": 1, "baseline": "./message-ratchet.baseline.json",
"packages": { "package-name": ["src"] } }`. Roots resolve relative to the
config file. Every named root must exist and must not itself be excluded. Counts are per
package, including zero. A run never passes without measuring (frame-foundation 79): no packages, or a package whose
roots hold no source file the census reads (only excluded, `.d.ts` or non-source files), fails with `Nothing measured`,
naming the config and the packages. Point such a package at its real sources, or remove it from the config and the
baseline together.

The bin always runs: it has no entry-point guard, so a pnpm shell shim, an npm `.bin` link, a wrapper or a loader all
reach the gate. The census functions (`scanDisplayStrings`, `scanConfig`, `runRatchet`, `SCANNER`, `DEFAULT_NOTIFIERS`,
`UNSCANNED`) are exported from `@schemastud/messages/ratchet`, a module whose import runs nothing; import that, never the
bin file.
Optional `"notifiers"` (callee names; `x.*` is any method of `x`) replaces the default
notifier list `toast`, `toast.{success,error,info,warning,message,loading}`, `notify`,
`notifier.*`; the list must name at least one callee (sink 1 has no off switch). A bare
name such as `notify` matches any function called `notify`, whatever it does. Optional
`"errorClasses"` lists error classes whose constructor's first argument is display copy
(default none).

The baseline is `{ "version": 1, "scanner": 4, "counts": { "package-name": 0 } }`. `scanner`
names the census that measured it (a baseline without one was measured by scanner 1).
A baseline from a different scanner fails the comparison with "scanner widened:
re-measure with --write", whether or not a count rose, never "display copy increased";
`--write` then records the new counts and scanner, and its PASS report lists each
package's `remeasured` old → new count.

The AST scan covers literal JSX text and display attributes (including accessible
names), display object properties and parameter defaults, templates and logical
fallbacks (including `&&`), local constants, returned formatting copy, DOM text and
accessible-attribute writes, window confirmation copy, and (scanner 2) notifier
calls' first argument and `description`, the returns of a helper called in a sink
(declared in the same file or imported by relative path from the same package, one hop,
whatever its name), constant lookups (`CONST[expr]`, `CONST.prop` on an unassigned const
object or array literal), mapped literals (the tuple positions or properties an
`ARR.map(cb)` callback renders, or all of `ARR` when the callback can't be traced; React
keys never count), and opted-in error classes, and (scanner 3) the string default of a
parameter or destructured binding whose name reaches a sink, in its own function or passed
by name to a component of the same file that renders that prop (one hop: `navLabel =
'Account'` rendered as `label={navLabel}` counts; a default that only reaches `className`
or `variant` does not), and (scanner 4) `singularLabel` and `pluralLabel` as display
names, so a resource's `singularLabel: 'link'` counts (a `singularKey` or `pluralKey`
does not). In a `content` sink only, a ProseMirror
content expression (lowercase node/group names with `|`, `()`, `{n,m}` and at least one
`*`, `+` or `?`, such as `inline*`) is technical. Literal
substitutions in message calls are also checked. Technical attributes, type
syntax, tests/stories/fixtures, generated directories/declarations, dependencies and compiled
output are excluded. Authored/server data and runtime-computed strings are not
interpreted as catalog keys. This is a static display-position budget, not a proof
that arbitrary data-flow or third-party widgets contain no English. The rendered
catalog journeys provide that separate check.

Within this workspace: `npm run lint:messages` compares and
`npm run lint:messages:write` lowers. During the localization train, other
repositories carry config/baseline data only: run this candidate's Node CLI
against their config, with no install. Installing the released tool and wiring
host commands is owed after release; its owning ticket is TBD by root. The
workspace CI runs the read-only comparison as a required step.

Every PASS and FAIL report carries `unscanned`, the shapes this census does not follow:
(a) a field of an object returned by a helper that is not itself a sink (for example
`deploySource().name`); (b) thrown `Error` text shown through `error.message`, unless its
class is listed in `errorClasses`; (c) strings passed to another component's non-display
prop that the component renders; (d) cross-package imports, and calls more than one hop
from the sink; (e) a parameter default passed more than one hop, or passed to a component
declared in another file.

The ratchet is a conservative syntax scan, not exhaustive data-flow analysis. It
does not follow a reassigned mutable local (for example `let error; error = COPY;
return <p>{error}</p>`) and does not treat RJSF `__errors` object properties as
display sinks. A zero count therefore does not prove those paths are translated;
review rendered validation errors explicitly. Ticket 34 found and localized the
JSON field error through both paths without broadening the scanner heuristics.

Rich translation parameters may use a NUL-bounded identifier marker (for example
\u0000title\u0000) to split a sentence into React text and emphasized nodes. The
scanner ignores that technical marker only inside translation parameters; the
same literal in a JSX/display sink and ordinary parameter copy remain findings.
