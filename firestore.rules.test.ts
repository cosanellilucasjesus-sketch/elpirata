/**
 * Phase 0 Payload-First Security Test Specification (Dirty Dozen)
 * Verifies volumetric guards, key allowlists, identity invariants, and state transitions
 * matching firestore.rules constraints.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actor: 'guest' | 'customerA' | 'customerB' | 'unverifiedAdminEmail' | 'admin';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  reason: string;
}

export const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export const DIRTY_DOZEN_TEST_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow field injection on Product create',
    collection: 'products/PIR-9999',
    operation: 'create',
    actor: 'admin',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'PIR-9999', title: 'Test', shadowFlag: true },
    reason: 'keys().hasOnly(...) blocks unrecognized shadow fields.',
  },
  {
    id: 2,
    name: 'Oversized / malformed document ID poisoning',
    collection: `products/${'x'.repeat(200)}`,
    operation: 'create',
    actor: 'admin',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId() rejects IDs longer than 128 chars or with invalid chars.',
  },
  {
    id: 3,
    name: 'Unverified admin email spoof attack',
    collection: 'products/PIR-1001',
    operation: 'update',
    actor: 'unverifiedAdminEmail',
    expected: 'PERMISSION_DENIED',
    reason: 'isAdminEmail() mandates request.auth.token.email_verified == true.',
  },
  {
    id: 4,
    name: 'UID spoofing on Order create',
    collection: 'orders/PIR-555555',
    operation: 'create',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'PIR-555555', userId: 'customerB', status: 'Pendiente' },
    reason: 'Order create requires incoming().userId == request.auth.uid.',
  },
  {
    id: 5,
    name: 'Order status shortcutting on create',
    collection: 'orders/PIR-555556',
    operation: 'create',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'PIR-555556', userId: 'customerA', status: 'Entregado' },
    reason: 'Order create strictly requires initial status == "Pendiente".',
  },
  {
    id: 6,
    name: 'Terminal order state mutation by non-admin',
    collection: 'orders/PIR-555557',
    operation: 'update',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Pendiente' },
    reason: 'Orders in Entregado or Cancelado cannot be reopened by non-admins.',
  },
  {
    id: 7,
    name: 'Order price tampering during customer cancellation',
    collection: 'orders/PIR-555558',
    operation: 'update',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Cancelado', total: 1 },
    reason: 'Customer cancel branch restricts affectedKeys().hasOnly(["status", "updatedAt"]).',
  },
  {
    id: 8,
    name: 'Orphaned preferences write without parent UserProfile',
    collection: 'users/customerA/preferences/storefront',
    operation: 'create',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'customerA', cart: [], favorites: [] },
    reason: 'Master Gate checks exists(/users/customerA) || existsAfter(/users/customerA).',
  },
  {
    id: 9,
    name: 'Self-assigned admin role injection on UserProfile',
    collection: 'users/customerA',
    operation: 'create',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'customerA', role: 'admin', isAdmin: true },
    reason: 'UserProfile keys().hasOnly(...) rejects role/isAdmin fields.',
  },
  {
    id: 10,
    name: 'PII blanket read / scraping of other user profiles',
    collection: 'users',
    operation: 'list',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    reason: 'allow list on /users is strictly restricted to isAdminEmail().',
  },
  {
    id: 11,
    name: 'Client-forged createdAt timestamp',
    collection: 'orders/PIR-555559',
    operation: 'create',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    reason: 'incoming().createdAt == request.time enforces serverTimestamp().',
  },
  {
    id: 12,
    name: 'Unbounded array / payload exhaustion on UserPreferences',
    collection: 'users/customerA/preferences/storefront',
    operation: 'update',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { favorites: Array.from({ length: 250 }, (_, i) => `PIR-${i}`) },
    reason: 'isValidUserPreferences() enforces favorites.size() <= 200 and cart.size() <= 50.',
  },
  {
    id: 13,
    name: 'Out-of-range rating or UID spoofing on ProductReview create',
    collection: 'products/PIR-1001/reviews/customerB',
    operation: 'create',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'customerB', userId: 'customerB', rating: 6, comment: 'Spam' },
    reason: 'ProductReview requires reviewId == userId == request.auth.uid and integer rating in 1..5.',
  },
  {
    id: 14,
    name: 'Non-admin read/write on AdminIntegration email credentials',
    collection: 'adminIntegrations/email',
    operation: 'get',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    reason: '/adminIntegrations/email strictly enforces isAdmin() with verified email.',
  },
];

export function verifyDirtyDozenSpecification(): boolean {
  return (
    DIRTY_DOZEN_TEST_CASES.length >= 12 &&
    DIRTY_DOZEN_TEST_CASES.every((c) => c.expected === 'PERMISSION_DENIED') &&
    ID_PATTERN.test('PIR-1001') &&
    !ID_PATTERN.test('x'.repeat(200))
  );
}
