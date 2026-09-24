import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { diffSitemaps, type SitemapDiff } from './sitemap.ts';

export interface CliOptions {
  oldPath?: string;
  newPath?: string;
  json: boolean;
  failOnChange: boolean;
  help: boolean;
}

export const USAGE = `Usage: smdiff [options] <old.xml> <new.xml>

Compare the <loc> entries in two sitemap files.

Options:
  --json            print a JSON object instead of text
  --fail-on-change  exit 1 when URLs were added or removed
  --help            show this message
`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    json: false,
    failOnChange: false,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--json') {
      options.json = true;
    } else if (arg === '--fail-on-change') {
      options.failOnChange = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (options.oldPath === undefined) {
      options.oldPath = arg;
    } else if (options.newPath === undefined) {
      options.newPath = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return options;
}

export function formatText(oldPath: string, newPath: string, diff: SitemapDiff): string {
  const lines = [`Sitemap diff: ${oldPath} -> ${newPath}`, `Added: ${diff.added.length}`];
  for (const url of diff.added) lines.push(`+ ${url}`);
  lines.push(`Removed: ${diff.removed.length}`);
  for (const url of diff.removed) lines.push(`- ${url}`);
  lines.push(`Unchanged: ${diff.unchanged.length}`);
  return `${lines.join('\n')}\n`;
}

export function formatJson(oldPath: string, newPath: string, diff: SitemapDiff): string {
  return `${JSON.stringify({ old: oldPath, new: newPath, ...diff }, null, 2)}\n`;
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      process.stdout.write(USAGE);
      return 0;
    }
    if (options.oldPath === undefined || options.newPath === undefined) {
      process.stderr.write(USAGE);
      return 2;
    }
    const [oldXml, newXml] = await Promise.all([
      readFile(options.oldPath, 'utf8'),
      readFile(options.newPath, 'utf8'),
    ]);
    const diff = diffSitemaps(oldXml, newXml);
    const output = options.json
      ? formatJson(options.oldPath, options.newPath, diff)
      : formatText(options.oldPath, options.newPath, diff);
    process.stdout.write(output);
    if (options.failOnChange && (diff.added.length > 0 || diff.removed.length > 0)) {
      return 1;
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`smdiff: ${message}\n`);
    return 2;
  }
}

const invokedPath = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (import.meta.url === invokedPath) {
  main().then((code) => {
    process.exitCode = code;
  });
}
