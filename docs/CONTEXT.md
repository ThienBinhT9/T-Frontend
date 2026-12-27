# Trendify

A high-concurrency social media and marketplace platform where users share content, discover and purchase products, follow each other, exchange messages, and manage their digital presence through rich profiles. Designed to scale seamlessly for ~500,000 active users with tens of thousands of concurrent connections.

---

## Bounded Context & System Boundaries

- **Trendify Client App (This Codebase)**:
  Phạm vi hệ thống tập trung hoàn toàn vào **Mạng xã hội (Social Media) + Trải nghiệm người mua (Marketplace Buyer)**.
  - Người dùng tham gia với tư cách cá nhân: Sáng tạo nội dung, tương tác xã hội, tìm kiếm sản phẩm, đặt hàng, theo dõi giao vận, quản lý địa chỉ nhận hàng và nhắn tin trao đổi với người bán.
- **Trendify Seller Center (Hệ thống độc lập tách rời)**:
  Toàn bộ nghiệp vụ quản trị cửa hàng của Người bán (Merchant/Seller) được **tách biệt thành một Bounded Context độc lập bên ngoài**, bao gồm:
  - Phân quyền tổ chức đa người dùng cho Shop (RBAC: Chủ shop, Quản lý kho, Nhân viên trực chat, Kế toán).
  - Quản lý tồn kho hàng loạt, quản lý chuỗi cung ứng, cấu hình tài khoản nhận tiền (Payout), và báo cáo doanh thu tài chính.
  - _Lý do tách biệt_: Tránh làm phình to client bundle, giữ mô hình auth/session của người dùng cá nhân trong sáng, và ngăn ngừa rủi ro bảo mật rò rỉ quyền hạn shop.

---

## Language (Ubiquitous Language)

### Identity & Access

**User**:
A registered individual with a unique `id` and username who can create content, follow users, and purchase products.
_Avoid_: Account, member, customer

**Standard User**:
An authenticated registered User with an active JWT Session (`access_token` + `refresh_token` in HTTP-only cookies, hydrated into `AUTH_QUERY_KEYS.me`). Can perform protected actions and access `private` routes.
_Avoid_: Permanent member, normal user

**Anonymous User**:
An unauthenticated visitor (`AUTH_QUERY_KEYS.me` is `null`) identified from the very first request by a lightweight HTTP-only `guest_id` UUID cookie provisioned in `src/proxy.ts` (0 DB rows in `users`), enabling backend audit logging, feed personalization, and Redis-backed guest carts before registration.
_Avoid_: Null visitor, DB guest account

**Auth Dialog**:
An in-place authentication overlay controlled by a single `isAuthDialogOpen` boolean in `useSystemStore`, handling both Standard User session expiration (`401` when `me !== null`) and Anonymous User login prompts (`me === null`) on `public` routes while preserving in-progress UI context.
_Avoid_: Login popup, expired alert

**Buyer**:
A user engaging in marketplace purchasing: browsing listings, checkout, order tracking, and seller communication.
_Avoid_: Shopper, client, consumer

**Session**:
An authenticated window of access, represented by a pair of tokens (access + refresh) stored in HTTP-only cookies on the server side.
_Avoid_: Login state, auth context

**Step-Up Auth**:
A secondary authentication challenge (e.g. re-enter password) required before performing sensitive operations like changing password, deleting account, or completing a high-value purchase.
_Avoid_: Re-authentication, 2FA prompt

### Content

**Post**:
A piece of content (text, image, or media) created and owned by a user, displayed on their profile and in followers' feeds.
_Avoid_: Tweet, status, update

**Repost**:
Sharing another user's post to your own profile without modification, attributed to the original author.
_Avoid_: Retweet, share, reshare

### Marketplace (Buyer Perspective)

**Listing**:
A product offered for sale by a verified seller, displayed on the marketplace for buyers to discover, save, and purchase.
_Avoid_: Product page, item, ad

**Order**:
A confirmed purchase of one or more listings by a buyer, tracking payment and delivery fulfillment status.
_Avoid_: Purchase, transaction, cart checkout

**Storefront**:
A public-facing, read-only collection of a seller's active listings, accessible to buyers from the seller's profile.
_Avoid_: Shop management, seller dashboard, seller page

**Shipping Address**:
A buyer's saved destination address used for order fulfillment and delivery calculation.
_Avoid_: Delivery location, user address, home address

**Payment Method**:
A buyer's saved payment instrument (card, e-wallet) used for marketplace checkout.
_Avoid_: Billing account, payout method, bank details

### Social Graph

**Follow**:
A unidirectional relationship where one user subscribes to another's content and public listings. The follower sees the followed user's posts in their feed.
_Avoid_: Subscribe, connect, friend

**Block**:
A mutual restriction where neither user can see the other's content, profile, or listings.
_Avoid_: Ban, mute, restrict

### Communication

**Messenger**:
The private messaging system for direct conversations between users, including buyer-seller inquiry and negotiation.
_Avoid_: Chat, DM, inbox

### Discovery

**Search**:
Finding users, content, or listings by keyword, hashtag, category, or filter criteria.
_Avoid_: Explore, discover, lookup

**Activity**:
A chronological feed of interactions relevant to the user: new followers, likes, comments, mentions, and order updates.
_Avoid_: Notifications, alerts, feed

### Analytics

**Insights**:
Aggregated analytics about a user's personal content performance: views, engagement rate, and follower growth trends. (Merchant sales analytics belong strictly to Seller Center).
_Avoid_: Analytics, dashboard, stats, sales report

### Configuration

**Settings**:
User-controlled personal preferences organized into sub-pages: Privacy, Content Preferences, Account Status, More Settings (Change Password, Login Activity, Two-Factor), Help.
_Avoid_: Preferences, options, config, shop settings

**Setting Catalog**:
A declarative registry that maps each settings sub-page to its fields, field types, and API endpoints.
_Avoid_: Settings config, field definitions
