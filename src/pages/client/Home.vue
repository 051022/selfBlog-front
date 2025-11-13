<template>
  <div class="home-page">
    <div class="container">
      <!-- 左侧区域 -->
      <div class="left-column">
        <!-- 关于区域 -->
        <section class="about-section">
          <div class="title">关于</div>
          <div class="learning-library">
            <div class="info-name">
              <span class="avater">
                <img src="../../assets/avater.jpeg" alt="JinLin头像">
              </span>
              <div class="name-info">
                <span class="name">JinLin</span>
                <span class="identy">全栈学习者</span>
              </div>
            </div>

            <div class="tech-stack">
              <h4>技术栈</h4>
              <div class="tech-tags">
                <span class="tech-tag">Java Spring Boot</span>
                <span class="tech-tag">Vue</span>
                <span class="tech-tag">MySQL</span>
                <span class="tech-tag">Docker</span>
              </div>
            </div>
            
            <div class="contact">
              <h4>联系方式</h4>
              <div class="contact-items">
                <div class="contact-item">
                  <span class="icon">📱</span>
                  <span>wx: A15173967775</span>
                </div>
                <div class="contact-item">
                  <span class="icon">💬</span>
                  <span>qq: 2192186896</span>
                </div>
                <div class="contact-item">
                  <span class="icon">📧</span>
                  <span>email: 2192186896@qq.com</span>
                </div>
                <div class="contact-item">
                  <span class="icon">👤</span>
                  <span>nickName: ntseil</span>
                </div>
              </div>
            </div>
      
            <button class="message-btn" @click="showWechatModal = true">给我留言请点击</button>
          </div>
        </section>

        <!-- 分类区域 -->
        <section class="category-section">
          <div class="title">分类</div>
          <div class="category-grid">
            <div 
              v-for="category in categories" 
              :key="category.id" 
              class="category-card"
              @click="viewCategory(category.id)"
            >
              <h3>{{ category.name }}</h3>
              <p>{{ category.description }}</p>
              <button class="view-detail">查看详情</button>
            </div>
            <div v-if="loadingCategories" class="loading-state">
              <div class="loading-spinner"></div>
              <p>加载中...</p>
            </div>
            <div v-if="categoriesError" class="error-state">
              <p>加载分类失败，请重试</p>
              <button @click="fetchCategories" class="retry-btn">重试</button>
            </div>
          </div>
        </section>
      </div>

      <!-- 右侧区域 -->
      <div class="right-column">
        <!-- 最新文章区域 -->
        <section class="articles-section">
          <div class="title">最新文章</div>
          <div class="articles-list">
            <article 
              v-for="article in displayedArticles" 
              :key="article.id" 
              class="article-card"
              @click="viewArticle(article)"
            >
              <h3>{{ article.title }}</h3>
              <p class="article-date">{{ formatDate(article.publishTime) }}</p>
              <p class="article-excerpt">
                {{ article.summary || truncateContent(article.content, 100) }}
              </p>
              <p class="article-source">分类: {{ article.categoryName }}</p>
            </article>
            <div v-if="loadingArticles" class="loading-state">
              <div class="loading-spinner"></div>
              <p>加载中...</p>
            </div>
            <div v-if="articlesError" class="error-state">
              <p>加载文章失败，请重试</p>
              <button @click="fetchArticles" class="retry-btn">重试</button>
            </div>
            <div v-if="articles.length === 0 && !loadingArticles" class="empty-state">
              <p>暂无文章</p>
            </div>
          </div>
          
          <!-- 查看更多按钮 -->
          <div v-if="hasMoreArticles" class="view-more-container">
            <button class="view-more-btn" @click="viewMoreArticles">
              查看全部文章
            </button>
          </div>
        </section>
      </div>
    </div>

    <!-- 微信二维码弹窗 -->
    <div v-if="showWechatModal" class="modal-overlay" @click="showWechatModal = false">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>扫码添加微信</h3>
          <button class="close-btn" @click="showWechatModal = false">×</button>
        </div>
        <div class="modal-body">
          <div class="wechat-qr-container">
            <img 
              src="../../assets/wechat-qr-code.png" 
              alt="微信二维码" 
              class="wechat-qr-code"
            />
            <p class="wechat-tip">扫描二维码添加我的微信</p>
            <p class="wechat-id">微信号: A15173967775</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

// 响应式数据
const articles = ref([])
const categories = ref([])
const loadingArticles = ref(false)
const loadingCategories = ref(false)
const articlesError = ref(false)
const categoriesError = ref(false)
const showWechatModal = ref(false) // 控制微信弹窗显示

// 计算属性：只显示前6篇文章
const displayedArticles = computed(() => {
  return articles.value.slice(0, 6)
})

// 计算属性：判断是否有更多文章
const hasMoreArticles = computed(() => {
  return articles.value.length > 6
})

// 获取最新文章
const fetchArticles = async () => {
  loadingArticles.value = true
  articlesError.value = false
  try {
    const response = await axios.get('/api/articles/with-details')
    
    if (response.data && response.data.data) {
      articles.value = response.data.data
     
    } else {
      console.error('文章数据格式错误')
    }
  } catch (error) {
    console.error('获取文章失败:', error)
    articlesError.value = true
  } finally {
    loadingArticles.value = false
  }
}

// 获取分类
const fetchCategories = async () => {
  loadingCategories.value = true
  categoriesError.value = false
  try {
    const response = await axios.get('/api/categories')
    categories.value = response.data.data
  } catch (error) {
    console.error('获取分类失败:', error)
    categoriesError.value = true
  } finally {
    loadingCategories.value = false
  }
}

