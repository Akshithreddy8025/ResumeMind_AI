const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const test = require('node:test')

test('exports the Express app without listening when imported', () => {
  const entrypoint = require.resolve('../index')
  const result = spawnSync(
    process.execPath,
    ['-e', `const app = require(${JSON.stringify(entrypoint)}); if (typeof app !== 'function') process.exitCode = 1`],
    { encoding: 'utf8', timeout: 5000 }
  )

  assert.equal(result.error, undefined, result.error?.message)
  assert.equal(result.status, 0, result.stderr)
})
