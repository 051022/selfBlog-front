<template>
  <div class="article-detail-page">
    <div class="container">
      <div class="content">
        <!-- 左侧目录 -->
        <aside class="toc-sidebar" :class="{ 'toc-loading': !tocGenerated }">
          <div class="toc-container">
            <h3 class="toc-title">文章目录</h3>
            <nav class="toc-nav">
              <ul class="toc-list">
                <li 
                  v-if="toc.length > 0"
                  v-for="(item, index) in toc" 
                  :key="index"
                  :class="['toc-item', `toc-level-${item.level}`, { active: item.id === activeToc }]"
                >
                  <a 
                    :href="`#${item.id}`" 
                    @click.prevent="scrollToHeading(item.id)"
                    class="toc-link"
                  >
                    {{ item.text }}
                  </a>
                </li>
                <li v-else class="toc-item toc-placeholder">
                  <span class="toc-link">目录生成中...</span>
                </li>
              </ul>
            </nav>
            <div class="toc-stats">
              <div class="reading-progress">
                <div class="progress-bar">
                  <div 
                    class="progress-fill" 
                    :style="{ width: `${readingProgress}%` }"
                  ></div>
                </div>
                <span class="progress-text">阅读进度: {{ Math.round(readingProgress) }}%</span>
              </div>
              <div class="article-meta-sidebar">
                <p><strong>字数:</strong> {{ wordCount }} 字</p>
                <p><strong>阅读时间:</strong> {{ readingTime }} 分钟</p>
              </div>
            </div>
          </div>
        </aside>

        <!-- 右侧内容 -->
        <article class="article-main">
          <div v-if="loading" class="loading-state">
            <div class="loading-spinner"></div>
            <p>加载中...</p>
          </div>
          
          <div v-else-if="articleError" class="error-state">
            <p>{{ errorMessage }}</p>
            <button @click="fetchArticleDetail" class="retry-btn">重试</button>
            <button @click="goBack" class="back-btn">返回首页</button>
          </div>
          
          <div v-else-if="!article.articleId" class="error-state">
            <p>未找到文章</p>
            <button @click="goBack" class="back-btn">返回首页</button>
          </div>
          
          <div v-else>
            <header class="article-header">
              <h1 class="article-title">{{ article.title }}</h1>
              <div class="article-meta">
                <span class="publish-time">发布时间: {{ formatDate(article.postTime) }}</span>
                <span class="category">分类: {{ article.categoryName || '未分类' }}</span>
                <span class="author">作者: {{ article.userName || '未知' }}</span>
              </div>
            </header>
            
            <!-- 修复内容渲染部分 -->
            <div class="article-content" ref="contentRef">
              <!-- 使用Markdown渲染 -->
              <div 
                v-if="article.content && renderedContent" 
                v-html="renderedContent"
                @load="handleContentLoad"
              ></div>
              <div v-else-if="article.content" v-html="article.content"></div>
              <div v-else class="no-content">
                <p>暂无内容</p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

const route = useRoute()
const router = useRouter()

// 响应式数据
const article = ref({})
const toc = ref([])
const activeToc = ref('')
const readingProgress = ref(0)
const contentRef = ref(null)
const loading = ref(false)
const articleError = ref(false)
const errorMessage = ref('')
const liked = ref(false)
const renderedContent = ref('')
const contentLoaded = ref(false)
const tocGenerated = ref(false)

// 配置marked
marked.setOptions({
  highlight: function (code, lang) {
    // 这里可以添加代码高亮逻辑，比如使用highlight.js
    return code
  },
  breaks: true,
  gfm: true
})

// 计算属性
const wordCount = computed(() => {
  if (!article.value.content) return 0
  const text = article.value.content.replace(/<[^>]*>/g, '')
  return text.length
})

const readingTime = computed(() => {
  return Math.ceil(wordCount.value / 300)
})

// 安全地获取文章ID
const getArticleId = () => {
  let articleId = route.params.id
  return articleId
}

// 处理内容加载完成
const handleContentLoad = () => {
  contentLoaded.value = true
  generateToc()
}

