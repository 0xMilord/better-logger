import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setRenderer, getRenderer, FlowRenderer, FlowTrace, ConsoleRenderer, NoOpRenderer } from '../../src/renderer'
import { createFlow } from '../../src/adapter'

describe('V2a: Renderer Registry', () => {
  beforeEach(() => {
    // Reset global renderer before each test
    setRenderer(null as unknown as FlowRenderer)
  })

  afterEach(() => {
    // Clean up after tests
    setRenderer(null as unknown as FlowRenderer)
  })

  it('should return null when no global renderer is set', () => {
    expect(getRenderer()).toBeNull()
  })

  it('should set and get the global renderer', () => {
    const renderer: FlowRenderer = { render: () => {}, name: 'test' }
    setRenderer(renderer)
    expect(getRenderer()).toBe(renderer)
  })

  it('should override previous global renderer', () => {
    const renderer1: FlowRenderer = { render: () => {}, name: 'r1' }
    const renderer2: FlowRenderer = { render: () => {}, name: 'r2' }
    setRenderer(renderer1)
    expect(getRenderer()).toBe(renderer1)
    setRenderer(renderer2)
    expect(getRenderer()).toBe(renderer2)
  })

  it('should use custom renderer when set globally', () => {
    const rendered: FlowTrace[] = []
    const customRenderer: FlowRenderer = {
      name: 'custom',
      render: (snapshot) => {
        rendered.push(snapshot as FlowTrace)
      },
    }
    setRenderer(customRenderer)

    const flow = createFlow('test')
    flow.step('x').success()
    flow.success()

    expect(rendered).toHaveLength(1)
    expect(rendered[0].name).toBe('test')
  })

  it('should fall back to default renderer when none set', () => {
    expect(getRenderer()).toBeNull()
    // createFlow should use default ConsoleRenderer
    const flow = createFlow('test')
    flow.step('x').success()
    flow.success()
    // Should not throw, uses default renderer
  })

  it('should support ConsoleRenderer as global renderer', () => {
    const consoleRenderer = new ConsoleRenderer()
    setRenderer(consoleRenderer)
    expect(getRenderer()).toBe(consoleRenderer)
  })

  it('should support NoOpRenderer as global renderer', () => {
    const noopRenderer = new NoOpRenderer()
    setRenderer(noopRenderer)
    expect(getRenderer()).toBe(noopRenderer)
  })

  it('should allow renderer with optional name', () => {
    const namedRenderer: FlowRenderer = { render: () => {}, name: 'my-renderer' }
    setRenderer(namedRenderer)
    expect(getRenderer()?.name).toBe('my-renderer')
  })

  it('should allow renderer without name', () => {
    const unnamedRenderer: FlowRenderer = { render: () => {} }
    setRenderer(unnamedRenderer)
    expect(getRenderer()?.name).toBeUndefined()
  })
})
