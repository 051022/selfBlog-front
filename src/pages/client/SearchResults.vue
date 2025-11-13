<template>
  <div class="search-results">
    <div class="container">
      <!-- 搜索头部 -->
      <div class="search-header">
        <h2 class="search-title">
          搜索结果
          <span v-if="keyword">关键词: "{{ keyword }}"</span>
        </h2>
        <p class="search-summary" v-if="articles.length > 0">
          共找到 {{ total }} 篇相关文章
        </p>
        <p class="search-summary" v-else-if="loading">
          搜索中...
        </p>
        <p class="search-summary" v-else>
          没有找到相关文章
        </p>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading">
        <div class="loading-spinner"></div>
        <p>正在搜索...</p>
      </div>

      <!-- 搜索结果列表 -->
      <div v-else-if="articles.length > 0" class="articles-list">
        <div 
          v-for="article in articles" 
          :key="article.articleId" 
          class="article-card"
          @click="goToArticleDetail(article.articleId)"
        >
          <div class="article-cover" v-if="article.cover">
            <img :src="article.cover" :alt="article.title" />
          </div>
          <div class="article-content">
            <h3 class="article-title">{{ article.title }}</h3>
            <p class="article-description">{{ article.description || (article.content ? article.content.substring(0, 100) + '...' : '') }}</p>
            <div class="article-meta">
              <span class="category">{{ article.categoryName || '未分类' }}</span>
              <span class="author">{{ article.userName || '匿名' }}</span>
              <span class="time">{{ formatTime(article.postTime) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 无结果 -->
      <div v-else class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>没有找到相关文章</h3>
        <p>请尝试其他关键词或检查拼写</p>
        <button @click="router.push('/client/articles')" class="btn-primary">
          浏览所有文章
        </button>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination">
        <button 
          :disabled="currentPage === 1" 
          @click="changePage(currentPage - 1)"
          class="pagination-btn"
        >
          上一页
        </button>
        <span class="pagination-info">
          第 {{ currentPage }} 页 / 共 {{ totalPages }} 页
        </span>
        <button 
          :disabled="currentPage >= totalPages" 
          @click="changePage(currentPage + 1)"
          class="pagination-btn"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'

const route = useRoute()
const router = useRouter()

// 响应式数据
const keyword = ref('')
const articles = ref([])
const loading = ref(false)
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

// 计算属性
const totalPages = computed(() => {
  return Math.ceil(total.value / pageSize.value)
})

// 搜索文章函数 - 先定义
const searchArticles = async () => {
  if (!keyword.value.trim()) return
  
  loading.value = true
  try {
    const response = await axios.get('/api/articles/search/page', {
      params: {
        keyword: keyword.value,
        page: currentPage.value,
        pageSize: pageSize.value
      }
    })
    
    if (response.data.success) {
      articles.value = response.data.data || []
      total.value = response.data.total || 0
    } else {
      console.error('搜索失败:', response.data.message)
      alert(response.data.message || '搜索失败')
    }
  } catch (error) {
    console.error('搜索错误:', error)
    alert('搜索失败，请重试')
  } finally {
    loading.value = false
  }
}

// 切换页面
const changePage = (page) => {
  if (page < 1 || page > totalPages.value) return
  
  router.push({
    path: '/client/search',
    query: {
      keyword: keyword.value,
      page: page
    }
  })
}

// 跳转到文章详情
const goToArticleDetail = (articleId) => {
  router.push(`/client/article/${articleId}`)
}

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return ''
  const date = new Date(timeString)
  return date.toLocaleDateString('zh-CN')
}

// 在组件挂载时执行一次搜索
onMounted(() => {
  if (route.query.keyword) {
    keyword.value = route.query.keyword
    currentPage.value = parseInt(route.query.page) || 1
    searchArticles()
  }
})

// 监听路由变化
watch(
  () => route.query,
  (newQuery) => {
    keyword.value = newQuery.keyword || ''
    currentPage.value = parseInt(newQuery.page) || 1
    if (keyword.value) {
      searchArticles()
    }
  }
)
</script>

<style scoped>
.search-results {
  padding: 2rem 0;
  min-height: 60vh;
}

.container {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 1rem;
}

.search-header {
  text-align: center;
  margin-bottom: 2rem;
}

.search-title {
  font-size: 1.8rem;
  color: #333;
  margin-bottom: 0.5rem;
}

.search-title span {
  color: #4774B6;
  font-size: 1.2rem;
}

.search-summary {
  color: #666;
  font-size: 1rem;
}

.loading {
  text-align: center;
  padding: 3rem;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #4774B6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.articles-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.article-card {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  gap: 1rem;
}

.article-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.article-cover {
  flex-shrink: 0;
  width: 120px;
  height: 80px;
  border-radius: 4px;
  overflow: hidden;
}

.article-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.article-content {
  flex: 1;
}

.article-title {
  font-size: 1.2rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 0.5rem;
  line-height: 1.4;
}

.article-description {
  color: #666;
  line-height: 1.6;
  margin-bottom: 1rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.9rem;
  color: #999;
}

.article-meta span {
  padding: 0.2rem 0.5rem;
  background: #f5f5f5;
  border-radius: 4px;
}

.no-results {
  text-align: center;
  padding: 3rem;
}

.no-results-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.no-results h3 {
  color: #666;
  margin-bottom: 0.5rem;
}

.no-results p {
  color: #999;
  margin-bottom: 1.5rem;
}

.btn-primary {
  background: #4774B6;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s;
}

.btn-primary:hover {
  background: #3a5f9a;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid #eee;
}

.pagination-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}

.pagination-btn:hover:not(:disabled) {
  background: #4774B6;
  color: white;
  border-color: #4774B6;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  color: #666;
}
</style>