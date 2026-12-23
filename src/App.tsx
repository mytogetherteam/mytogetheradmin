import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import AppLayout from "@/layouts/AppLayout";
import { authService } from "@/services/authService";
import { ProtectedRoute } from "@/middleware/authMiddleware";
import { ErrorBoundary } from "@/middleware/errorBoundary";
import { ExcelImportProvider } from "@/context/ExcelImportContext";
import { AdminRole, isBlockedPanelRole } from "@/utils/rbac";

// ─── Eager (tiny, always needed) ────────────────────────────────────────────
import Login from "@/pages/auth/Login";

// ─── Lazy Pages ─────────────────────────────────────────────────────────────
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Profile = lazy(() => import("@/pages/Profile"));
const AdminProfile = lazy(() => import("@/pages/AdminProfile"));

// Users
const ManageUsers = lazy(() => import("@/pages/manage-users/ManageUsers"));
const EditUser = lazy(() => import("@/pages/manage-users/EditUser"));
const UserDetail = lazy(() => import("@/pages/users/UserDetail"));
const AdminSessions = lazy(() => import("@/pages/admin-sessions/AdminSessions"));

// Shops
const ManageShopRestaurant = lazy(() => import("@/pages/shops/ManageShopRestaurant"));
const CreateShopRestaurant = lazy(() => import("@/pages/shops/CreateShopRestaurant"));
const ShopOperatingHours = lazy(() => import("@/pages/shops/ShopOperatingHours"));

// Import
const ShopsExcelImport = lazy(() => import("@/pages/import/ShopsExcelImport"));
const ActivityExcelImport = lazy(() => import("@/pages/import/ActivityExcelImport"));
const SingleShopExcelImport = lazy(() => import("@/pages/import/SingleShopExcelImport"));

// Categories
const CreateCategory = lazy(() => import("@/pages/categories/CreateCategory"));
const ManageCategories = lazy(() => import("@/pages/categories/ManageCategories"));
const ManageShopCategories = lazy(() => import("@/pages/shop-categories/ManageShopCategories"));
const CreateShopCategory = lazy(() => import("@/pages/shop-categories/CreateShopCategory"));
const ManageNews = lazy(() => import("@/pages/news/ManageNews"));
const CreateNews = lazy(() => import("@/pages/news/CreateNews"));
const ManageShopSubCategories = lazy(() => import("@/pages/shop-sub-categories/ManageShopSubCategories"));
const CreateShopSubCategory = lazy(() => import("@/pages/shop-sub-categories/CreateShopSubCategory"));

// Menu
const ManageMenuItems = lazy(() => import("@/pages/menus/ManageMenuItems"));
const CreateMenuItem = lazy(() => import("@/pages/menus/CreateMenuItem"));
const MenuApprovals = lazy(() => import("@/pages/menus/MenuApprovals"));
const MenuApprovalDetail = lazy(() => import("@/pages/menus/MenuApprovalDetail"));
const PaymentApprovalDetail = lazy(() => import("@/pages/menus/PaymentApprovalDetail"));
const CategoryApprovalDetail = lazy(() => import("@/pages/menus/CategoryApprovalDetail"));
const ManageItemTags = lazy(() => import("@/pages/item-tags/ManageItemTags"));
const CreateItemTag = lazy(() => import("@/pages/item-tags/CreateItemTag"));
const ManageVisas = lazy(() => import("@/pages/visa/ManageVisas"));
const CreateVisa = lazy(() => import("@/pages/visa/CreateVisa"));
const ManageVisaCategories = lazy(() => import("@/pages/visa/ManageVisaCategories"));
const CreateVisaCategory = lazy(() => import("@/pages/visa/CreateVisaCategory"));
const ManagePlaces = lazy(() => import("@/pages/places/ManagePlaces"));
const CreatePlace = lazy(() => import("@/pages/places/CreatePlace"));
const ManagePromotions = lazy(() => import("@/pages/promotions/ManagePromotions"));
const CreatePromotion = lazy(() => import("@/pages/promotions/CreatePromotion"));
const ReferralManagement = lazy(() => import("@/pages/referrals/ReferralManagement"));
const ReferralCodeDetail = lazy(() => import("@/pages/referrals/ReferralCodeDetail"));
const AppLanguageControl = lazy(() => import("@/pages/system/AppLanguageControl"));
const StampProgramPage = lazy(() => import("@/pages/stamps/StampProgramPage"));
const ManageMasterMenuCategories = lazy(() => import("@/pages/master-menu-categories/ManageMasterMenuCategories"));
const CreateMasterMenuCategory = lazy(() => import("@/pages/master-menu-categories/CreateMasterMenuCategory"));
const ManageCollections = lazy(() => import("@/pages/collections/ManageCollections"));
const CreateCollection = lazy(() => import("@/pages/collections/CreateCollection"));
const ManageFlashEvents = lazy(() => import("@/pages/flash-events/ManageFlashEvents"));
const CreateFlashEvent = lazy(() => import("@/pages/flash-events/CreateFlashEvent"));