// 获取文章详情
const fetchArticleDetail = async () => {
  const articleId = getArticleId()
  
  if (!articleId || articleId === 'undefined') {
    articleError.value = true
    errorMessage.value = '文章ID无效'
    return
  }
  
  loading.value = true
  articleError.value = false
  errorMessage.value = ''
  contentLoaded.value = false
  tocGenerated.value = false
  
  try {
    
    // 调用后端API
    const response = await axios.get(`/api/articles/${articleId}`)
   
    if (response.data && response.data.data) {
      article.value = response.data.data
      
      // 重置目录状态
      toc.value = []
      
      if (article.value.content) {
        try {
          // 使用marked解析Markdown
          const rawHtml = marked(article.value.content)
          // 使用DOMPurify进行安全过滤
          renderedContent.value = DOMPurify.sanitize(rawHtml)
          
          // 等待内容渲染后生成目录
          nextTick(() => {
            // 给DOM一些时间渲染
            setTimeout(() => {
              generateToc()
            }, 100)
          })
        } catch (error) {
          console.error('Markdown解析失败:', error)
          renderedContent.value = article.value.content // 回退到原始内容
          // 对于非Markdown内容，也尝试生成目录
          nextTick(() => {
            setTimeout(generateToc, 100)
          })
        }
      } else {
        // 没有内容的情况
        nextTick(generateToc)
      }
    } else {
      throw new Error('文章数据格式错误')
    }
  } catch (error) {
    console.error('获取文章详情失败:', error)
    articleError.value = true
    errorMessage.value = '加载文章失败: ' + (error.response?.data?.message || error.message)
  } finally {
    loading.value = false
  }
}

// 生成目录
const generateToc = () => {
  // 等待下一个tick确保DOM更新
  nextTick(() => {
    if (!contentRef.value) {
      // 如果contentRef还未准备好，延迟执行
      setTimeout(generateToc, 100)
      return
    }
    
    const headings = contentRef.value.querySelectorAll('h1, h2, h3, h4, h5, h6')

    
    if (headings.length === 0) {
      // 如果没找到标题，等待一下再试（给DOM更多时间渲染）
      if (!tocGenerated.value) {
        setTimeout(() => {
          const retryHeadings = contentRef.value.querySelectorAll('h1, h2, h3, h4, h5, h6')
          if (retryHeadings.length > 0) {
            createTocFromHeadings(retryHeadings)
          } else {
            extractHeadingsFromContent()
          }
        }, 300)
      }
      return
    }
    
    createTocFromHeadings(headings)
  })
}

// 从DOM元素创建目录
const createTocFromHeadings = (headings) => {
  const tocItems = []
  
  headings.forEach((heading, index) => {
    const level = parseInt(heading.tagName.substring(1))
    const text = heading.textContent || heading.innerText
    let id = heading.id
    
    // 如果标题没有ID，设置一个唯一的ID
    if (!id) {
      id = `heading-${Date.now()}-${index}`
      heading.id = id
    }
    
    tocItems.push({ id, text, level })
  })
  
  toc.value = tocItems
  tocGenerated.value = true
  
  // 初始化活动目录项
  if (tocItems.length > 0) {
    updateActiveToc()
  }
}

// 从内容中提取标题（备选方案）
const extractHeadingsFromContent = () => {
  const content = article.value.content
  if (!content) return
  
  const headingRegex = /<h([1-6])[^>]*>(.*?)<\/h\1>/gi
  const markdownHeadingRegex = /^(#{1,6})\s+(.+)$/gm
  const tocItems = []
  let match
  let index = 0
  
  // 先尝试从HTML内容中提取
  while ((match = headingRegex.exec(content)) !== null) {
    const level = parseInt(match[1])
    let text = match[2].replace(/<[^>]*>/g, '').trim() // 移除HTML标签
    const id = `heading-extracted-${index}`
    
    if (text) {
      tocItems.push({ id, text, level })
      index++
    }
  }
  
  // 如果HTML中没有找到，尝试从Markdown格式中提取
  if (tocItems.length === 0) {
    while ((match = markdownHeadingRegex.exec(content)) !== null) {
      const level = match[1].length
      const text = match[2].trim()
      const id = `heading-md-${index}`
      
      tocItems.push({ id, text, level })
      index++
    }
  }
  
  if (tocItems.length > 0) {
    toc.value = tocItems
    tocGenerated.value = true

  } else {
    // 创建默认目录项
    createDefaultToc()
  }
}

// 创建默认目录
const createDefaultToc = () => {
  toc.value = [
    { id: 'article-start', text: '文章开始', level: 1 }
  ]
  tocGenerated.value = true
}

// 滚动到指定标题
const scrollToHeading = (id) => {
  const element = document.getElementById(id)
  if (element) {
    const offset = 80 // 考虑固定导航栏的偏移
    const elementPosition = element.getBoundingClientRect().top + window.pageYOffset
    const offsetPosition = elementPosition - offset

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    })
  }
}

