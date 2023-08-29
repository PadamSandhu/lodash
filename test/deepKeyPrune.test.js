import assert from 'assert'
import deepKeyPrune from '../deepKeyPrune.js'

describe('deepKeyPrune', () => {
  it('should filter properties based on per-key predicates', () => {
    const data = {
      name: 'John',
      age: 30,
      address: {
        city: 'New York',
        country: 'USA'
      },
      hobbies: ['reading', 'swimming']
    }

    const filters = {
      name: (value) => value !== 'John',
      city: (value) => value !== 'New York',
      country: (value) => value !== 'USA'
    }

    assert.deepStrictEqual(deepKeyPrune(data, filters), {
      age: 30,
      address: {},
      hobbies: ['reading', 'swimming']
    })
  })

  it('should filter plain objects inside nested arrays without mutating input', () => {
    const data = {
      items: [
        { name: 'item1', active: true },
        { name: 'item2', active: false }
      ]
    }
    const snapshot = JSON.parse(JSON.stringify(data))

    const filtered = deepKeyPrune(data, {
      active: (value) => value === true
    })

    assert.deepStrictEqual(filtered, {
      items: [{ name: 'item1', active: true }, { name: 'item2' }]
    })
    assert.deepStrictEqual(data, snapshot)
  })

  it('should combine per-key and global predicates across deep nesting', () => {
    const source = { a: 1, b: 2, c: { d: 3, e: 4, f: 5 } }
    const predicates = { a: (v) => v > 2 }
    const globalPredicate = (key, value) => key !== 'f' && value !== 4

    assert.deepStrictEqual(deepKeyPrune(source, predicates, globalPredicate), {
      b: 2,
      c: { d: 3 }
    })
  })

  it('should preserve Date, RegExp, primitive values, and null-prototype objects', () => {
    const createdAt = new Date('2023-08-29T00:00:00.000Z')
    const pattern = /^ord_/
    const meta = Object.create(null)
    meta.keep = 'yes'
    meta.drop = 'no'

    const input = { createdAt, pattern, meta }
    const output = deepKeyPrune(input, { drop: () => false })

    assert.strictEqual(output.createdAt, createdAt)
    assert.strictEqual(output.pattern, pattern)
    assert.strictEqual(Object.getPrototypeOf(output.meta), null)
    assert.strictEqual(output.meta.keep, 'yes')
    assert.strictEqual('drop' in output.meta, false)
  })

  it('should ignore inherited Object.prototype properties on predicates and handle circular references', () => {
    const node = { toString: 'label', secret: 'redact' }
    node.self = node

    const pruned = deepKeyPrune(node, { secret: () => false })

    assert.strictEqual(pruned.toString, 'label')
    assert.strictEqual('secret' in pruned, false)
    assert.strictEqual(pruned.self, pruned)
  })
})
