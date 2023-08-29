import baseAssignValue from './.internal/baseAssignValue.js'
import isPlainObject from './isPlainObject.js'

const hasOwnProperty = Object.prototype.hasOwnProperty

/**
 * Recursively creates a copy of `value` with plain-object properties omitted
 * when their key-specific predicate in `predicates` or `globalPredicate`
 * returns falsey.
 *
 * @since 5.0.0
 * @category Object
 * @param {*} value The value to prune.
 * @param {Object} [predicates={}] Per-key predicates invoked with `(propValue)`.
 * @param {Function|null} [globalPredicate=null] Global predicate invoked with `(key, propValue)`.
 * @returns {*} Returns the pruned clone of `value`.
 */
function deepKeyPrune(value, predicates, globalPredicate) {
  const keyPredicates = predicates != null && typeof predicates === 'object' ? predicates : {}
  const checkGlobal = typeof globalPredicate === 'function' ? globalPredicate : null
  const seen = new WeakMap()

  const visit = (current) => {
    if (Array.isArray(current)) {
      if (seen.has(current)) {
        return seen.get(current)
      }
      const nextArr = new Array(current.length)
      seen.set(current, nextArr)
      for (let i = 0; i < current.length; i += 1) {
        nextArr[i] = visit(current[i])
      }
      return nextArr
    }

    if (!isPlainObject(current)) {
      return current
    }

    if (seen.has(current)) {
      return seen.get(current)
    }

    const result = Object.getPrototypeOf(current) === null ? Object.create(null) : {}
    seen.set(current, result)

    for (const key in current) {
      if (hasOwnProperty.call(current, key)) {
        const propValue = current[key]
        const localPredicate = hasOwnProperty.call(keyPredicates, key) ? keyPredicates[key] : undefined
        let shouldInclude = true

        if (typeof localPredicate === 'function' && !localPredicate(propValue)) {
          shouldInclude = false
        }
        if (shouldInclude && checkGlobal !== null && !checkGlobal(key, propValue)) {
          shouldInclude = false
        }
        if (shouldInclude) {
          baseAssignValue(result, key, visit(propValue))
        }
      }
    }

    return result
  }

  return visit(value)
}

export default deepKeyPrune
