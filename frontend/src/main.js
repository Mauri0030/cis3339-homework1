import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import StudentsView from './views/StudentsView.vue'
import CoursesView from './views/CoursesView.vue'
import EnrollmentsView from './views/EnrollmentsView.vue'
import './styles.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/students' },
    { path: '/students', component: StudentsView, meta: { title: 'Students' } },
    { path: '/courses', component: CoursesView, meta: { title: 'Courses' } },
    { path: '/enrollments', component: EnrollmentsView, meta: { title: 'Enrollments' } },
  ],
})

router.afterEach((to) => {
  document.title = `${to.meta.title} | Student Management`
})

createApp(App).use(createPinia()).use(router).mount('#app')
