import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import NotesBoard from './views/NotesBoard.vue';
import AuthPage from './views/AuthPage.vue';

const routes: RouteRecordRaw[] = [
  { path: '/auth', name: 'auth', component: AuthPage },
  { path: '/', name: 'board', component: NotesBoard }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;

