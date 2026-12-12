import { createClerkClient, verifyToken } from '@clerk/backend';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Initialize Clerk client with backend credentials
const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
});

/**
 * Middleware to verify if incoming request is authenticated using Clerk
 * Checks Authorization header (Bearer <token>) or Clerk __session cookie
 */
const verifyClerkAuth = asyncHandler(async (req, res, next) => {
  // 1. Extract token from Authorization header or cookies
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.replace(/^Bearer\s+/i, '').trim();
  } else if (req.cookies?.__session) {
    token = req.cookies.__session;
  }

  // 2. Reject if no token is found
  if (!token) {
    throw new ApiError(401, 'Unauthorized request: Missing authentication token');
  }

  // 3. Verify session token using Clerk backend
  try {
    const verifiedToken = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
    });

    if (!verifiedToken || !verifiedToken.sub) {
      throw new ApiError(401, 'Unauthorized request: Invalid or expired session token');
    }

    // 4. Attach verified Clerk auth context to request object
    req.auth = {
      userId: verifiedToken.sub,
      sessionId: verifiedToken.sid,
      claims: verifiedToken,
    };
    req.userId = verifiedToken.sub;

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(401, error?.message || 'Unauthorized request: Token verification failed');
  }
});

/**
 * Optional middleware to check Clerk auth without rejecting unauthenticated requests
 */
const optionalClerkAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.replace(/^Bearer\s+/i, '').trim();
  } else if (req.cookies?.__session) {
    token = req.cookies.__session;
  }

  if (!token) {
    return next();
  }

  try {
    const verifiedToken = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
    });

    if (verifiedToken?.sub) {
      req.auth = {
        userId: verifiedToken.sub,
        sessionId: verifiedToken.sid,
        claims: verifiedToken,
      };
      req.userId = verifiedToken.sub;
    }
  } catch (err) {
    console.debug('optionalClerkAuth: token verification skipped or failed', err?.message);
  }

  return next();
});

/**
 * Optional middleware to fetch and attach full Clerk User profile to req.user
 */
const attachClerkUser = asyncHandler(async (req, res, next) => {
  const userId = req.auth?.userId || req.userId;
  if (userId) {
    try {
      req.user = await clerkClient.users.getUser(userId);
    } catch (error) {
      throw new ApiError(500, error?.message || 'Failed to fetch user profile from Clerk');
    }
  }
  next();
});

// Alias for customer routes compatibility
const verifyCustomerAuth = verifyClerkAuth;

export {
  verifyClerkAuth,
  optionalClerkAuth,
  verifyCustomerAuth,
  attachClerkUser,
  clerkClient,
};