// Orders
const OrderBoard = lazy(() => import("@/pages/orders/OrderBoard"));
const OrderHistory = lazy(() => import("@/pages/orders/OrderHistory"));
const OrderDetail = lazy(() => import("@/pages/orders/OrderDetail"));
const VerifiedShopsHealthPage = lazy(() => import("@/pages/orders/VerifiedShopsHealthPage"));
const MerchantPerformancePage = lazy(
  () => import("@/pages/operations/MerchantPerformancePage"),
);

// Moderation & Reviews
const ContentReports = lazy(() => import("@/pages/moderation/ContentReports"));
const UserShopReports = lazy(() => import("@/pages/moderation/UserShopReports"));
const Reviews = lazy(() => import("@/pages/review/Reviews"));
const ReviewDetail = lazy(() => import("@/pages/review/ReviewDetail"));

const LostFound = lazy(() => import("@/pages/lostfound/LostFound"));
const Marketplace = lazy(() => import("@/pages/marketplace/Marketplace"));

const CommunityMgt = lazy(() => import("@/pages/community/CommunityMgt"));
const CommunityPostDetailPage = lazy(() => import("@/pages/community/PostDetailPage"));
const CommentBoard = lazy(() => import("@/pages/community/CommentBoard"));

// Shop feedback
const ManageShopFeedback = lazy(
  () => import("@/pages/shop-feedback/ManageShopFeedback"),
);
const ManageDeliveryDrivers = lazy(
  () => import("@/pages/delivery-drivers/ManageDeliveryDrivers"),
);

// Social Media
const SocialMediaMgt = lazy(() => import("@/pages/social-media/SocialMediaMgt"));
const SocialPostDetailPage = lazy(() => import("@/pages/social-media/PostDetailPage"));
const SocialPostForm = lazy(() => import("@/pages/social-media/SocialPostForm"));
const SocialReactionsPage = lazy(() => import("@/pages/social-media/SocialReactionsPage"));

// Marketing
const BannerManagement = lazy(() => import("@/pages/marketing/BannerManagement"));
const Broadcast = lazy(() => import("@/pages/marketing/Broadcast"));
const SocialMarketingCalendar = lazy(() => import("@/pages/marketing/SocialMarketingCalendar"));
const ManageBackgroundThemes = lazy(() => import("@/pages/background-themes/ManageBackgroundThemes"));
const CreateBackgroundTheme = lazy(() => import("@/pages/background-themes/CreateBackgroundTheme"));
const ManageHomeDiscountSections = lazy(() => import("@/pages/home-discount-sections/ManageHomeDiscountSections"));
const CreateHomeDiscountSection = lazy(() => import("@/pages/home-discount-sections/CreateHomeDiscountSection"));
const NearbyRadiusPage = lazy(() => import("@/pages/marketing/NearbyRadiusPage"));
const ManageShopCoupons = lazy(() => import("@/pages/shop-coupons/ManageShopCoupons"));
const CreateShopCoupon = lazy(() => import("@/pages/shop-coupons/CreateShopCoupon"));
const ManagePlans = lazy(() => import("@/pages/plans/ManagePlans"));
const CreatePlan = lazy(() => import("@/pages/plans/CreatePlan"));
const ManagePlanFeatures = lazy(() => import("@/pages/plan-features/ManagePlanFeatures"));
const CreatePlanFeature = lazy(() => import("@/pages/plan-features/CreatePlanFeature"));
const ManagePlatformPaymentAccounts = lazy(() => import("@/pages/platform-payment-accounts/ManagePlatformPaymentAccounts"));
const CreatePlatformPaymentAccount = lazy(() => import("@/pages/platform-payment-accounts/CreatePlatformPaymentAccount"));
const ManageSubscriptions = lazy(() => import("@/pages/subscriptions/ManageSubscriptions"));

