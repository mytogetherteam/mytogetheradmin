export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '' : 'https://api.mytogether.org'),
  /** Public EMenu site base (no trailing slash). QR → `${eMenuUrl}/{slug}` */
  eMenuUrl: String(import.meta.env.VITE_EMENU_URL ?? '').replace(/\/+$/, ''),
  endpoints: {
    auth: {
      login: '/api/admin/auth/login',
      register: '/api/admin/auth/register',
      refresh: '/api/admin/auth/refresh',
      logout: '/api/admin/auth/logout',
    },
    admin: {
      ai: {
        todayRecap: '/api/admin/ai/today-recap',
        chat: '/api/admin/ai/chat',
      },
      operations: {
        merchantPerformance: '/api/admin/operations/merchant-performance',
        updateFollowUp: (id: number) => `/api/admin/operations/merchant-performance/${id}/follow-up`,
        aiStrategy: (id: number) => `/api/admin/operations/merchant-performance/${id}/ai-strategy`,
      },
      import: {
        shopsExcel: '/api/admin/import/shops/excel',
        singleShopExcel: '/api/admin/import/shops/single-excel',
        activityExcel: '/api/admin/import/activity/excel',
      },
      export: {
        users: '/api/admin/export/users',
        revenue: '/api/admin/export/revenue',
        orders: '/api/admin/export/orders',
      },
      auditLogs: '/api/admin/audit-logs',
      admins: {
        list: '/api/admin/admins',
        detail: (id: number) => `/api/admin/admins/${id}`,
        sessions: '/api/admin/admins/sessions',
        forceLogout: (id: number) => `/api/admin/admins/${id}/force-logout`,
        changeStatus: (id: number) => `/api/admin/admins/${id}/change-status`,
      },
      shopCategories: '/api/admin/shop-categories',
      shopCategory: (id: number) => `/api/admin/shop-categories/${id}`,
      news: {
        base: '/api/admin/news',
        detail: (id: number) => `/api/admin/news/${id}`,
        autoPostBangkok: '/api/admin/news/auto-post-bangkok',
      },
      collections: {
        base: '/api/admin/collections',
        detail: (id: number) => `/api/admin/collections/${id}`,
        items: (id: number) => `/api/admin/collections/${id}/items`,
        reorderItems: (id: number) => `/api/admin/collections/${id}/items/reorder`,
        item: (id: number, menuItemId: number) =>
          `/api/admin/collections/${id}/items/${menuItemId}`,
      },
      flashEvents: {
        base: '/api/admin/flash-events',
        detail: (id: number) => `/api/admin/flash-events/${id}`,
        items: (id: number) => `/api/admin/flash-events/${id}/items`,
        reorderItems: (id: number) => `/api/admin/flash-events/${id}/items/reorder`,
        item: (id: number, menuItemId: number) =>
          `/api/admin/flash-events/${id}/items/${menuItemId}`,
      },
      shopCoupons: {
        base: '/api/admin/shop-coupons',
        detail: (id: number) => `/api/admin/shop-coupons/${id}`,
      },
      stamps: '/api/admin/stamps',
      socialReactions: {
        base: '/api/admin/social-reactions',
        detail: (id: number) => `/api/admin/social-reactions/${id}`,
      },
      plans: {
        base: '/api/admin/plans',
        detail: (id: number) => `/api/admin/plans/${id}`,
        reorder: '/api/admin/plans/reorder',
      },
      planFeatures: {
        base: '/api/admin/plan-features',
        detail: (id: number) => `/api/admin/plan-features/${id}`,
        reorder: '/api/admin/plan-features/reorder',
        keys: '/api/admin/plan-features/keys',
      },
      subscriptions: {
        base: '/api/admin/subscriptions',
        detail: (id: number) => `/api/admin/subscriptions/${id}`,
        summary: '/api/admin/subscriptions/summary',
        grant: '/api/admin/subscriptions/grant',
        approve: (id: number) => `/api/admin/subscriptions/${id}/approve`,
        reject: (id: number) => `/api/admin/subscriptions/${id}/reject`,
        cancel: (id: number) => `/api/admin/subscriptions/${id}/cancel`,
      },
      platformPaymentAccounts: {
        base: '/api/admin/platform-payment-accounts',
        detail: (id: number) => `/api/admin/platform-payment-accounts/${id}`,
        reorder: '/api/admin/platform-payment-accounts/reorder',
      },
      shopSubCategories: '/api/admin/shop-sub-categories',
      shopSubCategory: (id: number) => `/api/admin/shop-sub-categories/${id}`,
      cuisines: {
        list: '/api/admin/cuisines',
        detail: (id: number) => `/api/admin/cuisines/${id}`,
      },
      shopProfile: {
        create: '/api/admin/shop-profile',
        list: '/api/admin/shop-profile/list',
        reorder: '/api/admin/shop-profile/reorder',
        detail: (id: number) => `/api/admin/shop-profile/${id}`,
        operatingHours: (id: number) =>
          `/api/admin/shop-profile/${id}/operating-hours`,
        printers: (id: number) =>
          `/api/admin/shop-profile/${id}/printers`,
        dailySettlement: (id: number) =>
          `/api/admin/shop-profile/${id}/daily-settlement`,
        changeStatus: (id: number) =>
          `/api/admin/shop-profile/${id}/change-status`,
        assignAdmin: (id: number) =>
          `/api/admin/shop-profile/${id}/assign-admin`,
        updateAdmin: (id: number, adminId: number) =>
          `/api/admin/shop-profile/${id}/assign-admin/${adminId}`,
        importOnboardingExcel: '/api/admin/shop-profile/import/excel',
        importOnboardingJson: '/api/admin/shop-profile/import/json',
        /** Taxonomy lists for onboarding template ReferenceData sample rows */
        onboardingReferenceLists: '/api/admin/shop-profile/import/onboarding-reference-lists',
      },
      shopSubCategoriesByCategory: (categoryId: number) => `/api/admin/shop-categories/${categoryId}/sub-categories`,
      payment: {
        shopFormData: '/api/admin/setup/shop-form-data',
        cuisineTypes: '/api/admin/setup/cuisine-types',
        cuisineTypeDetail: (id: number) => `/api/admin/setup/cuisine-types/${id}`,
        paymentMethods: '/api/admin/payment-methods',
        paymentMethod: (id: number) => `/api/admin/payment-methods/${id}`,
        shopPaymentMethods: '/api/admin/shop-payment-methods',
        shopPaymentMethodsByShop: (shopId: number) => `/api/admin/shop-payment-methods/shop/${shopId}`,
        replaceShopPaymentMethods: (shopId: number) => `/api/admin/shop-payment-methods/${shopId}`,

        shopPaymentTypes: (shopId: number) => `/api/admin/shops/${shopId}/payment-types`,
        shopPaymentType: (shopId: number, id: number) => `/api/admin/shops/${shopId}/payment-types/${id}`,
      },
      cities: {
        list: '/api/admin/cities',
        detail: (id: number) => `/api/admin/cities/${id}`,
      },
      districts: {
        list: '/api/admin/districts',
        detail: (id: number) => `/api/admin/districts/${id}`,
      },
      regions: {
        list: '/api/admin/regions',
        detail: (id: number) => `/api/admin/regions/${id}`,
      },
      visas: {
        base: '/api/admin/visa',
        detail: (id: number) => `/api/admin/visa/${id}`,
        reorder: '/api/admin/visa/reorder',
        aiOptions: '/api/admin/visa/ai-options',
        aiGenerate: '/api/admin/visa/ai-generate',
        seedThailand: '/api/admin/visa/seed-thailand',
      },
      visaCategories: {
        base: '/api/admin/visa/category',
        detail: (id: number) => `/api/admin/visa/category/${id}`,
      },
      places: {
        base: '/api/admin/places',
        detail: (id: number | string) => `/api/admin/places/${id}`,
        reorder: '/api/admin/places/reorder',
      },
      masterMenuSubCategories: {
        list: '/api/admin/master-menu-sub-categories',
        detail: (id: number) => `/api/admin/master-menu-sub-categories/${id}`,
      },
      moderation: {
        reports: '/api/admin/moderation/reports',
        resolveReport: (id: string) => `/api/admin/moderation/reports/${id}/resolve`,
        posts: '/api/admin/lost-found/posts',
        postDetail: (id: string) => `/api/admin/posts/${id}`,
        comments: '/api/admin/posts/comments',
        commentDetail: (id: string) => `/api/admin/posts/comments/${id}`,
        hidePost: (id: string) => `/api/admin/posts/${id}/hide`,
        banUser: (userId: string) => `/api/admin/users/${userId}/ban`,
        userShopReports: {
          list: '/api/admin/reports',
          status: (id: number) => `/api/admin/reports/${id}/status`,
        }
      },
      posts: {
        list: '/api/admin/posts',
        detail: (id: number | string) => `/api/admin/posts/${id}`,
        hide: (id: number | string) => `/api/admin/posts/${id}/hide`,
        unhide: (id: number | string) => `/api/admin/posts/${id}/unhide`,
        comments: '/api/admin/posts/comments',
        commentDetail: (id: number | string) => `/api/admin/posts/comments/${id}`,
      },
      lostFound: {
        posts: '/api/admin/lost-found/posts',
        resolve: (postId: string) => `/api/admin/lost-found/posts/${postId}/resolve`,
        sightings: '/api/admin/lost-found/sightings',
        sightingDetail: (id: string) => `/api/admin/lost-found/sightings/${id}`,
      },
      shopFeedback: {
        list: '/api/admin/shop-feedback',
        detail: (id: number) => `/api/admin/shop-feedback/${id}`,
        read: (id: number) => `/api/admin/shop-feedback/${id}/read`,
      },
      deliveryDrivers: {
        list: '/api/admin/delivery-drivers',
        base: '/api/admin/delivery-drivers',
        detail: (id: number) => `/api/admin/delivery-drivers/${id}`,
      },
      jobPosts: {
        list: '/api/admin/job-posts',
        status: (id: number) => `/api/admin/job-posts/${id}/status`,
        detail: (id: number) => `/api/admin/job-posts/${id}`,
      },
      mydays: {
        list: '/api/admin/mydays',
        detail: (id: number) => `/api/admin/mydays/${id}`,
      },
      telegram: {
        shops: '/api/admin/telegram/shops',
        sendDailyReport: '/api/admin/telegram/send-daily-report',
      },
      reviews: {
        shops: '/api/admin/analytics/reviews',
        shopVisibility: (id: string) => `/api/admin/reviews/shops/${id}/visibility`,
        shopDetail: (id: string) => `/api/admin/reviews/shops/${id}`,
        items: '/api/admin/reviews/items',
        itemVisibility: (id: string) => `/api/admin/reviews/items/${id}/visibility`,
        itemDetail: (id: string) => `/api/admin/reviews/items/${id}`,
        photos: {
          shops: (photoId: number) => `/api/admin/reviews/photos/shop/${photoId}`,
          items: (photoId: number) => `/api/admin/reviews/photos/item/${photoId}`,
        }
      },
      orders: {
        list: '/api/admin/orders',
        detail: (id: string) => `/api/admin/orders/${id}`,
        active: '/api/admin/orders/active',
        health: '/api/admin/orders/health',
        history: (id: string) => `/api/admin/orders/${id}/history`,
        status: (id: string) => `/api/admin/orders/${id}/status`,
        dispatchLalamove: (id: string) => `/api/admin/orders/${id}/dispatch-lalamove`,
        chat: (id: string | number) => `/api/admin/orders/${id}/chat`,
        chatMessages: (id: string | number) => `/api/admin/orders/${id}/chat/messages`,
      },
      menu: {
        categories: '/api/admin/menu-categories',
        categoryDetail: (id: number) => `/api/admin/menu-categories/${id}`,
        categoryReorder: '/api/admin/menu-categories/reorder',
        shopCategories: (shopId: number) => `/api/admin/menu-categories/shop/${shopId}`,
        items: '/api/admin/items',
        itemDetail: (id: number) => `/api/admin/items/${id}`,
        itemTags: {
          base: '/api/admin/item-tags',
          detail: (id: number) => `/api/admin/item-tags/${id}`,
          reorder: '/api/admin/item-tags/reorder',
        },
        masterMenuCategories: {
          base: '/api/admin/master-menu-categories',
          detail: (id: number) => `/api/admin/master-menu-categories/${id}`,
          reorder: '/api/admin/master-menu-categories/reorder',
        },
        itemActions: {
          recommended: (id: number) => `/api/admin/items/${id}/recommended`,
          availability: (id: number) => `/api/admin/items/${id}/availability`,
          hotDeal: (id: number) => `/api/admin/items/${id}/hot-deal`,
        },
        approvals: {
          list: '/api/admin/menu/approvals',
          detail: (id: number) => `/api/admin/menu/approvals/${id}`,
          approve: (id: number) => `/api/admin/menu/approvals/${id}/approve`,
          reject: (id: number) => `/api/admin/menu/approvals/${id}/reject`,
          payments: {
            list: '/api/admin/menu/approvals/payments',
            detail: (id: number) => `/api/admin/menu/approvals/payments/${id}`,
            approve: (id: number) => `/api/admin/menu/approvals/payments/${id}/approve`,
            reject: (id: number) => `/api/admin/menu/approvals/payments/${id}/reject`,
          },
          categories: {
            list: '/api/admin/menu/approvals/categories',
            detail: (id: number) => `/api/admin/menu/approvals/categories/${id}`,
            approve: (id: number) => `/api/admin/menu/approvals/categories/${id}/approve`,
            reject: (id: number) => `/api/admin/menu/approvals/categories/${id}/reject`,
          }
        }
      },
      announcements: {
        create: '/api/admin/announcements',
        broadcastUsers: '/api/admin/announcements/broadcast/users',
        broadcastShops: '/api/admin/announcements/broadcast/shops',
        notifyUser: (id: string | number) => `/api/admin/announcements/notify/users/${id}`,
        notifyShop: (id: string | number) => `/api/admin/announcements/notify/shop/${id}`,
        history: '/api/admin/announcements/broadcast/history',
      },
      broadcasts: {
        base: '/api/admin/announcements',
        detail: (id: string | number) => `/api/admin/announcements/${id}`,
      },
      marketing: {
        promotions: {
          base: '/api/admin/promotions',
          detail: (id: string | number) => `/api/admin/promotions/${id}`,
        },
        banners: {
          base: '/api/admin/banners',
          detail: (id: string | number) => `/api/admin/banners/${id}`,
          reorder: '/api/admin/banners/reorder',
        },
        backgroundThemes: {
          base: '/api/admin/background-themes',
          detail: (id: string | number) => `/api/admin/background-themes/${id}`,
          reorder: '/api/admin/background-themes/reorder',
        },
        homeDiscountSections: {
          base: '/api/admin/home-discount-sections',
          detail: (id: string | number) => `/api/admin/home-discount-sections/${id}`,
        },
        featuredShops: '/api/admin/marketing/featured-shops',
        shopActions: {
          boost: (shopId: string) => `/api/admin/marketing/shops/${shopId}/boost`,
          featured: (shopId: string) => `/api/admin/marketing/shops/${shopId}/featured`,
        },
        referrals: {
            config: '/api/admin/referral/config',
            codes: '/api/admin/referral/codes',
            codeStatus: (id: number | string) => `/api/admin/referral/codes/${id}/status`,
            codeDetail: (id: number | string) => `/api/admin/referral/codes/${id}`,
            reward: (id: number | string) => `/api/admin/referral/codes/${id}/reward`,
            redemptions: '/api/admin/referral/redemptions',
            applyToAll: (couponId: number | string) => `/api/admin/referral/coupons/${couponId}/apply-to-all`,
        },
        coupons: {
            base: '/api/admin/shop-coupons',
            applyToAll: (id: number | string) => `/api/admin/shop-coupons/${id}/apply-to-all-users`,
        }
      },
      dashboard: {
        cards: '/api/admin/dashboard/cards',
      },
      analytics: {
        dashboard: '/api/admin/dashboard/stats',
        revenue: '/api/admin/analytics/revenue',
        orders: '/api/admin/analytics/orders',
        ordersCancellationRate: '/api/admin/analytics/orders/cancellation-rate',
        ordersCancellationDiagnostic: '/api/admin/analytics/orders/cancellation-diagnostic',
        sessions: '/api/admin/analytics/sessions',
        locations: '/api/admin/analytics/locations',
        reviews: '/api/admin/analytics/reviews',
        popularShops: '/api/admin/analytics/shops/popular',
        shopRevenue: (shopId: number) => `/api/admin/analytics/shops/${shopId}/revenue`,
        shopOrders: (shopId: number) => `/api/admin/analytics/shops/${shopId}/orders`,
        categories: '/api/admin/analytics/categories',
        feed: '/api/admin/analytics/feed',
        feedSections: (type: string) => `/api/admin/analytics/feed/sections/${type}`,
        usersGrowth: '/api/admin/analytics/users/growth',
        features: '/api/admin/analytics/features',
        deviceStats: '/api/admin/analytics/devices',
        deviceDetail: (deviceId: string) => `/api/admin/analytics/device/${deviceId}`,
        activeUsers: '/api/admin/analytics/active-users',
        activeUsersSummary: '/api/admin/analytics/active-users/summary',
        activeUsersDay: '/api/admin/analytics/active-users/day',
        userRegistrationStats: '/api/admin/analytics/users/registration-stats',
        dashboardSummary: '/api/admin/analytics/dashboard-summary',
        reports: {
          operations: '/api/admin/analytics/reports/operations',
          hours: '/api/admin/analytics/reports/hours',
          shops: '/api/admin/analytics/reports/shops',
          cancellations: '/api/admin/analytics/reports/cancellations',
          cancellationLosses: '/api/admin/analytics/reports/cancellation-losses',
          shopResult: (shopId: number) => `/api/admin/analytics/reports/shops/${shopId}/result`,
          money: '/api/admin/analytics/reports/money',
          menus: '/api/admin/analytics/reports/menus',
          promotions: '/api/admin/analytics/reports/promotions',
          reviews: '/api/admin/analytics/reports/reviews',
          customers: '/api/admin/analytics/reports/customers',
          customerOrders: (userId: number) => `/api/admin/analytics/reports/customers/${userId}/orders`,
        },
      },
      system: {
        latency: '/api/admin/system/latency',
        orderTimeouts: {
          base: '/api/admin/order-timeouts',
          status: (status: string) => `/api/admin/order-timeouts/${status}`,
          init: '/api/admin/order-timeouts/init',
        },
        freeDelivery: {
          config: '/api/admin/free-delivery/config',
        },
        deliveryRange: '/api/admin/delivery-range',
        platformFeesTips: '/api/admin/platform-fees-tips',
        nearbyRadius: '/api/admin/nearby-radius',
        configs: {
          base: '/api/admin/configs',
          key: (key: string) => `/api/admin/configs/${key}`,
          init: '/api/admin/configs/init',
        },
        appContent: {
          base: '/api/admin/app-content',
          key: (key: string) => `/api/admin/app-content/${key}`,
          publish: (key: string) => `/api/admin/app-content/${key}/publish`,
          detail: (id: number | string) => `/api/admin/app-content/${id}`,
        },
        appVersions: {
          base: '/api/admin/app-version',
          platform: (platform: string) => `/api/admin/app-version/${platform}`,
        },
        languagePolicy: '/api/admin/app/language-policy',
        twilio: {
          config: '/api/admin/twilio/config',
        },
        appManagement: {
          onboarding: '/api/admin/app-management/onboarding',
          onboardingDetail: (id: number) => `/api/admin/app-management/onboarding/${id}`,
          featureFlags: '/api/admin/app-management/flags',
          featureFlagDetail: (id: number) => `/api/admin/app-management/flags/${id}`,
        },
        databaseBackup: {
          base: '/api/admin/database-backup',
          create: '/api/admin/database-backup/create',
          download: (filename: string) => `/api/admin/database-backup/${encodeURIComponent(filename)}/download`,
          delete: (filename: string) => `/api/admin/database-backup/${encodeURIComponent(filename)}`,
        },
      },
      users: {
        list: '/api/admin/users',
        detail: (id: string | number) => `/api/admin/users/${id}`,
        status: (id: string | number) => `/api/admin/users/${id}/status`,
        role: (id: string | number) => `/api/admin/users/${id}/role`,
        orders: (id: string | number) => `/api/admin/users/${id}/orders`,
        activity: (id: string | number) => `/api/admin/users/${id}/activity`,
        lookup: '/api/admin/users/lookup',
        shopOwners: '/api/admin/users/shop-owners',
      },
      manageUsers: {
        list: '/api/admin/manage-users',
        detail: (accountType: string, id: string | number) =>
          `/api/admin/manage-users/${accountType}/${id}`,
        roles: '/api/admin/manage-users/roles',
      },
      user: {
        profile: '/api/admin/profile',
      },
      search: '/api/admin/search',
    },
    shops: {
      list: '/api/admin/shop-profile',
      detail: (id: number) => `/api/admin/shops/${id}`,
      status: (id: number) => `/api/admin/shops/${id}/status`,
      verify: (id: number) => `/api/admin/shops/${id}/verify`,
      reject: (id: number) => `/api/admin/shops/${id}/reject`,
      pending: '/api/admin/shops/pending-vetting',
      lookup: '/api/admin/shops/lookup',
      photos: (id: number) => `/api/admin/shops/${id}/photos`,
      photoDetail: (id: number, photoId: number) => `/api/admin/shops/${id}/photos/${photoId}`,
      operatingHours: (id: number) => `/api/admin/shops/${id}/operating-hours`,
      paymentMethods: (id: number) => `/api/admin/shops/${id}/payment-methods`,
      categories: {
        shopCategories: (shopId: number) => `/api/admin/menu-categories/shop/${shopId}`,
        detail: (id: number) => `/api/admin/menu-categories/${id}`,
        form: '/api/admin/setup/shop-form-data',
      },
      profile: {
        base: '/api/admin/shops/profile',
        status: '/api/admin/shops/profile/status',
        operatingHours: '/api/admin/shops/profile/operating-hours',
      },
    },
    user: {
      profile: '/api/admin/profile',
    },
    superAdminNotifications: {
      list: '/api/super-admin/notifications',
      unreadCount: '/api/super-admin/notifications/unread-count',
      readAll: '/api/super-admin/notifications/read-all',
      read: (id: number) => `/api/super-admin/notifications/${id}/read`,
      remove: (id: number) => `/api/super-admin/notifications/${id}`,
    },
  },
  websocket: {
    endpoint: '/ws',
    topics: {
      stats: '/topic/admin/stats',
      reports: '/topic/admin/reports',
      shopRequests: '/topic/admin/shop-requests',
      newOrders: '/topic/admin/new-orders',
      orderUpdates: '/topic/admin/order-updates',
      // Escalations: orders a shop didn't respond to within the SLA window.
      // Backend broadcasts here (myshop_demo_api ShopEventsGateway).
      superAdminNotifications: '/topic/superadmin/escalations',
      // Live order board: every new order / status change across all shops is
      // mirrored here for SuperAdmins (myshop_demo_api OrderEventsPublisher).
      superAdminOrders: '/topic/superadmin/orders',
    },
  },
  storage: {
    tokenKey: 'auth_token',
    refreshTokenKey: 'refresh_token',
    userKey: 'user_data',
  },
} as const;
