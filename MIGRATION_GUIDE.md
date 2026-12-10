# RevenueCat Migration Guide

Guide for migrating existing OpenLoom users to the new RevenueCat subscription system.

## 🎯 Migration Overview

This guide covers migrating from any existing payment/subscription system to RevenueCat.

## 📋 Pre-Migration Checklist

- [ ] RevenueCat account created and app configured
- [ ] Products created in RevenueCat dashboard
- [ ] Entitlements configured (`openloom_pro`)
- [ ] Offerings created with packages
- [ ] Paywalls designed (optional but recommended)
- [ ] Customer Center enabled (optional)
- [ ] Test API key working in development
- [ ] Production API key ready for deployment

## 🔄 Migration Strategies

### Strategy 1: Clean Cutover (Recommended)
- Switch all users to RevenueCat at once
- Best for: New apps or small user bases
- Downtime: Minimal

### Strategy 2: Gradual Migration
- Migrate users in batches
- Best for: Large user bases with existing subscriptions
- Downtime: None

### Strategy 3: Hybrid Approach
- New users → RevenueCat
- Existing users → Current system until renewal
- Best for: Complex migrations

## 👥 User Migration Steps

### 1. Export Current Subscriptions
```sql
-- Example: Export from current database
SELECT 
  user_id,
  email,
  plan_type,
  status,
  current_period_start,
  current_period_end,
  cancel_at_period_end,
  payment_provider,
  payment_provider_customer_id,
  payment_provider_subscription_id
FROM subscriptions
WHERE status IN ('active', 'trialing', 'past_due');
```

### 2. Import to RevenueCat
Use RevenueCat's [REST API](https://www.revenuecat.com/reference) or [CSV import](https://www.revenuecat.com/docs/getting-started/importing-historical-data):

```bash
# Using RevenueCat CLI (if available)
revenuecat import subscriptions --file subscriptions.csv

# Or via REST API
curl -X POST https://api.revenuecat.com/v1/subscribers/{app_user_id}/purchases \
  -H "Authorization: Bearer YOUR_SECRET_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "monthly",
    "price": 9.99,
    "currency": "USD",
    "purchased_at_ms": 1234567890000,
    "expiration_at_ms": 1234567890000,
    "store": "web"
  }'
```

### 3. Map Users to RevenueCat App User IDs
```typescript
// In your auth system, link existing users to RevenueCat
async function linkUserToRevenueCat(userId: string, revenueCatId: string) {
  // Store mapping in your database
  await db.update('users', { revenuecat_app_user_id: revenueCatId }, { id: userId });
  
  // Or use RevenueCat's identify API
  await Purchases.logIn(revenueCatId);
}
```

### 4. Sync Existing Subscriptions
```typescript
// For each existing active subscription
async function syncSubscription(userId: string, subscription: CurrentSubscription) {
  const purchases = await initializeRevenueCat();
  
  // Grant entitlement directly via REST API
  await fetch(`https://api.revenuecat.com/v1/subscribers/${userId}/entitlements`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${REVENUECAT_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      entitlement_id: 'openloom_pro',
      product_id: subscription.planType === 'yearly' ? 'yearly' : 'monthly',
      starts_at: subscription.currentPeriodStart,
      expires_at: subscription.currentPeriodEnd,
    }),
  });
}
```

## 🔐 Authentication Integration

### If You Have Existing Auth (NextAuth, Clerk, Supabase, etc.)

```typescript
// In your auth callback / session handler
import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { initializeRevenueCat, logIn, logOut } from '@/lib/revenuecat';

export function RevenueCatAuthSync() {
  const { data: session, status } = useSession();
  
  useEffect(() => {
    if (status === 'loading') return;
    
    const syncAuth = async () => {
      await initializeRevenueCat();
      
      if (session?.user?.id) {
        // Log in to RevenueCat with your user ID
        await logIn(session.user.id);
      } else {
        // Log out from RevenueCat
        await logOut();
      }
    };
    
    syncAuth();
  }, [session, status]);
  
  return null;
}
```

### For Server-Side User Creation
```typescript
// When creating a new user in your backend
async function createUserWithRevenueCat(userData: UserData) {
  // 1. Create user in your system
  const user = await db.createUser(userData);
  
  // 2. Create/identify in RevenueCat
  const purchases = await initializeRevenueCat();
  await purchases.logIn(user.id);
  
  // 3. Set attributes for segmentation
  await purchases.setAttributes({
    'email': user.email,
    'plan': 'free',
    'source': 'web_signup',
    'created_at': new Date().toISOString(),
  });
  
  return user;
}
```

## 📊 Data Migration Mapping

| Current Field | RevenueCat Field | Notes |
|--------------|------------------|-------|
| `user_id` | `app_user_id` | Use your internal user ID |
| `plan_type` | `product_id` | Map to `monthly`/`yearly` |
| `status` | `entitlement.isActive` | Active → true, Cancelled → false |
| `current_period_end` | `entitlement.expirationDate` | ISO 8601 format |
| `cancel_at_period_end` | `entitlement.willRenew` | true → willRenew: false |
| `payment_provider_customer_id` | `subscriber_attributes.$customer_id` | Store as attribute |
| `payment_provider_subscription_id` | `subscriber_attributes.$subscription_id` | Store as attribute |

## 🧪 Testing Migration

### 1. Test with Staging Environment
```bash
# Use test API key
NEXT_PUBLIC_REVENUECAT_API_KEY=test_uGPhQWlXJHPQCTloIauTYhbAbHd
```

### 2. Verify User States
```typescript
// Test script to verify migration
async function verifyMigration(userIds: string[]) {
  for (const userId of userIds) {
    await logIn(userId);
    const status = await getSubscriptionStatus();
    console.log(`User ${userId}:`, {
      isPro: status.isActive,
      willRenew: status.willRenew,
      expiration: status.expirationDate,
    });
  }
}
```

### 3. Test Purchase Flow
- Test new subscription purchase
- Test restore purchases
- Test upgrade/downgrade
- Test cancellation

## 🚀 Go-Live Checklist

- [ ] Production API key configured
- [ ] All products live in App Store Connect / Google Play Console
- [ ] Webhooks configured for server events
- [ ] Paywalls published and tested
- [ ] Customer Center enabled (if using)
- [ ] Analytics events configured
- [ ] Support team trained on RevenueCat dashboard
- [ ] Rollback plan documented

## 🔄 Rollback Plan

If issues arise:

1. **Immediate**: Switch back to test API key
2. **Short-term**: Revert deployment, keep RevenueCat running in parallel
3. **Long-term**: Export RevenueCat data, re-import to previous system

```bash
# Export RevenueCat data for rollback
curl -X GET "https://api.revenuecat.com/v1/subscribers?limit=1000" \
  -H "Authorization: Bearer YOUR_SECRET_KEY" > revenuecat_backup.json
```

## 📞 Support Resources

- [RevenueCat Migration Docs](https://www.revenuecat.com/docs/getting-started/importing-historical-data)
- [RevenueCat Support](https://www.revenuecat.com/support)
- [Community Forum](https://community.revenuecat.com/)
- [Status Page](https://status.revenuecat.com/)

## 🎉 Post-Migration

After successful migration:

1. **Monitor** RevenueCat dashboards for 48 hours
2. **Verify** all users have correct entitlements
3. **Check** purchase flows work end-to-end
4. **Update** documentation and support docs
5. **Announce** new subscription system to users (if applicable)

---

**Need help?** Check the [RevenueCat Integration Guide](./REVENUECAT_INTEGRATION.md) for implementation details.