// Analytics
const AnalyticalDashboard = lazy(() => import("@/pages/analytics/AnalyticalDashboard"));
const ReportsPage = lazy(() => import("@/pages/analytics/ReportsPage"));

// System
const AuditLogs = lazy(() => import("@/pages/system/AuditLogs"));
const OrderTimeoutManagement = lazy(() => import("@/pages/system/OrderTimeoutManagement"));
const FreeDeliveryManagement = lazy(() => import("@/pages/system/FreeDeliveryManagement"));
const DeliveryRangeManagement = lazy(() => import("@/pages/system/DeliveryRangeManagement"));
const PlatformFeesTipsManagement = lazy(() => import("@/pages/system/PlatformFeesTipsManagement"));
const TelegramRestaurants = lazy(() => import("@/pages/system/TelegramRestaurants"));
const JobPostsPage = lazy(() => import("@/pages/moderation/JobPostsPage"));
const ShopMyDaysPage = lazy(() => import("@/pages/moderation/ShopMyDaysPage"));
const SystemConfigManagement = lazy(() => import("@/pages/system/SystemConfigManagement"));
const AppContentManagement = lazy(() => import("@/pages/system/AppContentManagement"));
const AppVersionManagement = lazy(() => import("@/pages/system/AppVersionManagement"));
const OnboardingManagement = lazy(() => import("@/pages/system/OnboardingManagement"));
const FeatureFlags = lazy(() => import("@/pages/system/FeatureFlags"));
const SystemHealth = lazy(() => import("@/pages/system/SystemHealth"));
const TwilioManagement = lazy(() => import("@/pages/system/TwilioManagement"));
const DatabaseBackup = lazy(() => import("@/pages/system/DatabaseBackup"));

// Payment
const PaymentMethods = lazy(() => import("@/pages/payment-methods/PaymentMethods"));
const PaymentMethodForm = lazy(() => import("@/pages/payment-methods/PaymentMethodForm"));
const BankBridgeMonitorPage = lazy(() => import("@/pages/payment/BankBridgeMonitorPage"));
const ShopPayoutsPage = lazy(() => import("@/pages/payment/ShopPayoutsPage"));
const ManageShopPaymentTypes = lazy(() => import("@/pages/shop-payment-types/ManageShopPaymentTypes"));
const CreateShopPaymentType = lazy(() => import("@/pages/shop-payment-types/CreateShopPaymentType"));

// Cities & Districts
const ManageCities = lazy(() => import("@/pages/cities/ManageCities"));
const CreateCity = lazy(() => import("@/pages/cities/CreateCity"));
const ManageDistricts = lazy(() => import("@/pages/districts/ManageDistricts"));
const CreateDistrict = lazy(() => import("@/pages/districts/CreateDistrict"));

// Cuisines
const ManageCuisines = lazy(() => import("@/pages/cuisines/ManageCuisines"));
const CuisineForm = lazy(() => import("@/pages/cuisines/CuisineForm"));

// Regions
const ManageRegions = lazy(() => import("@/pages/regions/ManageRegions"));
const RegionForm = lazy(() => import("@/pages/regions/RegionForm"));

// Platform admins
const ManageAdmins = lazy(() => import("@/pages/admins/ManageAdmins"));
const PlatformAdminForm = lazy(() => import("@/pages/admins/PlatformAdminForm"));
const MarketingAccessPage = lazy(() => import("@/pages/admins/MarketingAccessPage"));

