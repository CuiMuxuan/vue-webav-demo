import { createRouter, createWebHistory } from 'vue-router';
import { demoItems } from '../data/demo-items';

const demoRoutes = demoItems.map((item) => ({
  path: item.path,
  name: item.id,
  component: item.component,
  meta: { title: item.title },
}));

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/demo/index',
    },
    ...demoRoutes,
    {
      path: '/:pathMatch(.*)*',
      redirect: '/demo/index',
    },
  ],
});

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = `${to.meta.title} - Vue WebAV Demo`;
  }
});

export default router;

