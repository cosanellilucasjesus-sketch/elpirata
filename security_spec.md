# Security Specification — El Pirata CBA Firestore Rules

## 1. Data Invariants
1. **Default-Deny Perimeter**: Any unspecified path or subcollection is rejected (`allow read, write: if false`).
2. **Identity Integrity**:
   - Every user profile (`users/{userId}`) MUST have `uid == userId == request.auth.uid` on creation and immutable `uid` and `createdAt` thereafter.
   - Every user preferences document (`users/{userId}/preferences/storefront`) MUST have `userId == userId == request.auth.uid` and requires the parent `users/{userId}` document to exist (`exists` or `existsAfter`).
   - Every customer order (`orders/{orderId}`) MUST have `userId == request.auth.uid` on creation, initial `status == 'Pendiente'`, and immutable `id`, `userId`, and `createdAt`.
3. **RBAC & Admin Isolation**:
   - Only verified admins (`request.auth.token.email_verified == true` and either email `cosanellilucasjesus@gmail.com` or an existing `admins/{uid}` record) can create, update, or delete catalog products, categories, category banners, store config docs, uploaded images, or manage other users' orders.
   - Users CANNOT self-assign roles or write to `admins/{uid}`.
   - Queries (`allow list`) NEVER rely on `get()` or `exists()`; list permissions validate `resource.data` or `isAdminEmail()` (verified JWT email claim check) directly.
4. **Volumetric & Payload Bounds**:
   - All document IDs (`productId`, `categoryId`, `configId`, `imageId`, `userId`, `prefId`, `orderId`, `adminUid`) must match `^[a-zA-Z0-9_\\-]+$` and `size() <= 128`.
   - Every string and array is strictly bounded to prevent 1 MB Firestore overflow or "Denial of Wallet" exhaustion.
   - Server timestamps (`request.time`) are mandatory on `createdAt` and `updatedAt`.
5. **Terminal State Locking**:
   - Orders with status `'Entregado'` or `'Cancelado'` cannot be modified by non-admin users. Non-admin order owners can only transition an active order to `'Cancelado'` (affecting only `status` and `updatedAt`).
6. **Product Reviews Master Gate & PII Isolation**:
   - Product reviews live under `/products/{productId}/reviews/{reviewId}` where `reviewId == request.auth.uid`, `userId == request.auth.uid`, parent product must exist and have `isActive == true`, `rating` is an integer in `1..5`, `comment` is bounded to `3..400` chars, `author` is bounded to `1..80` chars without PII, and `allow list` restricts reads to `isPublic == true || isAdminEmail()` without `get()`/`exists()` calls.
7. **Admin-Only External Integrations Isolation**:
   - `/adminIntegrations/{integrationId}` (currently `'email'`) stores email provider credentials and sender settings and is strictly inaccessible to guests and non-admin customers (`isAdmin()` required for `get`/`create`/`update`/`delete`, `isAdminEmail()` required for `list`).
8. **Product Questions Master Gate, Reply Integrity & PII Isolation**:
   - Marketplace Q&A lives in `/productQuestions/{questionId}` with ZERO buyer PII (no email/phone stored; only `userId` and non-PII `askerName`).
   - Creation requires `isSignedIn()`, `incoming().userId == request.auth.uid`, empty initial `answer`/`answeredByName`/`answerDateLabel`, `isPublic == true`, server timestamps, and an active parent product (`exists` + `isActive == true`).
   - Buyers can only edit or delete their own unanswered questions (`isOwner(existing().userId) && existing().answer == ''`); only `isAdmin()` can author seller replies, moderate `isPublic`, or delete answered entries.
   - Email alerts upon answer resolve the buyer's email securely from `/users/{userId}` (admin-only `get`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Product Create**: `{ ...validProduct, isAdminBypass: true }` -> Rejected by `keys().hasOnly(...)`.
2. **Oversized ID Poisoning**: Document ID with 200+ characters or `/` / `$` characters -> Rejected by `isValidId()`.
3. **Email Spoofing Without Verification**: Auth token with `email == 'cosanellilucasjesus@gmail.com'` and `email_verified == false` -> Rejected by `isVerifiedUser()`.
4. **UID Spoofing on Order Create**: Verified user A sends `{ ...validOrder, userId: 'userB' }` -> Rejected by `incoming().userId == request.auth.uid`.
5. **Order Status Shortcutting on Create**: User sends `{ ...validOrder, status: 'Entregado' }` on create -> Rejected by `incoming().status == 'Pendiente'`.
6. **Terminal Order Mutation**: Non-admin user tries to update an `'Entregado'` order back to `'Pendiente'` -> Rejected by `!(existing().status in ['Entregado', 'Cancelado'])`.
7. **Order Total Tampering After Creation**: Non-admin user cancels order while altering `total: 1` -> Rejected by `affectedKeys().hasOnly(['status', 'updatedAt'])`.
8. **Orphaned User Preferences Write**: User writes `users/{uid}/preferences/storefront` when `users/{uid}` does not exist -> Rejected by Master Gate `exists(/users/{uid})`.
9. **Privilege Escalation on Profile**: User creates/updates `users/{uid}` with `role: 'admin'` or `isAdmin: true` -> Rejected by `keys().hasOnly(...)`.
10. **PII Blanket Read / User Scraping**: Non-admin authenticated user attempts `list` on `/users` or `get` on `/users/{otherUid}` -> Rejected by `isOwner(userId) || isAdmin()`.
11. **Client-Forged Timestamp**: Client sends `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()` -> Rejected by `incoming().createdAt == request.time`.
12. **Unbounded Array / Payload Exhaustion**: Client sends `cart` with > 50 items or `description` > 5000 chars or `image` > 300,000 chars -> Rejected by `isValid*()` size guards.
