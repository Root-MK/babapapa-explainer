#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { run } from './lib/cli.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = await run('install-skills', process.argv.slice(2), console, root);
if (typeof r === 'number') process.exitCode = r;
