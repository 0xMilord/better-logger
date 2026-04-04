/**
 * Example 9: Data Pipeline Processing
 * 
 * Demonstrates:
 * - better.flow() for pipeline execution
 * - better.flow.child() for stage tracking
 * - better.flow.run() for async transforms
 * - better.log() for pipeline status
 * - better.log.warn() for data quality issues
 * - better.log.error() for pipeline failures
 * - Context propagation for data metadata
 * - toJSON() for pipeline result export
 */

const { better, toJSON } = require('@better-logger/core');

better.log.setDefaultTags(['data-pipeline', 'etl']);

class DataPipeline {
  constructor(name) {
    this.name = name;
    this.stages = [];
  }

  addStage(name, fn) {
    this.stages.push({ name, fn });
    return this;
  }

  // ============================================================
  // Execute Pipeline
  // ============================================================

  async execute(data) {
    const flow = better.flow(`pipeline:${this.name}`, {
      tags: ['pipeline', 'execution'],
      initialContext: {
        inputSize: Array.isArray(data) ? data.length : 1,
        stages: this.stages.length
      }
    });

    better.log(`Starting pipeline: ${this.name}`, {
      stages: this.stages.length,
      inputRecords: Array.isArray(data) ? data.length : 1
    });

    let currentData = data;
    let recordsProcessed = 0;
    let recordsSkipped = 0;
    let errors = [];

    for (const stage of this.stages) {
      const stageFlow = flow.child(`stage:${stage.name}`);
      stageFlow.setContext({ stageIndex: this.stages.indexOf(stage) });

      const transformStep = stageFlow.step('transform', {
        inputRecords: Array.isArray(currentData) ? currentData.length : 1
      });

      try {
        const result = await stageFlow.run('execute', async () => {
          return await stage.fn(currentData);
        });

        currentData = result;
        transformStep.success({
          outputRecords: Array.isArray(currentData) ? currentData.length : 1
        });
        stageFlow.success();

        recordsProcessed += Array.isArray(currentData) ? currentData.length : 1;
        better.log(`Stage complete: ${stage.name}`, {
          outputRecords: Array.isArray(currentData) ? currentData.length : 1
        });
      } catch (error) {
        transformStep.fail(error);
        stageFlow.fail(error);
        flow.fail(error);
        better.log.error(`Pipeline failed at stage: ${stage.name}`, error);
        throw error;
      }
    }

    // Pipeline complete
    flow.step('complete', {
      totalProcessed: recordsProcessed,
      totalSkipped: recordsSkipped,
      errors: errors.length
    }).success();
    
    flow.success();
    better.log(`Pipeline complete: ${this.name}`, {
      outputRecords: Array.isArray(currentData) ? currentData.length : 1,
      duration: '...'
    });

    return {
      success: true,
      data: currentData,
      stats: { recordsProcessed, recordsSkipped, errors }
    };
  }

  // ============================================================
  // Dry Run
  // ============================================================

  async dryRun(data) {
    const flow = better.flow(`pipeline-dryrun:${this.name}`, { tags: ['dry-run'] });
    flow.setContext({ stages: this.stages.length });

    better.log(`Dry run: ${this.name}`);

    let currentData = data;
    for (const stage of this.stages) {
      const stageStep = flow.step(`dry-${stage.name}`);
      try {
        const sample = Array.isArray(currentData) ? currentData.slice(0, 1) : currentData;
        await stage.fn(sample);
        stageStep.success();
        better.log(`Dry stage: ${stage.name} - OK`);
      } catch (error) {
        stageStep.fail(error);
        better.log.warn(`Dry stage failed: ${stage.name}`, { error: error.message });
      }
    }

    flow.success();
    better.log(`Dry run complete: ${this.name}`);
    return toJSON(flow);
  }
}

// ============================================================
// Pre-built Stages
// ============================================================

const stages = {
  filter: (predicate) => async (data) => {
    return Array.isArray(data) ? data.filter(predicate) : data;
  },

  map: (transform) => async (data) => {
    return Array.isArray(data) ? data.map(transform) : transform(data);
  },

  validate: (schema) => async (data) => {
    if (!Array.isArray(data)) return data;
    const valid = data.filter(item => {
      for (const [key, type] of Object.entries(schema)) {
        if (typeof item[key] !== type) return false;
      }
      return true;
    });
    if (valid.length < data.length) {
      better.log.warn(`Validation filtered ${data.length - valid.length} invalid records`);
    }
    return valid;
  },

  enrich: (fn) => async (data) => {
    if (!Array.isArray(data)) return fn(data);
    return Promise.all(data.map(fn));
  },

  aggregate: (groupKey, aggregations) => async (data) => {
    if (!Array.isArray(data)) return data;
    const groups = {};
    for (const item of data) {
      const key = item[groupKey];
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    return Object.entries(groups).map(([key, items]) => ({
      [groupKey]: key,
      count: items.length,
      ...aggregations(items)
    }));
  }
};

// ============================================================
// Usage Example
// ============================================================

async function main() {
  // Sample data
  const users = [
    { id: 1, name: 'Alice', email: 'alice@example.com', age: 30, active: true },
    { id: 2, name: 'Bob', email: 'bob@example.com', age: 25, active: true },
    { id: 3, name: 'Charlie', email: 'invalid-email', age: 35, active: false },
    { id: 4, name: 'Diana', email: 'diana@example.com', age: 28, active: true }
  ];

  // Demo: User processing pipeline
  const userPipeline = new DataPipeline('user-processing')
    .addStage('filter-active', stages.filter(u => u.active))
    .addStage('validate-email', stages.validate({ email: 'string', name: 'string' }))
    .addStage('enrich-profile', stages.enrich(async (user) => ({
      ...user,
      profileComplete: Boolean(user.email && user.name),
      processedAt: new Date().toISOString()
    })))
    .addStage('transform', stages.map(u => ({
      userId: u.id,
      displayName: u.name,
      contactEmail: u.email,
      metadata: { profileComplete: u.profileComplete, processedAt: u.processedAt }
    })));

  console.log('=== User Processing Pipeline ===');
  const result = await userPipeline.execute(users);
  console.log('Pipeline result:', result.success ? 'SUCCESS' : 'FAILED');
  console.log('Output records:', result.data.length);

  // Demo: Dry run
  console.log('\n=== Dry Run Demo ===');
  const dryRunResult = await userPipeline.dryRun(users);
  console.log('Dry run complete');

  // Demo: Aggregation pipeline
  console.log('\n=== Aggregation Pipeline Demo ===');
  const aggPipeline = new DataPipeline('user-aggregation')
    .addStage('group-by-active', stages.aggregate('active', {
      avgAge: (items) => items.reduce((sum, u) => sum + u.age, 0) / items.length,
      emails: (items) => items.map(u => u.email)
    }));

  const aggResult = await aggPipeline.execute(users);
  console.log('Aggregation result:', aggResult.data.length, 'groups');

  better.log.flush();
  console.log('\n✅ Data pipeline demo complete');
}

main().catch(console.error);

module.exports = { DataPipeline, stages };
