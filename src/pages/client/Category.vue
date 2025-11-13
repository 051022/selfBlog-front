<template>
  <div class="category-page">
    <div class="container">
      <!-- 左侧分类tab栏 -->
      <div class="left-tabs">
        <div class="tabs-container">
          <div 
            v-for="category in categories" 
            :key="category.categoryId" 
            class="tab-item"
            :class="{ active: activeCategoryId === category.categoryId }"
            @click="switchCategory(category.categoryId)"
          >
            <div class="tab-content">
              <h3>{{ category.name }}</h3>
              <p>{{ category.description }}</p>
              <span class="article-count">{{ category.articleNum }} 篇文章</span>
            </div>
            <div class="tab-indicator"></div>
          </div>
          
          <!-- 加载状态 -->
          <div v-if="loadingCategories" class="loading-state">
            <div class="loading-spinner"></div>
            <p>加载分类中...</p>
          </div>
          
          <!-- 错误状态 -->
          <div v-if="categoriesError" class="error-state">
            <p>加载分类失败</p>
            <button @click="fetchCategories" class="retry-btn">重试</button>
          </div>
          
          <!-- 空状态 -->
          <div v-if="!loadingCategories && categories.length === 0" class="empty-state">
            <p>暂无分类</p>
          </div>
        </div>
      </div>

      <!-- 右侧内容区域 -->
      <div class="right-content">
        <!-- 当前分类信息 -->
        <div class="category-info" v-if="activeCategory">
          <h1 class="category-title">{{ activeCategory.name }}</h1>
          <p class="category-description">{{ activeCategory.description }}</p>
          <div class="category-meta">
            <span class="meta-item">
              <span class="meta-icon">📚</span>
              {{ activeCategory.articleNum }} 篇文章
            </span>
           
          </div>
        </div>

        <!-- 文章列表 -->
        <div class="articles-section">
          <div class="articles-header">
            <h3 class="title">文章列表</h3>
          </div>
          
          <div class="articles-list">
            <article 
              v-for="article in articles" 
              :key="article.articleId" 
              class="article-card"
              @click="viewArticle(article)"
            >
              <div class="article-main">
                <h3 class="article-title">{{ article.title }}</h3>
                <p class="article-excerpt">
                  {{ article.summary || truncateContent(article.content, 120) }}
                </p>
                <div class="article-meta">
                  <span class="article-date">{{ formatDate(article.postTime) }}</span>
                </div>
              </div>
              <div class="article-thumbnail" v-if="article.thumbnail">
                <img :src="article.thumbnail" :alt="article.title">
              </div>
            </article>
            
            <!-- 加载状态 -->
            <div v-if="loadingArticles" class="loading-state">
              <div class="loading-spinner"></div>
              <p>加载文章中...</p>
            </div>
            
            <!-- 错误状态 -->
            <div v-if="articlesError" class="error-state">
              <p>加载文章失败</p>
              <button @click="fetchArticlesByCategory" class="retry-btn">重试</button>
            </div>
            
            <!-- 空状态 -->
            <div v-if="!loadingArticles && articles.length === 0 && activeCategoryId" class="empty-state">
              <p>该分类下暂无文章</p>
              <button class="back-home-btn" @click="$router.push('/')">返回首页</button>
            </div>
          </div>
          
          <!-- 分页 -->
          <div v-if="totalPages > 1" class="pagination">
            <button 
              class="pagination-btn" 
              :disabled="currentPage === 1"
              @click="changePage(currentPage - 1)"
            >
              上一页
            </button>
            
            <span class="pagination-info">
              第 {{ currentPage }} 页，共 {{ totalPages }} 页
            </span>
            
            <button 
              class="pagination-btn" 
              :disabled="currentPage === totalPages"
              @click="changePage(currentPage + 1)"
            >
              下一页
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

// 响应式数据
const categories = ref([])
const articles = ref([])
const activeCategoryId = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const totalArticles = ref(0)
const loadingCategories = ref(false)
const loadingArticles = ref(false)
const categoriesError = ref(false)
const articlesError = ref(false)

// 计算属性
const activeCategory = computed(() => {
  return categories.value.find(category => category.categoryId === activeCategoryId.value)
})

const totalPages = computed(() => {
  return Math.ceil(totalArticles.value / pageSize.value)
})

// 方法
const fetchCategories = async () => {
  loadingCategories.value = true
  categoriesError.value = false
  try {
    const response = await axios.get('/api/categories')
    categories.value = response.data.data
    
    // 默认选中第一个分类并获取其文章
    if (categories.value.length > 0 && !activeCategoryId.value) {
      activeCategoryId.value = categories.value[0].categoryId
    }
  } catch (error) {
    console.error('获取分类失败:', error)
    categoriesError.value = true
  } finally {
    loadingCategories.value = false
  }
}

