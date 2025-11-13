<template>
  <div class="client-layout">
    <header class="header">
      <div class="container">
        <h1 class="logo">个人博客系统</h1>
        <div class="search-box">
          <input 
            type="text" 
            placeholder="输入搜索关键词"
            class="search-input"
            v-model="searchKeyword"
            @keyup.enter="handleSearch"
          >
          <button class="search-btn" @click="handleSearch">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 21L16.514 16.506L21 21ZM19 10.5C19 15.194 15.194 19 10.5 19C5.806 19 2 15.194 2 10.5C2 5.806 5.806 2 10.5 2C15.194 2 19 5.806 19 10.5Z" 
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
        <nav class="nav">
          <router-link to="/client/home" class="nav-link">首页</router-link>
          <router-link to="/client/category" class="nav-link">分类</router-link>
          <router-link to="/client/articles" class="nav-link">文章</router-link>
          <router-link to="/client/about" class="nav-link">关于</router-link>
        </nav>
      </div>
    </header>
    
    <main class="main">
      <router-view />
    </main>
    
    <footer class="footer">
      <div class="container">
        <p>&copy; 我的博客  jinlin selfBlog</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const searchKeyword = ref('')

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    // 跳转到搜索结果页面，传递搜索关键词
    router.push({
      path: '/client/search',
      query: {
        keyword: searchKeyword.value.trim()
      }
    })
    // 清空搜索框
    searchKeyword.value = ''
  }
}
</script>

<style scoped>
.client-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: #fff;
  border-bottom: 1px solid #eaeaea;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
  display: flex;
  align-items: center;
  justify-content: space-around;
}

.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #333;
}

.search-box {
  display: flex;
  align-items: center;
  position: relative;
}

.search-input {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  width: 300px;
  padding-right: 40px;
  transition: border-color 0.3s;
}

.search-input:focus {
  outline: none;
  border-color: #4774B6;
}

.search-btn {
  position: absolute;
  right: 8px;
  background: none;
  border: none;
  cursor: pointer;
  color: #666;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.3s;
}

.search-btn:hover {
  color: #4774B6;
  background: #f0f0f0;
}

.nav {
  display: flex;
  gap: 2rem;
}

.nav-link {
  color: #666;
  text-decoration: none;
  padding: 1.5rem 1.5rem;
  border-radius: 4px;
  transition: all 0.3s;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: white;
  background: #4774B6;
}

.main {
  flex: 1;
  background: #f5f5f5;
}

.footer {
  background: #fff;
  border-top: 1px solid #eaeaea;
  padding: 1rem 0;
  text-align: center;
  color: #666;
}
</style>