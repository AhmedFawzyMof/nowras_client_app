import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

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
    { path: '/booking/review', name: 'review', component: () => import('../views/ReviewView.vue'), meta: { hideTabbar: true } },
    { path: '/booking/payment', name: 'payment', component: () => import('../views/PaymentView.vue'), meta: { hideTabbar: true } },
    { path: '/booking/success', name: 'success', component: () => import('../views/SuccessView.vue'), meta: { hideTabbar: true } },
    { path: '/tickets', name: 'tickets', component: () => import('../views/TicketsView.vue') },
    { path: '/offers', name: 'offers', component: () => import('../views/OffersView.vue') },
    { path: '/stations', name: 'stations', component: () => import('../views/StationsView.vue') },
    { path: '/wallet', name: 'wallet', component: () => import('../views/WalletView.vue') },
    { path: '/parcels', name: 'parcels', component: () => import('../views/ParcelsView.vue'), meta: { hideTabbar: true } },
    { path: '/profile', name: 'profile', component: () => import('../views/ProfileView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

const SEEN_KEY = 'nowrasbus.onboardingSeen'
const SPLASH_KEY = 'nowrasbus.splashShown'

router.beforeEach((to) => {
  const onboarded = localStorage.getItem(SEEN_KEY) === '1'
  const splashShown = sessionStorage.getItem(SPLASH_KEY) === '1'
  if (to.name !== 'splash' && !splashShown && to.path !== '/login') {
    sessionStorage.setItem(SPLASH_KEY, '1')
    return { name: 'splash', query: { next: to.fullPath } }
  }
  if (!onboarded && to.path !== '/' && to.name !== 'onboarding' && to.name !== 'login' && to.name !== 'splash') {
    // let tab screens render; onboarding only intercepts first home entry handled by SplashView
    return true
  }
  return true
})

export default router
