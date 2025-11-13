import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  // 前台路由
  {
    path: '/client',
    component: () => import('@/layouts/ClientLayout.vue'),
    redirect: '/client/home',  // 修正为小写，与子路由path一致
    children: [
      { 
        path: 'home', 
        name: 'Home', 
        component: () => import('@/pages/client/Home.vue') 
      },
      { 
        path: 'category', 
        name: 'Category', 
        component: () => import('@/pages/client/Category.vue') 
      },
      { 
        path: 'articles', 
        name: 'Articles', 
        component: () => import('@/pages/client/Articles.vue') 
      },
      { 
        path: 'article/:id', 
        name: 'ArticleDetail', 
        component: () => import('@/pages/client/ArticleDetail.vue') ,
        props: true
      },
      { 
        path: 'about', 
        name: 'About', 
        component: () => import('@/pages/client/About.vue') 
      },
      {
        path: 'search',
        name: 'SearchResults',
        component: () => import('@/pages/client/SearchResults.vue'),
        meta: { title: '搜索结果' }
      }
    ]
  },
  
  // 后台路由
  { 
    path: '/admin/login', 
    name: 'AdminLogin', 
    component: () => import('@/pages/admin/Login.vue')
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    meta: { requiresAuth: true },
    children: [
      { 
        path: 'dashboard',  
        name: 'AdminDashboard',  
        component: () => import('@/pages/admin/Dashboard.vue')
      },
      { 
        path: 'articles',   
        name: 'AdminArticleList',
        component: () => import('@/pages/admin/ArticleList.vue')
      },
      { 
        path: 'write', 
        name: 'AdminArticleWrite', 
        component: () => import('@/pages/admin/ArticleWrite.vue')
      },
      { 
        path: 'article/edit/:id?', 
        name: 'AdminArticleEdit', 
        component: () => import('@/pages/admin/ArticleWrite.vue'), 
        props: true 
      },
      { 
        path: 'categories', 
        name: 'AdminCategory',   
        component: () => import('@/pages/admin/Category.vue')
      },
      { 
        path: 'users',      
        name: 'AdminUser',       
        component: () => import('@/pages/admin/User.vue')
      },
      { 
        path: 'settings',   
        name: 'AdminSettings',   
        component: () => import('@/pages/admin/Settings.vue')
      }
    ]
  },
  
  // 根路径重定向到前台
  { 
    path: '/', 
    redirect: '/client/home' 
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  
  // 只对后台路由进行权限验证
  if (to.path.startsWith('/admin') && to.meta.requiresAuth && !token) {
    next({ name: 'AdminLogin' })
  } else if (to.name === 'AdminLogin' && token) {
    next({ name: 'AdminDashboard' })
  } else {
    next()
  }
})

export default router