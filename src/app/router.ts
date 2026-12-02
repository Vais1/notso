import { createRouter, createWebHistory } from 'vue-router'

const NotesPage = () => import('@/pages/NotesPage.vue')

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'notes', component: NotesPage },
    { path: '/notes/:id', name: 'note', component: NotesPage },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue') },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? false,
})