// 查看文章详情 - 修复：传递整个文章对象
const viewArticle = (article) => {


  if (!article.articleId) {
    console.error('❌ 文章ID为空，无法跳转')
    return
  }
  
  router.push(`/client/article/${article.articleId}`)
}

// 查看分类详情
const viewCategory = (categoryId) => {
  router.push('/client/category')
}

// 查看全部文章
const viewMoreArticles = () => {
  router.push('/client/articles')
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toISOString().split('T')[0]
}

// 截断内容
const truncateContent = (content, length) => {
  if (!content) return ''
  return content.length > length ? content.substring(0, length) + '...' : content
}

// 组件挂载时获取数据
onMounted(() => {
  fetchArticles()
  fetchCategories()
})
</script>

<style scoped>
.home-page {
  padding: 2rem 0;
 background: #fff;
  min-height: calc(100vh - 120px);
}

.container {
  max-width: 80%;
  margin: 0 auto;
  padding: 0 1rem;
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 8rem;
  align-items: start;
}

.left-column, .right-column {
  display: flex;
  flex-direction: column;
  gap: 3.5rem;
}

.about-section,
.category-section,
.articles-section {
  padding: 1.5rem;
}

.title {
  color: #0C5894;
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 1rem;
  border-left: #0C5894 4px solid;
  padding-left: 10px;
}

/* 关于区域样式 */
.learning-library {
  width: 589px;
  height: 304px;
  margin-top: 1rem;
  border: #BBBBBB 1px solid;
  padding: 30px;
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;
  gap: 1.5rem;
  border-radius: 8px;
  background: #fff;
}

.info-name {
  width: 222px;
  height: 76px;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #f0f0f0;
}

.avater img {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #eaeaea;
}

.name-info {
  display: flex;
  flex-direction: column;
}

.name {
  font-size: 1.3rem;
  font-weight: bold;
  color: #333;
}

.identy {
  font-size: 0.9rem;
  color: #666;
  margin-top: 0.3rem;
}

.tech-stack, .contact {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.tech-stack{
  width: 210px;
  height: 160px;
}

.contact{
  width: 183px;
  height: 130px;
}

.tech-stack h4, .contact h4 {
  font-size: 1rem;
  color: #333;
  margin: 0;
  font-weight: 600;
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tech-tag {
  background: #f0f7ff;
  color: #1890ff;
  padding: 0.3rem 0.8rem;
  border-radius: 20px;
  font-size: 0.85rem;
  border: 1px solid #d0e6ff;
}

.contact-items {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.contact-item {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.5rem 0;
  font-size: 0.9rem;
}

.contact-item .icon {
  font-size: 1rem;
  width: 20px;
  text-align: center;
}

.message-btn {
  background: #4774B6;
  color: white;
  border: none;
  height: 40px;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 5.5rem;
  transition: all 0.3s ease;
  font-weight: 500;
  align-self: center;
  width: 160px;
}

.message-btn:hover {
  background: #3a6099;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(71, 116, 182, 0.3);
}

/* 分类区域样式 */
.category-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  margin-top: 1rem;
  border: #4774B6 1px solid;
  background: #fff;
  padding: 30px;
  width: 589px;
  border-radius: 8px;
}

.category-card {
  padding: 1.5rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.view-detail {
  color: #101010;
  border: #4774B6 1px solid;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  margin-top: -3rem;
  transition: background 0.3s;
  font-size: 0.85rem;
  float: right;
}

.view-detail:hover {
  transform: translateY(-2px);
}

/* 文章区域样式 */
.articles-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1rem;
}

.article-card {
  background: #fff;
  border: 1px solid #eaeaea;
  padding: 1.5rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.article-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: #1890ff;
}

.article-date {
  color: #999;
  font-size: 0.9rem;
  margin: 0.5rem 0;
}

.article-excerpt {
  color: #666;
  line-height: 1.6;
  margin-bottom: 0.5rem;
}

.article-source {
  color: #999;
  font-size: 0.8rem;
  margin-top: 0.5rem;
}

/* 查看更多按钮样式 */
.view-more-container {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #eaeaea;
}

.view-more-btn {
  background: #4774B6;
  color: white;
  border: none;
  padding: 0.75rem 2rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 500;
  transition: all 0.3s ease;
}

.view-more-btn:hover {
  background: #3a6099;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(71, 116, 182, 0.3);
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

.retry-btn {
  background: #1890ff;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 1rem;
}

.error-state p, .empty-state p {
  color: #666;
}

/* 微信二维码弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  animation: modalFadeIn 0.3s ease-out;
}

@keyframes modalFadeIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid #eaeaea;
  background-color: #f8f9fa;
}

.modal-header h3 {
  margin: 0;
  color: #333;
  font-size: 1.2rem;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s;
}

.close-btn:hover {
  background-color: #eaeaea;
  color: #333;
}

.modal-body {
  padding: 2rem;
}

.wechat-qr-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.wechat-qr-code {
  width: 200px;
  height: 200px;
  border: 1px solid #eaeaea;
  border-radius: 8px;
  margin-bottom: 1.5rem;
  object-fit: cover;
}

.wechat-tip {
  font-size: 1.1rem;
  color: #333;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.wechat-id {
  color: #666;
  font-size: 0.9rem;
  margin: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .container {
    grid-template-columns: 1fr;
    gap: 2rem;
    max-width: 95%;
  }
  
  .left-column, .right-column {
    gap: 2rem;
  }
  
  .info-name {
    flex-direction: column;
    text-align: center;
  }
  
  .tech-tags {
    justify-content: center;
  }
  
  .modal-content {
    width: 95%;
    margin: 1rem;
  }
  
  .wechat-qr-code {
    width: 180px;
    height: 180px;
  }
}
</style>