// 更新阅读进度
const updateReadingProgress = () => {
  if (!contentRef.value) return
  
  const contentTop = contentRef.value.offsetTop
  const contentHeight = contentRef.value.offsetHeight
  const windowHeight = window.innerHeight
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  
  if (scrollTop < contentTop) {
    readingProgress.value = 0
  } else if (scrollTop > contentTop + contentHeight - windowHeight) {
    readingProgress.value = 100
  } else {
    const progress = ((scrollTop - contentTop) / (contentHeight - windowHeight)) * 100
    readingProgress.value = Math.min(100, Math.max(0, progress))
  }
}

// 更新活动目录项
const updateActiveToc = () => {
  if (!contentRef.value || toc.value.length === 0) return
  
  const headings = contentRef.value.querySelectorAll('h1, h2, h3, h4, h5, h6')
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  
  let currentActive = ''
  
  // 如果找到了DOM元素，使用DOM检测
  if (headings.length > 0) {
    for (let i = headings.length - 1; i >= 0; i--) {
      const heading = headings[i]
      const rect = heading.getBoundingClientRect()
      
      if (rect.top <= 100) {
        currentActive = heading.id
        break
      }
    }
  } else {
    // 备选方案：基于滚动位置估算
    const contentTop = contentRef.value.offsetTop
    const contentHeight = contentRef.value.offsetHeight
    const scrollProgress = (scrollTop - contentTop) / contentHeight
    
    if (scrollProgress >= 0 && scrollProgress <= 1) {
      const activeIndex = Math.floor(scrollProgress * toc.value.length)
      if (toc.value[activeIndex]) {
        currentActive = toc.value[activeIndex].id
      }
    }
  }
  
  if (currentActive && currentActive !== activeToc.value) {
    activeToc.value = currentActive
  }
}

// 点赞文章
const likeArticle = () => {
  liked.value = true
  // 这里可以添加实际的点赞API调用
 
}

// 分享文章
const shareArticle = () => {
  // 这里可以添加分享功能

  if (navigator.share) {
    navigator.share({
      title: article.value.title,
      text: article.value.description,
      url: window.location.href
    })
  } else {
    // 降级处理
    navigator.clipboard.writeText(window.location.href)
    alert('链接已复制到剪贴板')
  }
}

// 返回首页
const goBack = () => {
  router.push('/client/home')
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    return date.toISOString().split('T')[0]
  } catch (error) {
    return dateString
  }
}

// 滚动事件处理
const handleScroll = () => {
  updateReadingProgress()
  // 只有在目录生成后才更新活动目录项
  if (tocGenerated.value) {
    updateActiveToc()
  }
}

// 监听路由变化
watch(
  () => route.params.id,
  (newId) => {
    if (newId) {
     
      // 重置状态
      contentLoaded.value = false
      tocGenerated.value = false
      toc.value = []
      fetchArticleDetail()
    }
  }
)

// 监听内容变化，重新生成目录
watch(
  () => renderedContent.value,
  (newContent) => {
    if (newContent) {
    
      contentLoaded.value = false
      tocGenerated.value = false
      nextTick(() => {
        setTimeout(generateToc, 150)
      })
    }
  }
)

