# RevenueCat Integration for OpenLoom

Complete implementation guide for integrating RevenueCat subscriptions into your OpenLoom web application.

## 📦 Installation

```bash
cd landing
pnpm add @revenuecat/purchases-js
```

## ⚙️ Configuration

### 1. Environment Variables

Create `.env.local` in the `landing` directory:

```env
# RevenueCat Configuration
NEXT_PUBLIC_REVENUECAT_API_KEY=test_uGPhQWlXJHPQCTloIauTYhbAbHd
# Optional: If you have your own auth system
# REVENUECAT_APP_USER_ID=your-user-id
```

### 2. RevenueCat Dashboard Setup

1. **Create an App** in [RevenueCat Dashboard](https://app.revenuecat.com/apps)
2. **Configure Products**:
   - Go to **Products** → **Add Product**
   - Create a **Monthly Subscription** product:
     - Product ID: `monthly`
     - Display Name: "Monthly Pro"
     - Price: $9.99/month (or your pricing)
   - Create a **Yearly Subscription** product (optional):
     - Product ID: `yearly`
     - Display Name: "Yearly Pro"
     - Price: $99.99/year

3. **Create Entitlement**:
   - Go to **Entitlements** → **Add Entitlement**
   - Entitlement ID: `openloom_pro`
   - Attach your subscription products

4. **Create Offering**:
   - Go to **Offerings** → **Add Offering**
   - Offering ID: `default`
   - Add your monthly/yearly packages
   - Set as **Current Offering**

5. **Configure Paywalls** (Optional but Recommended):
   - Go to **Paywalls** → **Create Paywall**
   - Use RevenueCat's Paywall Builder
   - Assign to your offering

6. **Enable Customer Center** (Optional):
   - Go to **Customer Center** → **Enable**
   - Configure branding and features

## 🏗️ Architecture Overview

```
lib/
├── revenuecat.ts           # Core RevenueCat service (vanilla JS)
├── revenuecat-hooks.ts     # React hooks for state management
app/components/
├── RevenueCatProvider.tsx  # Context provider for app-wide access
├── SubscriptionStatus.tsx  # Subscription status UI component
├── SubscriptionPaywall.tsx # Paywall modal component
├── CustomerCenter.tsx      # Customer Center integration
app/
├── subscription/
│   └── page.tsx            # Full subscription management page
```

## 🔧 Core Service (`lib/revenuecat.ts`)

### Key Features:
- **Dual initialization**: Singleton pattern with promise caching
- **Type-safe**: Full TypeScript support with RevenueCat types
- **Error handling**: Comprehensive error wrapping
- **Flexible**: Supports both direct purchases and native paywalls

### Main Functions:

```typescript
// Initialize RevenueCat
await initializeRevenueCat({ apiKey: 'your-key' });

// Check subscription status
const status = await getSubscriptionStatus();
// Returns: { isActive, entitlement, willRenew, expirationDate, ... }

// Get offerings
const { monthlyPackage } = await getOfferingData();

// Purchase a package
const result = await purchasePackage(monthlyPackage);
// Returns: { customerInfo, purchasedEntitlement, success }

// Present native paywall
await presentPaywall();

// Open Customer Center
await presentCustomerCenter();

// Restore purchases
await restorePurchases();
```

## ⚛️ React Hooks (`lib/revenuecat-hooks.ts`)

### Available Hooks:

```typescript
// Main combined hook (recommended)
const {
  isPro,                    // Boolean: user has active subscription
  status,                   // Full subscription status
  monthlyPackage,           // Monthly package for purchase
  purchase,                 // Purchase function
  restore,                  // Restore purchases
  showPaywall,              // Show native paywall
  showCustomerCenter,       // Open Customer Center
  isLoading,                // Loading state
  error,                    // Error state
} = useSubscription();

// Individual hooks for specific needs
const { customerInfo, refetch } = useCustomerInfo();
const { status } = useSubscriptionStatus();
const { offering, monthlyPackage } = useOffering();
const { purchase, restore, isPurchasing } = usePurchase();
const { showPaywall } = usePaywall();
const { showCustomerCenter } = useCustomerCenter();
const { login, logout } = useAuth();
```

## 🎨 UI Components

### SubscriptionStatus
Complete subscription management interface:
- Current plan status (Free/Pro)
- Subscription details (renewal date, auto-renew, platform)
- Feature comparison table
- Upgrade button with integrated paywall

```tsx
import { SubscriptionStatus } from '@/app/components/SubscriptionStatus';

<SubscriptionStatus />
```

### SubscriptionPaywall
Modal paywall with both custom and native options:

```tsx
import { SubscriptionPaywall } from '@/app/components/SubscriptionPaywall';

<SubscriptionPaywall
  isOpen={showPaywall}
  onClose={() => setShowPaywall(false)}
  onPurchaseSuccess={(customerInfo) => { /* handle success */ }}
  onPurchaseError={(error) => { /* handle error */ }}
/>
```

### CustomerCenterButton
Customer Center integration button:

```tsx
import { CustomerCenterButton } from '@/app/components/CustomerCenter';

<CustomerCenterButton />
```

### RevenueCatProvider
App-wide context provider (wrap your app or specific routes):

```tsx
import { RevenueCatProvider } from '@/app/components/RevenueCatProvider';

<RevenueCatProvider apiKey={process.env.NEXT_PUBLIC_REVENUECAT_API_KEY}>
  <YourApp />
</RevenueCatProvider>
```

## 🔐 Feature Gating

Use the `useFeatureAccess` hook to gate Pro features:

```tsx
import { useFeatureAccess } from '@/app/components/RevenueCatProvider';

function ArchitectPass() {
  const { hasAccess, requiresPro } = useFeatureAccess('architect-pass');
  
  if (!hasAccess) {
    return <UpgradePrompt feature="Architect Pass" />;
  }
  
  return <ArchitectPassContent />;
}
```

### Pro Features List:
- `architect-pass` - Planning models & blueprint generation
- `uiux-pass` - Gemini & UI model interface generation
- `core-coding-pass` - Claude 3.5 Sonnet / free coding models
- `security-audit-pass` - OWASP + secret scanning
- `custom-api-keys` - Custom API keys per pass
- `zero-open-ports` - Outbound-only relay architecture
- `blueprint-gates` - Human approval before generation
- `priority-support` - Priority support access
- `early-access` - Early feature access

## 💰 Product Configuration

### Monthly Subscription (`monthly`)
- **Product ID**: `monthly`
- **Type**: Auto-renewing subscription
- **Duration**: 1 month
- **Entitlement**: `openloom_pro`

### Yearly Subscription (`yearly`) - Optional
- **Product ID**: `yearly`
- **Type**: Auto-renewing subscription
- **Duration**: 1 year
- **Entitlement**: `openloom_pro`

### RevenueCat Dashboard Setup:
1. **Products** → Add both subscription products
2. **Entitlements** → Create `openloom_pro` → Attach both products
3. **Offerings** → Create `default` offering → Add both packages
4. **Paywalls** → Create paywall → Assign to `default` offering

## 🚀 Usage Examples

### Basic Subscription Check
```tsx
function ProFeature() {
  const { isPro } = useSubscription();
  
  if (!isPro) {
    return <div>Upgrade to Pro to access this feature</div>;
  }
  
  return <ActualProFeature />;
}
```

### Custom Purchase Flow
```tsx
function UpgradeButton() {
  const { monthlyPackage, purchase, isPurchasing } = useSubscription();
  
  const handleUpgrade = async () => {
    if (!monthlyPackage) return;
    
    try {
      const result = await purchase(monthlyPackage);
      if (result.success) {
        // Success! UI will update automatically via listener
        console.log('Subscription activated!');
      }
    } catch (error) {
      console.error('Purchase failed:', error);
    }
  };
  
  return (
    <button onClick={handleUpgrade} disabled={isPurchasing || !monthlyPackage}>
      {isPurchasing ? 'Processing...' : `Upgrade - ${monthlyPackage?.product.priceString}/month`}
    </button>
  );
}
```

### Native Paywall Integration
```tsx
function PaywallTrigger() {
  const { showPaywall, isPresentingPaywall } = useSubscription();
  
  return (
    <button 
      onClick={() => showPaywall()}
      disabled={isPresentingPaywall}
    >
      {isPresentingPaywall ? 'Opening...' : 'View Plans'}
    </button>
  );
}
```

### Customer Center Access
```tsx
function AccountSettings() {
  const { showCustomerCenter, isPresentingCustomerCenter } = useSubscription();
  
  return (
    <button 
      onClick={() => showCustomerCenter()}
      disabled={isPresentingCustomerCenter}
    >
      Manage Subscription
    </button>
  );
}
```

## 🔄 Real-time Updates

The implementation includes automatic real-time updates via RevenueCat's customer info listener:

- Subscription status changes reflect immediately
- Purchase/restore actions update UI automatically
- Cross-tab synchronization works out of the box

## 🛡️ Error Handling

All functions include comprehensive error handling:

```typescript
try {
  const result = await purchase(monthlyPackage);
  if (result.success) {
    // Handle success
  }
} catch (error) {
  // Handle specific errors
  if (error.message.includes('User cancelled')) {
    // User closed paywall - not an error
  } else if (error.message.includes('network')) {
    // Network error - show retry option
  } else {
    // Other errors - show generic message
  }
}
```

## 📱 Testing

### Test Mode
- Use test API key: `test_uGPhQWlXJHPQCTloIauTYhbAbHd`
- Test purchases work with RevenueCat's sandbox environment
- No real charges occur

### Test Scenarios:
1. **New subscription**: Complete purchase flow
2. **Restore purchases**: Test restore functionality
3. **Subscription cancellation**: Cancel in App Store/Play Store → verify status updates
4. **Cross-platform**: Test web → mobile sync
5. **Paywall presentation**: Test native paywall display

## 🎯 Best Practices

1. **Initialize Early**: Call `initializeRevenueCat()` at app startup
2. **Use Hooks**: Prefer `useSubscription()` for React components
3. **Handle Loading States**: Show skeletons while loading
4. **Graceful Degradation**: App works without RevenueCat (free tier)
5. **Test Thoroughly**: Use RevenueCat's sandbox environment
6. **Monitor Errors**: Log purchase failures for debugging
7. **Respect User Privacy**: Only collect necessary attributes

## 🔗 Resources

- [RevenueCat Web SDK Docs](https://www.revenuecat.com/docs/getting-started/installation/web-sdk)
- [Paywalls Guide](https://www.revenuecat.com/docs/tools/paywalls)
- [Customer Center](https://www.revenuecat.com/docs/tools/customer-center)
- [Entitlements](https://www.revenuecat.com/docs/entitlements)
- [Offerings & Packages](https://www.revenuecat.com/docs/offerings-packages)
- [Testing Purchases](https://www.revenuecat.com/docs/testing)

## 📝 Migration Checklist

When moving to production:
- [ ] Replace test API key with production key
- [ ] Verify all products configured in App Store Connect / Google Play Console
- [ ] Test with real purchases (using TestFlight / Internal Testing)
- [ ] Configure webhooks for server-side events
- [ ] Set up RevenueCat charts and analytics
- [ ] Review and customize paywall designs
- [ ] Enable Customer Center if needed
- [ ] Test restore purchases flow
- [ ] Verify subscription status sync across platforms