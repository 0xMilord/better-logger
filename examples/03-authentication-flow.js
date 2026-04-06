/**
 * Example 3: Authentication Flow
 * 
 * Demonstrates:
 * - better.flow() for multi-step auth processes
 * - better.flow.child() for nested sub-flows
 * - Context propagation for user/session tracking
 * - better.log.warn() for security events
 * - better.log.error() for auth failures
 * - Tags for filtering security logs
 * - Silent mode for health checks
 */

const { better } = require('@better-logger/core');
const crypto = require('crypto');

// Configure for auth module
better.log.setDefaultTags(['auth', 'security']);

function generateSecureId(prefix) {
  // 16 bytes ~= 128 bits of entropy
  const random = crypto.randomBytes(16).toString('base64url');
  return prefix ? `${prefix}${random}` : random;
}

class AuthService {
  constructor(db, tokenManager) {
    this.db = db;
    this.tokenManager = tokenManager;
  }

  // ============================================================
  // Login Flow with Nested Steps
  // ============================================================

  async login(email, password, ip, userAgent) {
    const flow = better.flow('user-login', {
      tags: ['login', 'authentication'],
      initialContext: { email, ip, userAgent: userAgent?.slice(0, 100) }
    });

    // Step 1: Find user
    const findStep = flow.step('find-user', { email });
    const user = await this.db.users.findOne({ email });
    
    if (!user) {
      findStep.fail(new Error('User not found'));
      flow.fail(new Error('Login failed: invalid credentials'));
      better.log.warn(`Login attempt failed: user not found`, { email, ip });
      return { success: false, error: 'Invalid email or password' };
    }
    findStep.success(user);

    // Step 2: Verify password
    const passwordStep = flow.step('verify-password');
    const passwordValid = await this.verifyPassword(password, user.passwordHash);
    
    if (!passwordValid) {
      passwordStep.fail(new Error('Invalid password'));
      flow.fail(new Error('Login failed: invalid credentials'));
      better.log.warn(`Login attempt failed: wrong password`, { 
        email, 
        ip,
        userId: user.id 
      });
      return { success: false, error: 'Invalid email or password' };
    }
    passwordStep.success();

    // Step 3: Check account status (child flow)
    const statusFlow = flow.child('account-status-check');
    statusFlow.setContext({ userId: user.id });
    
    const statusStep = statusFlow.step('check-status');
    if (user.status === 'banned') {
      statusStep.fail(new Error('Account banned'));
      statusFlow.fail(new Error('Account banned'));
      flow.fail(new Error('Login failed: account banned'));
      better.log.warn(`Login attempt on banned account`, { email, userId: user.id, ip });
      return { success: false, error: 'Account suspended' };
    }
    if (user.status === 'unverified') {
      statusStep.fail(new Error('Email not verified'));
      statusFlow.fail(new Error('Email not verified'));
      flow.fail(new Error('Login failed: email not verified'));
      better.log.warn(`Login attempt on unverified account`, { email, ip });
      return { success: false, error: 'Please verify your email' };
    }
    statusStep.success();
    statusFlow.success();

    // Step 4: Generate tokens
    const tokenStep = flow.step('generate-tokens');
    const tokens = await this.tokenManager.generateTokens(user);
    tokenStep.success({ accessToken: tokens.accessToken.slice(0, 10) + '...' });

    // Step 5: Update last login
    const updateStep = flow.step('update-last-login');
    await this.db.users.updateOne(
      { id: user.id },
      { $set: { lastLoginAt: new Date(), lastLoginIp: ip } }
    );
    updateStep.success();

    // Login complete
    flow.success();
    better.log(`User logged in: ${user.email}`, {
      userId: user.id,
      ip,
      sessionId: tokens.sessionId
    });

    return {
      success: true,
      user: { id: user.id, email: user.email, name: user.name },
      tokens
    };
  }

  // ============================================================
  // Token Refresh Flow
  // ============================================================

  async refreshToken(refreshToken) {
    const flow = better.flow('token-refresh', { tags: ['token', 'refresh'] });
    
    const validateStep = flow.step('validate-refresh-token');
    const decoded = await this.tokenManager.verifyRefreshToken(refreshToken);
    
    if (!decoded) {
      validateStep.fail(new Error('Invalid refresh token'));
      flow.fail(new Error('Token refresh failed'));
      better.log.warn(`Invalid refresh token used`, { tokenPrefix: refreshToken.slice(0, 10) });
      return { success: false, error: 'Invalid refresh token' };
    }
    validateStep.success(decoded);

    const generateStep = flow.step('generate-new-tokens');
    const user = await this.db.users.findById(decoded.userId);
    const newTokens = await this.tokenManager.generateTokens(user);
    generateStep.success();

    flow.success();
    better.log(`Token refreshed for user: ${user.email}`);

    return { success: true, tokens: newTokens };
  }

