/**
 * eslint-plugin-better-logger — ESLint plugin for better-logger
 *
 * Usage:
 *   // .eslintrc.js
 *   module.exports = {
 *     plugins: ['better-logger'],
 *     rules: {
 *       'better-logger/no-console': 'warn',
 *       'better-logger/prefer-better-log': 'warn',
 *     }
 *   }
 */

module.exports = {
  rules: {
    /**
     * Warn when console.log, console.warn, console.error are used
     * Suggests using better.log instead
     */
    'no-console': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Disallow console.log, suggest better.log',
          category: 'Best Practices',
          recommended: true,
        },
        fixable: 'code',
        messages: {
          preferBetterLog: "Use 'better.log()' instead of 'console.{{method}}()'",
        },
      },
      create(context) {
        return {
          CallExpression(node) {
            const callee = node.callee
            if (
              callee.type === 'MemberExpression' &&
              callee.object.type === 'Identifier' &&
              callee.object.name === 'console' &&
              callee.property.type === 'Identifier' &&
              ['log', 'warn', 'error', 'info', 'debug'].includes(callee.property.name)
            ) {
              context.report({
                node,
                messageId: 'preferBetterLog',
                data: { method: callee.property.name },
                fix(fixer) {
                  const method = callee.property.name === 'log' ? 'log' : `log.${callee.property.name}`
                  return fixer.replaceText(callee.object, 'better')
                },
              })
            }
          },
        }
      },
    },

    /**
     * Enforce using better.log() instead of console.*
     */
    'prefer-better-log': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Enforce using better.log() instead of console.*',
          category: 'Best Practices',
          recommended: true,
        },
        fixable: 'code',
        messages: {
          preferBetterLog: "Use 'better.{{method}}()' instead of 'console.{{method}}()'",
        },
      },
      create(context) {
        return {
          CallExpression(node) {
            const callee = node.callee
            if (
              callee.type === 'MemberExpression' &&
              callee.object.type === 'Identifier' &&
              callee.object.name === 'console' &&
              callee.property.type === 'Identifier' &&
              ['log', 'warn', 'error', 'info'].includes(callee.property.name)
            ) {
              const method = callee.property.name
              context.report({
                node,
                messageId: 'preferBetterLog',
                data: { method },
                fix(fixer) {
                  const replacement = method === 'log' ? 'better.log' : `better.log.${method}`
                  return fixer.replaceText(callee.object, replacement.split('.')[0])
                },
              })
            }
          },
        }
      },
    },

    /**
     * Enforce using severity methods (warn/error) instead of plain log
     */
    'prefer-severity-methods': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Enforce using better.log.warn() and better.log.error() for warnings/errors',
          category: 'Best Practices',
          recommended: false,
        },
        messages: {
          useSeverityMethod: "Use 'better.log.{{severity}}()' for {{severity}} messages",
        },
      },
      create(context) {
        return {
          CallExpression(node) {
            const callee = node.callee
            if (
              callee.type === 'MemberExpression' &&
              callee.object.type === 'MemberExpression' &&
              callee.object.object.type === 'Identifier' &&
              callee.object.object.name === 'better' &&
              callee.object.property.name === 'log' &&
              callee.property.name === 'log'
            ) {
              // Check if the first argument contains warning/error keywords
              const firstArg = node.arguments[0]
              if (firstArg && firstArg.type === 'Literal') {
                const msg = firstArg.value.toLowerCase()
                if (msg.includes('warn') || msg.includes('error') || msg.includes('fail')) {
                  const severity = msg.includes('error') || msg.includes('fail') ? 'error' : 'warn'
                  context.report({
                    node,
                    messageId: 'useSeverityMethod',
                    data: { severity },
                  })
                }
              }
            }
          },
        }
      },
    },
  },

  configs: {
    recommended: {
      plugins: ['better-logger'],
      rules: {
        'better-logger/no-console': 'warn',
        'better-logger/prefer-better-log': 'warn',
      },
    },
    all: {
      plugins: ['better-logger'],
      rules: {
        'better-logger/no-console': 'warn',
        'better-logger/prefer-better-log': 'warn',
        'better-logger/prefer-severity-methods': 'warn',
      },
    },
  },
}