// ─── Route guards ────────────────────────────────────────────────────────────

function PublicOnlyRoute() {
  if (isBlockedPanelRole(authService.getUserData()?.role)) {
    authService.clearLocalSession();
    return <Outlet />;
  }
  if (authService.isAuthenticated()) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

function LegacyRedirect({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} replace />;
}

// ─── App ─────────────────────────────────────────────────────────────────────

function App() {
  return (
    <ExcelImportProvider>
      <Toaster />
      <ErrorBoundary>
        <Suspense fallback={
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#262626]">
            <img src="/loading.gif" alt="Loading..." className="w-48 h-48 object-contain" />
          </div>
        }>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
            </Route>

            {/* Legacy redirects */}
            <Route path="/manage-users" element={<LegacyRedirect to="/users/manage" />} />
            <Route path="/manage-shops" element={<LegacyRedirect to="/shops/manage" />} />
            <Route path="/shops" element={<LegacyRedirect to="/shops/manage" />} />
            <Route path="/create-shop" element={<LegacyRedirect to="/shops/create" />} />

            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              {/* Core (Anyone authenticated) */}
              <Route path="/" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin/profile" element={<AdminProfile />} />
              <Route path="/no-access" element={
                <div className="p-8 text-sm text-muted-foreground">
                  This account does not have access to that page. A Super Admin can turn sections on for Marketing Admin.
                </div>
              } />

              {/* OPS Routes */}
              <Route element={<ProtectedRoute requiredRole={AdminRole.ADMIN_OPS}><Outlet /></ProtectedRoute>}>
                <Route path="/shops/create" element={<CreateShopRestaurant />} />
                <Route path="/shops/manage" element={<ManageShopRestaurant />} />
                <Route path="/shops/operating-hours" element={<ShopOperatingHours />} />
                <Route path="/users/manage" element={<ManageUsers />} />
                <Route path="/users/edit/:accountType/:id" element={<EditUser />} />
                <Route path="/users/:id" element={<UserDetail />} />
                <Route path="/menus/approvals" element={<MenuApprovals />} />
                <Route path="/menus/approvals/menu-items/:id" element={<MenuApprovalDetail />} />
                <Route path="/menus/approvals/payments/:id" element={<PaymentApprovalDetail />} />
                <Route path="/menus/approvals/categories/:id" element={<CategoryApprovalDetail />} />
                <Route path="/menus/items/manage" element={<ManageMenuItems />} />
                <Route path="/menus/items/create" element={<CreateMenuItem />} />
                <Route path="/orders/board" element={<ProtectedRoute requiredRole={AdminRole.ADMIN}><OrderBoard /></ProtectedRoute>} />
                <Route path="/orders/:id" element={<OrderDetail />} />
                <Route path="/operations/restaurant-insights" element={<MerchantPerformancePage />} />
                <Route path="/moderation/content" element={<ContentReports />} />
                <Route path="/moderation/user-shop" element={<UserShopReports />} />
                <Route path="/review/reviews" element={<Reviews />} />
                <Route path="/review/:type/:id" element={<ReviewDetail />} />
              </Route>

              {/* SETUP Routes */}
              <Route element={<ProtectedRoute requiredRole={AdminRole.ADMIN_SETUP}><Outlet /></ProtectedRoute>}>
                <Route path="/categories/manage" element={<ManageCategories />} />
                <Route path="/categories/create" element={<CreateCategory />} />
                <Route path="/shop-categories/manage" element={<ManageShopCategories />} />
                <Route path="/shop-categories/create" element={<CreateShopCategory />} />
                <Route path="/shop-sub-categories/manage" element={<ManageShopSubCategories />} />
                <Route path="/shop-sub-categories/create" element={<CreateShopSubCategory />} />
                <Route path="/item-tags/manage" element={<ManageItemTags />} />
                <Route path="/item-tags/create" element={<CreateItemTag />} />
                <Route path="/visa/manage" element={<ManageVisas />} />
                <Route path="/visa/create" element={<CreateVisa />} />
                <Route path="/visa/categories/manage" element={<ManageVisaCategories />} />
                <Route path="/visa/categories/create" element={<CreateVisaCategory />} />
                <Route path="/promotions/manage" element={<ManagePromotions />} />
                <Route path="/promotions/create" element={<CreatePromotion />} />
                <Route path="/home-discount-sections/manage" element={<ManageHomeDiscountSections />} />
                <Route path="/home-discount-sections/create" element={<CreateHomeDiscountSection />} />
                <Route path="/master-menu-categories/manage" element={<ManageMasterMenuCategories />} />
                <Route path="/master-menu-categories/create" element={<CreateMasterMenuCategory />} />
                <Route path="/community/posts" element={<CommunityMgt />} />
                <Route path="/community/posts/:id" element={<CommunityPostDetailPage />} />
                <Route path="/community/comments" element={<CommentBoard />} />
                <Route path="/social-media/posts" element={<SocialMediaMgt />} />
                <Route path="/social-media/posts/create" element={<SocialPostForm />} />
                <Route path="/social-media/posts/:id/edit" element={<SocialPostForm />} />
                <Route path="/social-media/posts/:id" element={<SocialPostDetailPage />} />
                <Route path="/lostfound" element={<LostFound />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route path="/places" element={<ManagePlaces />} />
                <Route path="/cuisines/manage" element={<ManageCuisines />} />
                <Route path="/cuisines/create" element={<CuisineForm />} />
                <Route path="/cuisines/edit/:id" element={<CuisineForm />} />
                {/* Regions */}
                <Route path="/regions/manage" element={<ManageRegions />} />
                <Route path="/regions/create" element={<RegionForm />} />
                <Route path="/regions/edit/:id" element={<RegionForm />} />
                {/* Locations (OPS/SETUP) */}
                <Route path="/cities/manage" element={<ManageCities />} />
                <Route path="/cities/create" element={<CreateCity />} />
                <Route path="/cities/edit/:id" element={<CreateCity />} />
                <Route path="/districts/manage" element={<ManageDistricts />} />
                <Route path="/districts/create" element={<CreateDistrict />} />
                <Route path="/districts/edit/:id" element={<CreateDistrict />} />
                <Route path="/system/app-content" element={<AppContentManagement />} />
                <Route path="/system/app-versions" element={<AppVersionManagement />} />
                <Route path="/system/onboarding" element={<OnboardingManagement />} />
              </Route>

              {/* FINANCE Routes */}
              <Route element={<ProtectedRoute requiredRole={AdminRole.ADMIN_FINANCE}><Outlet /></ProtectedRoute>}>
                <Route path="/analytics" element={<AnalyticalDashboard />} />
                <Route path="/analytics/reports" element={<ReportsPage />} />
                <Route path="/orders/history" element={<OrderHistory />} />
                <Route path="/system/order-timeouts" element={<OrderTimeoutManagement />} />
              </Route>

              {/* SUPER ADMIN Routes */}
              <Route element={<ProtectedRoute requiredRole={AdminRole.ADMIN}><Outlet /></ProtectedRoute>}>
                <Route path="/social-media/stories" element={<ShopMyDaysPage />} />
                <Route path="/social-media/reactions" element={<SocialReactionsPage />} />
                <Route path="/shops/free-delivery" element={<FreeDeliveryManagement />} />
                <Route path="/orders/verified-health" element={<VerifiedShopsHealthPage />} />
                <Route path="/orders/delivery-range" element={<DeliveryRangeManagement />} />
                <Route path="/system/fees-tips" element={<PlatformFeesTipsManagement />} />
                <Route path="/moderation/jobs" element={<JobPostsPage />} />
                <Route path="/moderation/mydays" element={<ShopMyDaysPage />} />
                <Route path="/system/telegram" element={<TelegramRestaurants />} />
                <Route path="/system/free-delivery" element={<Navigate to="/shops/free-delivery" replace />} />
                <Route path="/import/shops-excel" element={<ShopsExcelImport />} />
                <Route path="/import/activity-excel" element={<ActivityExcelImport />} />
                <Route path="/import/single-shop-excel" element={<SingleShopExcelImport />} />
                <Route path="/payment/methods" element={<PaymentMethods />} />
                <Route path="/payment/methods/create" element={<PaymentMethodForm />} />
                <Route path="/payment/methods/edit/:id" element={<PaymentMethodForm />} />
                <Route path="/payment/bank-bridge" element={<BankBridgeMonitorPage />} />
                <Route path="/payment/shop-payouts" element={<ShopPayoutsPage />} />
                <Route path="/shop-payment-types/manage" element={<ManageShopPaymentTypes />} />
                <Route path="/shop-payment-types/create" element={<CreateShopPaymentType />} />
                <Route path="/shop-payment-types/edit/:shopId/:id" element={<CreateShopPaymentType />} />
                <Route path="/marketing/banners" element={<BannerManagement />} />
                <Route path="/referrals/manage" element={<ReferralManagement />} />
                <Route path="/referrals/codes/:id" element={<ReferralCodeDetail />} />
                <Route path="/system/language" element={<AppLanguageControl />} />
                <Route path="/background-themes/manage" element={<ManageBackgroundThemes />} />
                <Route path="/background-themes/create" element={<CreateBackgroundTheme />} />
                <Route path="/marketing/broadcast" element={<Broadcast />} />
                <Route path="/marketing/social-calendar" element={<SocialMarketingCalendar />} />
                <Route path="/places/manage" element={<ManagePlaces />} />
                <Route path="/places/create" element={<CreatePlace />} />
                <Route path="/shop-feedback/manage" element={<ManageShopFeedback />} />
                <Route path="/delivery-drivers/manage" element={<ManageDeliveryDrivers />} />
                <Route path="/system/feature-flags" element={<FeatureFlags />} />
                <Route path="/system/sessions" element={<AdminSessions />} />
                <Route path="/system/configs" element={<SystemConfigManagement />} />
                <Route path="/system/audit-logs" element={<AuditLogs />} />
                <Route path="/system/health" element={<SystemHealth />} />
                <Route path="/system/database-backup" element={<DatabaseBackup />} />
                <Route path="/system/twilio" element={<TwilioManagement />} />
                {/* News */}
                <Route path="/news/manage" element={<ManageNews />} />
                <Route path="/news/create" element={<CreateNews />} />

                {/* Collections */}
                <Route path="/collections/manage" element={<ManageCollections />} />
                <Route path="/collections/create" element={<CreateCollection />} />

                {/* Flash Events */}
                <Route path="/flash-events/manage" element={<ManageFlashEvents />} />
                <Route path="/flash-events/create" element={<CreateFlashEvent />} />

                {/* Shop Coupons */}
                <Route path="/marketing/nearby-radius" element={<NearbyRadiusPage />} />
                <Route path="/shop-coupons/manage" element={<ManageShopCoupons />} />
                <Route path="/stamps/manage" element={<StampProgramPage />} />
                <Route path="/shop-coupons/create" element={<CreateShopCoupon />} />

                {/* Subscriptions & Plans */}
                <Route path="/plans/manage" element={<ManagePlans />} />
                <Route path="/plans/create" element={<CreatePlan />} />
                <Route path="/plan-features/manage" element={<ManagePlanFeatures />} />
                <Route path="/plan-features/create" element={<CreatePlanFeature />} />
                <Route path="/subscriptions/manage" element={<ManageSubscriptions />} />
                <Route path="/platform-payment-accounts/manage" element={<ManagePlatformPaymentAccounts />} />
                <Route path="/platform-payment-accounts/create" element={<CreatePlatformPaymentAccount />} />

                <Route path="/admins/manage" element={<ManageAdmins />} />
                <Route path="/admins/marketing-access" element={<MarketingAccessPage />} />
                <Route path="/admins/create" element={<PlatformAdminForm />} />
                <Route path="/admins/edit/:id" element={<PlatformAdminForm />} />
              </Route>

              {/* Shared/Uncategorized */}
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </ExcelImportProvider >
  );
}

export default App;