// 获取分类下的文章列表
const fetchArticlesByCategory = async () => {
  if (!activeCategoryId.value) return
  
  loadingArticles.value = true
  articlesError.value = false
  try {
    const response = await axios.get(`/api/articles/category/${activeCategoryId.value}`, {
      params: {
        page: currentPage.value,
        size: pageSize.value
      }
    })
    
    
    if (response.data && response.data.data) {
      const data = response.data.data
      
      // 根据实际API返回结构调整
      if (data.items) {
        // 分页格式: { items: [], total: 100 }
        articles.value = data.items
        totalArticles.value = data.total
      } else if (Array.isArray(data)) {
        // 数组格式: []
        articles.value = data
        totalArticles.value = data.length
      } else {
        // 其他格式
        articles.value = []
        totalArticles.value = 0
      }
    } else {
      console.error('文章数据格式错误')
      articles.value = []
      totalArticles.value = 0
    }
  } catch (error) {
    console.error('获取文章失败:', error)
    articlesError.value = true
    articles.value = []
    totalArticles.value = 0
  } finally {
    loadingArticles.value = false
  }
}

const switchCategory = (categoryId) => {
  activeCategoryId.value = categoryId
  currentPage.value = 1
}

const changePage = (page) => {
  currentPage.value = page
  // 滚动到顶部
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const viewArticle = (article) => {
  if (!article.articleId) {
    console.error('❌ 文章ID为空，无法跳转')
    return
  }
  
  router.push(`/client/article/${article.articleId}`)
}

const formatDate = (dateString) => {
  if (!dateString) return '未知'
  const date = new Date(dateString)
  return date.toISOString().split('T')[0]
}

const truncateContent = (content, length) => {
  if (!content) return ''
  return content.length > length ? content.substring(0, length) + '...' : content
}

// 监听分类切换和分页变化
watch([activeCategoryId, currentPage], () => {
  if (activeCategoryId.value) {
    fetchArticlesByCategory()
  }
})

// 组件挂载时获取数据
onMounted(() => {
  fetchCategories()
})
</script>

<style scoped>
/* 样式保持不变 */
.category-page {
  padding: 2rem 0;
  background: #fff;
  min-height: calc(100vh - 120px);
}

.container {
  max-width: 80%;
  margin: 0 auto;
  padding: 0 1rem;
  display: grid;
  grid-template-columns: 350px 1fr;
  gap: 2rem;
  align-items: start;
}

/* 左侧tab栏样式 */
.left-tabs {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  position: sticky;
  top: 2rem;
}

.tabs-container {
  max-height: calc(100vh - 200px);
  overflow-y: auto;
}

.tab-item {
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
}

.tab-item:hover {
  background: #f9f9f9;
}

.tab-item.active {
  background: #f0f7ff;
  border-left: 3px solid #4774B6;
}

.tab-content h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 0.5rem;
}

.tab-content p {
  font-size: 0.9rem;
  color: #666;
  line-height: 1.4;
  margin-bottom: 0.5rem;
}

.article-count {
  font-size: 0.8rem;
  color: #999;
}

.tab-indicator {
  position: absolute;
  right: 1rem;
  top: 50%;
  transform: translateY(-50%);
  width: 8px;
  height: 8px;
  background: #4774B6;
  border-radius: 50%;
  opacity: 0;
  transition: opacity 0.3s;
}

.tab-item.active .tab-indicator {
  opacity: 1;
}

/* 右侧内容区域样式 */
.right-content {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.category-info {
  padding: 2rem;
  background: linear-gradient(135deg, #f0f7ff 0%, #e1eeff 100%);
  border-bottom: 1px solid #eaeaea;
}

.category-title {
  font-size: 1.8rem;
  font-weight: 700;
  color: #0C5894;
  margin-bottom: 0.5rem;
}

.category-description {
  font-size: 1rem;
  color: #555;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.category-meta {
  display: flex;
  gap: 1.5rem;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  color: #666;
}

.meta-icon {
  font-size: 1rem;
}

/* 文章区域样式 */
.articles-section {
  padding: 1.5rem 2rem;
}

.articles-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.articles-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.article-card {
  display: flex;
  background: #fff;
  border: 1px solid #eaeaea;
  border-radius: 8px;
  padding: 1.5rem;
  cursor: pointer;
  transition: all 0.3s ease;
  gap: 1.5rem;
}

.article-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: #1890ff;
}

.article-main {
  flex: 1;
}

.article-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 0.75rem;
  line-height: 1.4;
}

.article-excerpt {
  color: #666;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.article-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.85rem;
  color: #999;
}

.article-thumbnail {
  width: 120px;
  height: 80px;
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
}

.article-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 分页样式 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #eaeaea;
}

.pagination-btn {
  background: #4774B6;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: #3a6099;
}

.pagination-btn:disabled {
  background: #cccccc;
  cursor: not-allowed;
}

.pagination-info {
  font-size: 0.9rem;
  color: #666;
}

/* 加载和错误状态样式 */
.loading-state, .error-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.retry-btn, .back-home-btn {
  background: #1890ff;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 1rem;
  transition: background 0.3s;
}

.retry-btn:hover, .back-home-btn:hover {
  background: #0d7ae6;
}

.error-state p, .empty-state p {
  color: #666;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .container {
    max-width: 95%;
    grid-template-columns: 300px 1fr;
    gap: 1.5rem;
  }
}

@media (max-width: 768px) {
  .container {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
  
  .left-tabs {
    position: static;
  }
  
  .articles-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  
  .article-card {
    flex-direction: column;
  }
  
  .article-thumbnail {
    width: 100%;
    height: 150px;
  }
  
  .category-meta {
    flex-direction: column;
    gap: 0.5rem;
  }
}
</style>