// 生命周期
onMounted(() => {
  console.log('组件挂载，开始获取文章详情')
  fetchArticleDetail()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
/* 原有的样式保持不变，只添加一些额外的样式 */
.article-detail-page {
  padding: 2rem 0;
  background: #f5f5f5;
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

.content {
  display: grid;
  grid-template-columns: 1fr 3fr;
  gap: 2rem;
  align-items: start;
}

/* 左侧目录样式 */
.toc-sidebar {
  position: sticky;
  top: 2rem;
  transition: opacity 0.3s;
}

.toc-sidebar.toc-loading {
  opacity: 0.7;
}

.toc-container {
  background: #fff;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.toc-title {
  font-size: 1.2rem;
  color: #333;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid #0C5894;
}

.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 1300px;
  overflow-y: auto;
}

.toc-item {
  margin-bottom: 0.5rem;
  padding: 0.3rem 0;
}

.toc-level-1 {
  font-weight: bold;
  font-size: 1rem;
  padding-left: 0;
}

.toc-level-2 {
  font-size: 0.95rem;
  padding-left: 1rem;
}

.toc-level-3 {
  font-size: 0.9rem;
  padding-left: 2rem;
}

.toc-level-4,
.toc-level-5,
.toc-level-6 {
  font-size: 0.85rem;
  padding-left: 3rem;
}

.toc-link {
  color: #666;
  text-decoration: none;
  transition: color 0.3s;
  display: block;
  line-height: 1.4;
}

.toc-link:hover {
  color: #0C5894;
}

.toc-item.active .toc-link {
  color: #0C5894;
  font-weight: bold;
}

.toc-item.toc-placeholder .toc-link {
  color: #999;
  font-style: italic;
}

.toc-stats {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid #eaeaea;
}

.reading-progress {
  margin-bottom: 1rem;
}

.progress-bar {
  width: 100%;
  height: 6px;
  background: #eaeaea;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.progress-fill {
  height: 100%;
  background: #0C5894;
  transition: width 0.3s;
}

.progress-text {
  font-size: 0.85rem;
  color: #666;
}

.article-meta-sidebar {
  font-size: 0.85rem;
  color: #666;
}

.article-meta-sidebar p {
  margin: 0.3rem 0;
}

/* 右侧内容样式 */
.article-main {
  background: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.article-header {
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 1rem;
  margin-bottom: 2rem;
}

.article-title {
  font-size: 2rem;
  color: #333;
  margin-bottom: 1rem;
  line-height: 1.3;
}

.article-meta {
  color: #666;
  font-size: 0.9rem;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.article-content {
  line-height: 1.8;
  color: #333;
  min-height: 400px;
  position: relative;
}

/* 增强Markdown渲染样式 */
.article-content :deep(h1),
.article-content :deep(h2),
.article-content :deep(h3),
.article-content :deep(h4),
.article-content :deep(h5),
.article-content :deep(h6) {
  margin-top: 2rem;
  margin-bottom: 1rem;
  color: #333;
  scroll-margin-top: 80px; /* 为目录导航添加滚动边距 */
  position: relative;
}

.article-content :deep(h1) {
  font-size: 1.8rem;
  border-bottom: 2px solid #0C5894;
  padding-bottom: 0.5rem;
}

.article-content :deep(h2) {
  font-size: 1.5rem;
  border-left: 4px solid #0C5894;
  padding-left: 1rem;
}

.article-content :deep(h3) {
  font-size: 1.3rem;
}

.article-content :deep(p) {
  margin-bottom: 1rem;
}

.article-content :deep(code) {
  background: #f5f5f5;
  padding: 0.2rem 0.4rem;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
}

.article-content :deep(pre) {
  background: #f8f8f8;
  padding: 1rem;
  border-radius: 5px;
  overflow-x: auto;
  margin: 1rem 0;
  border: 1px solid #eaeaea;
}

.article-content :deep(pre code) {
  background: none;
  padding: 0;
}

.article-content :deep(blockquote) {
  border-left: 4px solid #0C5894;
  padding-left: 1rem;
  margin: 1rem 0;
  color: #666;
  font-style: italic;
  background: #f9f9f9;
  padding: 1rem;
}

.article-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0;
}

.article-content :deep(th),
.article-content :deep(td) {
  border: 1px solid #ddd;
  padding: 0.5rem;
  text-align: left;
}

.article-content :deep(th) {
  background: #f5f5f5;
  font-weight: bold;
}

.article-content :deep(ul),
.article-content :deep(ol) {
  margin-bottom: 1rem;
  padding-left: 2rem;
}

.article-content :deep(li) {
  margin-bottom: 0.5rem;
}

.article-content :deep(a) {
  color: #0C5894;
  text-decoration: none;
}

.article-content :deep(a:hover) {
  text-decoration: underline;
}

.article-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 1rem 0;
}

.no-content {
  text-align: center;
  color: #666;
  padding: 3rem;
  font-style: italic;
}

/* 加载和错误状态样式 */
.loading-state, .error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  text-align: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #0C5894;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.retry-btn, .back-btn {
  background: #0C5894;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 1rem;
  margin-right: 0.5rem;
  transition: background 0.3s;
}

.retry-btn:hover, .back-btn:hover {
  background: #094070;
}

.back-btn {
  background: #666;
}

.back-btn:hover {
  background: #555;
}

.error-state p {
  color: #666;
  margin-bottom: 1rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .content {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  
  .toc-sidebar {
    position: static;
    order: 2;
  }
  
  .article-main {
    order: 1;
    padding: 1rem;
  }
  
  .article-title {
    font-size: 1.5rem;
  }
  
  .article-meta {
    flex-direction: column;
    gap: 0.5rem;
  }
}
</style>