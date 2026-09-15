# sitemap-differ

`smdiff` compares two sitemap.xml files and prints the URLs that were added or removed. It reads local files only, keeps duplicate `<loc>` entries out of the comparison, and works with both `<urlset>` and `<sitemapindex>` documents.

## Quick start

```sh
git clone https://github.com/ate0y/sitemap-differ.git
cd sitemap-differ
node --experimental-strip-types src/smdiff.ts old.xml new.xml
```

Sample output for a small pair of sitemaps:

```text
Sitemap diff: old.xml -> new.xml
Added: 2
+ https://rpc-a.test/v1/eth
+ https://rpc-b.test/v1/base
Removed: 1
- https://rpc-a.test/v1/legacy
Unchanged: 14
```

Use `--json` when the result feeds another tool:

```sh
node --experimental-strip-types src/smdiff.ts old.xml new.xml --json
```

```json
{
  "old": "old.xml",
  "new": "new.xml",
  "added": ["https://rpc-a.test/v1/eth"],
  "removed": [],
  "unchanged": ["https://rpc-c.test/health"]
}
```

## Options

| Flag | Meaning |
| --- | --- |
| `--json` | Print a JSON object instead of text. |
| `--fail-on-change` | Exit with code 1 when any URL was added or removed. |
| `--help` | Print the usage message. |

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Comparison finished with no failing condition. |
| 1 | Changes were found and `--fail-on-change` was set. |
| 2 | Bad arguments, unreadable file, or invalid sitemap XML. |

## How it works

1. Reads both files with the Node.js standard library.
2. Extracts every `<loc>` value from `<urlset>` or `<sitemapindex>` documents.
3. Decodes XML entities and removes duplicate URLs within each file.
4. Compares the two URL sets and preserves document order in the report.

## Project layout

- `src/sitemap.ts` contains parsing, entity decoding, and diff logic.
- `src/smdiff.ts` contains argument parsing, formatting, and the CLI entry point.
- `tests/smdiff.test.ts` covers parsing, diffing, formatting, and flags.

## Development and tests

```sh
npm test
npm run check
```

## Limitations

The tool reads local files only and does not fetch sitemaps over the network. It treats sitemap index entries as URLs rather than following them. It does not validate XML namespaces or perform URL normalization.

Released under the MIT license.
