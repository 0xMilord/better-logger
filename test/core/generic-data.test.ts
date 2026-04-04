import { describe, it, expect } from 'vitest'
import { createFlow } from '../../src/adapter/index'

describe('V2e: Generic Step Data', () => {
  it('should support generic typed data for steps', () => {
    interface UserData {
      email: string
      age: number
    }

    const flow = createFlow<UserData>('user-flow')
    
    // Type checking works. The 'data' payload will be type checked against UserData
    const step = flow.step('validate', { email: 'test@example.com', age: 30 })
    
    step.success()
    flow.success()

    // At runtime, the data is available in context/trace as usual
    // No error should be thrown
    expect(step).toBeDefined()
  })
})
