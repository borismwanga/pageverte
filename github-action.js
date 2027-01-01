import { main } from './src/cli.js';

const argv = ['analyze', process.env.INPUT_PATH || '.'];
if (process.env.INPUT_BUDGET) argv.push('--budget', process.env.INPUT_BUDGET);
if (process.env.INPUT_BADGE) argv.push('--badge', process.env.INPUT_BADGE);
if (process.env.INPUT_HTML) argv.push('--html', process.env.INPUT_HTML);
if (process.env.INPUT_CARBON_INTENSITY) {
  argv.push('--carbon-intensity', process.env.INPUT_CARBON_INTENSITY);
}
if (process.env.INPUT_MAX_RESOURCES) argv.push('--max-resources', process.env.INPUT_MAX_RESOURCES);

const code = await main(argv);
process.exitCode = code;