  // ============================================================
  // Password Reset Flow
  // ============================================================

  async requestPasswordReset(email) {
    const flow = better.flow('password-reset-request', { tags: ['password-reset'] });
    flow.setContext({ email });

    const findStep = flow.step('find-user', { email });
    const user = await this.db.users.findOne({ email });

    if (!user) {
      // Don't reveal if user exists (security)
      findStep.success({ found: false });
      flow.success();
      better.log(`Password reset requested for unknown email`, { email });
      return { success: true, message: 'If email exists, reset link sent' };
    }
    findStep.success({ found: true, userId: user.id });

    const tokenStep = flow.step('generate-reset-token');
    const resetToken = await this.tokenManager.generateResetToken(user);
    tokenStep.success({ tokenId: resetToken.id });

    const sendStep = flow.step('send-reset-email');
    await this.sendResetEmail(user.email, resetToken);
    sendStep.success();

    flow.success();
    better.log(`Password reset email sent: ${user.email}`, { userId: user.id });

    return { success: true, message: 'If email exists, reset link sent' };
  }

  // ============================================================
  // Health Check (Silent Mode)
  // ============================================================

  async healthCheck() {
    // Use silent mode for health checks - no logging
    const flow = better.flow('health-check', { enabled: false });
    
    try {
      await this.db.ping();
      await this.tokenManager.verifyConnection();
      flow.success();
      return { status: 'healthy' };
    } catch (error) {
      flow.fail(error);
      return { status: 'unhealthy', error: error.message };
    }
  }

  // ============================================================
  // Helper Methods
  // ============================================================

  async verifyPassword(password, hash) {
    // Simulate password verification
    return password === 'correct-password';
  }

  async sendResetEmail(email, token) {
    // Simulate sending email
    return true;
  }
}

// ============================================================
// Usage Example
// ============================================================

async function main() {
  // Mock dependencies
  const mockDb = {
    users: {
      findOne: async ({ email }) => 
        email === 'test@example.com' 
          ? { id: 'user-1', email, passwordHash: 'hashed', status: 'active', name: 'Test User' }
          : null,
      findById: async (id) => ({ id, email: 'test@example.com', name: 'Test User' }),
      updateOne: async () => true
    },
    ping: async () => true
  };

  const mockTokenManager = {
    generateTokens: async (user) => ({
      accessToken: generateSecureId('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'),
      refreshToken: generateSecureId('rt_'),
      sessionId: generateSecureId('sess_'),
      expiresIn: 3600
    }),
    verifyRefreshToken: async (token) => 
      token.startsWith('rt_') ? { userId: 'user-1' } : null,
    generateResetToken: async (user) => ({
      id: generateSecureId('reset_'),
      userId: user.id,
      expiresAt: new Date(Date.now() + 3600000)
    }),
    verifyConnection: async () => true
  };

  const authService = new AuthService(mockDb, mockTokenManager);

  // Demo: Successful login
  console.log('=== Login Demo ===');
  const loginResult = await authService.login('test@example.com', 'correct-password', '192.168.1.1', 'Mozilla/5.0');
  console.log('Login result:', loginResult.success ? 'SUCCESS' : 'FAILED');

  // Demo: Failed login
  console.log('\n=== Failed Login Demo ===');
  const failResult = await authService.login('wrong@example.com', 'wrong-password', '10.0.0.1', 'curl/7.68');
  console.log('Login result:', failResult.success ? 'SUCCESS' : 'FAILED');

  // Demo: Token refresh
  console.log('\n=== Token Refresh Demo ===');
  const refreshResult = await authService.refreshToken('rt_valid-token');
  console.log('Refresh result:', refreshResult.success ? 'SUCCESS' : 'FAILED');

  // Demo: Health check
  console.log('\n=== Health Check Demo ===');
  const health = await authService.healthCheck();
  console.log('Health:', health.status);

  better.log.flush();
  console.log('\n✅ Auth service demo complete');
}

main().catch(console.error);

module.exports = { AuthService };
