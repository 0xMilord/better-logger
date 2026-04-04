/**
 * @better-logger/cli — CLI helpers for better-logger
 *
 * Usage:
 *   const { cli } = require('@better-logger/cli')
 *   cli.command('build', async () => { ... })
 */

const { better } = require('@better-logger/core')

// Configure better-logger for CLI usage
better.log.setFlowName('cli')
better.log.setDefaultTags(['cli'])

/**
 * Run a CLI command with automatic flow tracking
 *
 * @param {string} name - Command name
 * @param {Function} fn - Command function
 * @returns {Promise<void>}
 */
async function command(name, fn) {
  const flow = better.flow(`cmd:${name}`, {
    tags: ['command', name],
    initialContext: {
      command: name,
      timestamp: new Date().toISOString(),
      nodeVersion: process.version,
      pid: process.pid,
    }
  })

  better.log(`Running: ${name}`)

  try {
    await fn()
    flow.success()
    better.log(`✓ Command completed: ${name}`)
  } catch (error) {
    flow.fail(error)
    better.log.error(`✗ Command failed: ${name}`, error)
    process.exit(1)
  }
}

/**
 * Log a step in the current command flow
 *
 * @param {string} name - Step name
 * @param {Function} fn - Step function
 * @returns {Promise<any>}
 */
async function step(name, fn) {
  // Get active flow or create a new one
  const activeFlow = better.activeFlow()
  if (!activeFlow) {
    // No active flow — just execute the function
    return await fn()
  }

  const result = await activeFlow.run(name, fn)
  return result
}

/**
 * Log a warning
 *
 * @param {string} message - Warning message
 * @param {Object} data - Warning data
 */
function warn(message, data) {
  better.log.warn(message, data)
}

/**
 * Log an error
 *
 * @param {string} message - Error message
 * @param {Error} error - Error object
 */
function error(message, error) {
  better.log.error(message, error)
}

/**
 * Log a success message
 *
 * @param {string} message - Success message
 * @param {Object} data - Success data
 */
function success(message, data) {
  better.log.info(message, data)
}

/**
 * Log a debug message
 *
 * @param {string} message - Debug message
 * @param {Object} data - Debug data
 */
function debug(message, data) {
  better.log(message, data)
}

/**
 * Start a timer for tracking duration
 *
 * @returns {Function} Timer function that returns duration in ms
 */
function timer() {
  const start = Date.now()
  return () => Date.now() - start
}

/**
 * Format duration in human-readable format
 *
 * @param {number} ms - Duration in milliseconds
 * @returns {string} Formatted duration
 */
function formatDuration(ms) {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`
}

/**
 * Log a table of data
 *
 * @param {Array<Array<string>>} rows - Table rows
 * @param {Array<string>} headers - Table headers
 */
function table(rows, headers = []) {
  // Calculate column widths
  const allRows = headers.length > 0 ? [headers, ...rows] : rows
  const colWidths = []

  for (const row of allRows) {
    for (let i = 0; i < row.length; i++) {
      const len = String(row[i]).length
      colWidths[i] = Math.max(colWidths[i] || 0, len)
    }
  }

  // Print rows
  for (const row of allRows) {
    const line = row.map((cell, i) => String(cell).padEnd(colWidths[i] + 2)).join('')
    better.log(line)
  }
}

/**
 * Log a progress bar
 *
 * @param {number} current - Current progress
 * @param {number} total - Total progress
 * @param {string} message - Progress message
 */
function progress(current, total, message = '') {
  const percent = Math.round((current / total) * 100)
  const filled = Math.round((percent / 100) * 20)
  const empty = 20 - filled
  const bar = '█'.repeat(filled) + '░'.repeat(empty)
  better.log(`[${bar}] ${percent}% ${message}`)
}

module.exports = {
  command,
  step,
  warn,
  error,
  success,
  debug,
  timer,
  formatDuration,
  table,
  progress,
}
