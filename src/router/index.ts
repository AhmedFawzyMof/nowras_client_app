import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '@/stores/auth'

// Hash history keeps deep links working inside the Capacitor WebView
// (served from https://localhost) as well as on plain static web hosting.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/splash', name: 'splash', component: () => import('../views/SplashView.vue'), meta: { hideTabbar: true } },
    { path: '/onboarding', name: 'onboarding', component: () => import('../views/OnboardingView.vue'), meta: { hideTabbar: true } },
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { hideTabbar: true } },
    { path: '/', name: 'home', component: HomeView },
    { path: '/trips', name: 'trips', component: () => import('../views/TripsView.vue'), meta: { hideTabbar: true } },
    { path: '/booking/seats', name: 'seats', component: () => import('../views/SeatsView.vue'), meta: { hideTabbar: true } },
    { path: '/booking/review', name: 'review', component: () => import('../views/ReviewView.vue'), meta: { hideTabbar: true, requiresAuth: true } },
    { path: '/booking/payment', name: 'payment', component: () => import('../views/PaymentView.vue'), meta: { hideTabbar: true, requiresAuth: true } },
    { path: '/booking/success', name: 'success', component: () => import('../views/SuccessView.vue'), meta: { hideTabbar: true, requiresAuth: true } },
    { path: '/tickets', name: 'tickets', component: () => import('../views/TicketsView.vue'), meta: { requiresAuth: true } },
    { path: '/offers', name: 'offers', component: () => import('../views/OffersView.vue') },
    { path: '/stations', name: 'stations', component: () => import('../views/StationsView.vue') },
    { path: '/wallet', name: 'wallet', component: () => import('../views/WalletView.vue'), meta: { requiresAuth: true } },
    { path: '/parcels', name: 'parcels', component: () => import('../views/ParcelsView.vue'), meta: { hideTabbar: true } },
    { path: '/profile', name: 'profile', component: () => import('../views/ProfileView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Splash shows on every fresh app load (module flag resets on reload),
// then onboarding always follows it. In-app navigations skip both after that.
let splashShownThisLoad = false

router.beforeEach(async (to) => {
  if (to.name === 'splash') {
    splashShownThisLoad = true
    return true
  }
  if (!splashShownThisLoad) {
    splashShownThisLoad = true
    return { name: 'splash' }
  }
  const auth = useAuthStore()
  if (auth.status === 'unknown') await auth.hydrate()
  if (to.meta.requiresAuth && !auth.signedIn) {
    return { name: 'login', query: { next: to.fullPath } }
  }
  if (to.name === 'login' && auth.signedIn) {
    return { name: 'home' }
  }
  return true
})

export default router
