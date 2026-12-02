const assert = require('node:assert/strict')
const test = require('node:test')

test('exports the Express app without listening when imported', () => {
  delete require.cache[require.resolve('../index')]
  const app = require('../index')
  assert.equal(typeof app, 'function')
})
