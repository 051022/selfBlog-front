<template>
  <div class="articles-page">
    <div class="container">
      <div class="content">
        <!-- 左侧时间轴区域 -->
        <div class="timeline-sidebar">
          <div class="timeline-section">
            <h3 class="timeline-title">时间轴</h3>
            
            <!-- 年份月份时间轴 -->
            <div class="year-month-timeline">
              <h4 class="timeline-subtitle">年份月份</h4>
              <div class="timeline-list">
                <div 
                  v-for="yearItem in yearMonthData" 
                  :key="yearItem.year"
                  class="timeline-year"
                >
                  <div 
                    class="year-header"
                    :class="{ active: selectedYear === yearItem.year }"
                    @click="toggleYear(yearItem.year)"
                  >
                    <span class="year-text">{{ yearItem.year }}年</span>
                    <span class="year-count">{{ yearItem.articleCount }}篇</span>
                    <span class="expand-icon">{{ yearItem.expanded ? '−' : '+' }}</span>
                  </div>
                  
                  <div v-if="yearItem.expanded" class="month-list">
                    <div 
                      v-for="month in yearItem.months"
                      :key="month.month"
                      class="month-item"
                      :class="{ 
                        active: selectedYear === yearItem.year && selectedMonth === month.month 
                      }"
                      @click="selectMonth(yearItem.year, month.month)"
                    >
                      <span class="month-text">{{ month.month }}月</span>
                      <span class="month-count">{{ month.articleCount }}篇</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 日期时间轴 -->
            <div class="date-timeline">
              <h4 class="timeline-subtitle">日期</h4>
              <div class="timeline-list">
                <div 
                  v-for="dateItem in dateData"
                  :key="dateItem.date"
                  class="date-item"
                  :class="{ active: selectedDate === dateItem.date }"
                  @click="selectDate(dateItem.date)"
                >
                  <span class="date-text">{{ formatDisplayDate(dateItem.date) }}</span>
                  <span class="date-count">{{ dateItem.articleCount }}篇</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 中间文章列表区域 -->
        <div class="articles-main">
          <div class="articles-header">
            <h2 class="articles-title">
              {{ getArticlesTitle }}
            </h2>
            <div class="articles-count">{{ filteredArticles.length }} 篇文章</div>
          </div>
          
          <div class="articles-list">
            <div 
              v-for="article in filteredArticles" 
              :key="article.id"
              class="article-item"
              @click="viewArticle(article)"
            >
              <div class="article-date">
                {{ formatArticleDate(article.postTime) }}
              </div>
              <div class="article-content">
                <h3 class="article-title">{{ article.title }}</h3>
                <p class="article-excerpt">
                  {{ article.summary || truncateContent(article.content, 120) }}
                </p>
                <div class="article-meta">
                  <span class="article-full-date">{{ formatFullDate(article.postTime) }}</span>
                </div>
              </div>
            </div>
            
            <!-- 加载状态 -->
            <div v-if="loadingArticles" class="loading">
              <div class="loading-spinner"></div>
              <p>正在加载文章...</p>
            </div>
            
            <!-- 空状态 -->
            <div v-if="!loadingArticles && filteredArticles.length === 0" class="empty-state">
              <p>暂无文章</p>
            </div>
          </div>
        </div>

        <!-- 右侧日历区域 -->
        <div class="calendar-sidebar">
          <div class="calendar">
            <div class="calendar-header">
              <button class="nav-btn" @click="prevMonth">‹</button>
              <span>{{ currentCalendar.year }}年{{ currentCalendar.month }}月</span>
              <button class="nav-btn" @click="nextMonth">›</button>
            </div>
            <div class="calendar-grid">
              <div class="weekdays">
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
              </div>
              <div class="days">
                <span 
                  v-for="day in calendarDays" 
                  :key="day.id"
                  class="day"
                  :class="{
                    'other-month': !day.isCurrentMonth,
                    'today': day.isToday,
                    'selected': day.isSelected,
                    'has-articles': day.hasArticles
                  }"
                  @click="selectCalendarDay(day)"
                >
                  {{ day.day }}
                  <span v-if="day.hasArticles" class="article-dot"></span>
                </span>
              </div>
            </div>
            <div class="today-indicator" @click="goToToday">今天</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

// 响应式数据
const articles = ref([])
const loadingArticles = ref(false)
const selectedYear = ref(null)
const selectedMonth = ref(null)
const selectedDate = ref(null)
const currentCalendar = reactive({
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1
})

// 获取文章数据
const fetchArticles = async () => {
  loadingArticles.value = true
  try {
    const response = await axios.get('/api/articles')
    articles.value = response.data.data || []
    
    // 默认选择当前年份和月份
    const currentDate = new Date()
    selectedYear.value = currentDate.getFullYear()
    selectedMonth.value = currentDate.getMonth() + 1
  } catch (error) {
    console.error('获取文章失败:', error)
  } finally {
    loadingArticles.value = false
  }
}

// 年份月份时间轴数据
const yearMonthData = computed(() => {
  const yearMap = {}
  
  articles.value.forEach(article => {
    const date = new Date(article.postTime)
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    
    if (!yearMap[year]) {
      yearMap[year] = {
        year,
        articleCount: 0,
        months: {},
        expanded: year === selectedYear.value // 默认展开当前年份
      }
    }
    
    yearMap[year].articleCount++
    
    if (!yearMap[year].months[month]) {
      yearMap[year].months[month] = {
        month,
        articleCount: 0
      }
    }
    
    yearMap[year].months[month].articleCount++
  })
  
  // 转换为数组并排序
  return Object.values(yearMap)
    .sort((a, b) => b.year - a.year)
    .map(yearItem => ({
      ...yearItem,
      months: Object.values(yearItem.months).sort((a, b) => b.month - a.month)
    }))
})

// 日期时间轴数据
const dateData = computed(() => {
  const dateMap = {}
  
  articles.value.forEach(article => {
    const date = new Date(article.postTime)
    // 使用YYYY-MM-DD格式作为键
    const dateKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
    
    if (!dateMap[dateKey]) {
      dateMap[dateKey] = {
        date: dateKey,
        articleCount: 0
      }
    }
    
    dateMap[dateKey].articleCount++
  })
  
  // 转换为数组并排序（最新的在前）
  return Object.values(dateMap)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
})

// 筛选后的文章列表
const filteredArticles = computed(() => {
  if (selectedDate.value) {
    // 按日期筛选
    return articles.value.filter(article => {
      const articleDate = new Date(article.postTime)
      const selectedDateObj = new Date(selectedDate.value)
      
      return articleDate.getFullYear() === selectedDateObj.getFullYear() &&
             articleDate.getMonth() === selectedDateObj.getMonth() &&
             articleDate.getDate() === selectedDateObj.getDate()
    })
  } else if (selectedYear.value && selectedMonth.value) {
    // 按年月筛选
    return articles.value.filter(article => {
      const articleDate = new Date(article.postTime)
      return articleDate.getFullYear() === selectedYear.value &&
             articleDate.getMonth() + 1 === selectedMonth.value
    })
  } else if (selectedYear.value) {
    // 按年筛选
    return articles.value.filter(article => {
      const articleDate = new Date(article.postTime)
      return articleDate.getFullYear() === selectedYear.value
    })
  }
  
  // 默认显示所有文章，按时间倒序
  return [...articles.value].sort((a, b) => 
    new Date(b.postTime) - new Date(a.postTime)
  )
})

// 文章标题（根据筛选条件变化）
const getArticlesTitle = computed(() => {
  if (selectedDate.value) {
    return formatDisplayDate(selectedDate.value)
  } else if (selectedYear.value && selectedMonth.value) {
    return `${selectedYear.value}年${selectedMonth.value}月`
  } else if (selectedYear.value) {
    return `${selectedYear.value}年`
  }
  return '全部文章'
})

// 日历相关计算
const calendarDays = computed(() => {
  const year = currentCalendar.year
  const month = currentCalendar.month
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay()
  
  const days = []
  
  // 上个月的最后几天
  const prevMonthLastDate = new Date(year, month - 1, 0).getDate()
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    days.push({
      id: `prev-${i}`,
      day: prevMonthLastDate - i,
      isCurrentMonth: false,
      isToday: false,
      isSelected: false,
      hasArticles: false,
      date: new Date(year, month - 2, prevMonthLastDate - i)
    })
  }
  
  // 当前月的所有天
  const today = new Date()
  const todayFormatted = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`
  
  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(year, month - 1, i)
    const dateFormatted = `${year}-${month.toString().padStart(2, '0')}-${i.toString().padStart(2, '0')}`
    const hasArticles = articles.value.some(article => {
      const articleDate = new Date(article.postTime)
      const articleDateFormatted = `${articleDate.getFullYear()}-${(articleDate.getMonth() + 1).toString().padStart(2, '0')}-${articleDate.getDate().toString().padStart(2, '0')}`
      return articleDateFormatted === dateFormatted
    })
    
    days.push({
      id: `current-${i}`,
      day: i,
      isCurrentMonth: true,
      isToday: todayFormatted === dateFormatted,
      isSelected: selectedDate.value === dateFormatted,
      hasArticles,
      date: date,
      dateFormatted
    })
  }
  
  // 下个月的前几天（补全日历）
  const totalCells = 42 // 6行×7列
  const nextMonthDays = totalCells - days.length
  for (let i = 1; i <= nextMonthDays; i++) {
    days.push({
      id: `next-${i}`,
      day: i,
      isCurrentMonth: false,
      isToday: false,
      isSelected: false,
      hasArticles: false,
      date: new Date(year, month, i)
    })
  }
  
  return days
})

// 方法定义
const toggleYear = (year) => {
  const yearIndex = yearMonthData.value.findIndex(item => item.year === year)
  if (yearIndex !== -1) {
    yearMonthData.value[yearIndex].expanded = !yearMonthData.value[yearIndex].expanded
  }
}

const selectMonth = (year, month) => {
  selectedYear.value = year
  selectedMonth.value = month
  selectedDate.value = null // 清除日期选择
  
  // 更新日历显示
  currentCalendar.year = year
  currentCalendar.month = month
}

const selectDate = (date) => {
  selectedDate.value = date
  
  // 更新年月选择
  const dateObj = new Date(date)
  selectedYear.value = dateObj.getFullYear()
  selectedMonth.value = dateObj.getMonth() + 1
  
  // 更新日历显示
  currentCalendar.year = dateObj.getFullYear()
  currentCalendar.month = dateObj.getMonth() + 1
}

const selectCalendarDay = (day) => {
  if (day.dateFormatted) {
    selectDate(day.dateFormatted)
  }
}

const prevMonth = () => {
  if (currentCalendar.month === 1) {
    currentCalendar.year--
    currentCalendar.month = 12
  } else {
    currentCalendar.month--
  }
}

const nextMonth = () => {
  if (currentCalendar.month === 12) {
    currentCalendar.year++
    currentCalendar.month = 1
  } else {
    currentCalendar.month++
  }
}

const goToToday = () => {
  const today = new Date()
  const todayFormatted = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`
  
  selectDate(todayFormatted)
}

const viewArticle = (article) => {
  if (!article.articleId) {
    console.error('❌ 文章ID为空，无法跳转')
    return
  }
  
  router.push(`/client/article/${article.articleId}`)
}

// 日期格式化辅助函数
const formatDisplayDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

const formatArticleDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return `${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
}

const formatFullDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
}

const truncateContent = (content, length) => {
  if (!content) return ''
  return content.length > length ? content.substring(0, length) + '...' : content
}

// 监听年月变化，更新日期时间轴
watch([selectedYear, selectedMonth], () => {
  // 当选择年月时，清除日期选择
  selectedDate.value = null
})

// 组件挂载时获取数据
onMounted(() => {
  fetchArticles()
})
</script>

<style scoped>
.articles-page {
  padding: 2rem 0;
  background: #f8f9fa;
  min-height: 100vh;
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 1rem;
}

.content {
  display: grid;
  grid-template-columns: 300px 1fr 280px;
  gap: 2rem;
  align-items: start;
}

/* 左侧时间轴样式 */
.timeline-sidebar {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  position: sticky;
  top: 2rem;
  max-height: calc(100vh - 4rem);
  overflow-y: auto;
}

.timeline-section {
  padding: 1.5rem;
}

.timeline-title {
  color: #0C5894;
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 1.5rem;
  border-left: #0C5894 4px solid;
  padding-left: 10px;
}

.timeline-subtitle {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #f0f0f0;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.year-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  background: #f8f9fa;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.year-header:hover {
  background: #e9ecef;
}

.year-header.active {
  background: #e3f2fd;
  color: #0C5894;
  font-weight: 600;
}

.year-text {
  font-weight: 600;
}

.year-count, .month-count, .date-count {
  font-size: 0.8rem;
  color: #6c757d;
  background: #fff;
  padding: 0.2rem 0.5rem;
  border-radius: 12px;
}

.expand-icon {
  font-weight: bold;
  color: #6c757d;
}

.month-list {
  margin-left: 1rem;
  margin-top: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.month-item, .date-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.month-item:hover, .date-item:hover {
  background: #f8f9fa;
}

.month-item.active, .date-item.active {
  background: #e3f2fd;
  color: #0C5894;
  font-weight: 600;
}

/* 中间文章区域样式 */
.articles-main {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.articles-header {
  padding: 1.5rem 2rem;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.articles-title {
  color: #333;
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
}

.articles-count {
  color: #6c757d;
  font-size: 0.9rem;
}

.articles-list {
  padding: 0 2rem;
}

.article-item {
  display: flex;
  gap: 2rem;
  padding: 1.5rem 0;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.3s ease;
}

.article-item:hover {
  background: #f8f9fa;
  margin-left: -0.5rem;
  margin-right: -0.5rem;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  border-radius: 6px;
}

.article-date {
  min-width: 60px;
  color: #1890ff;
  font-weight: bold;
  font-size: 1.1rem;
}

.article-content {
  flex: 1;
}

.article-title {
  color: #333;
  margin-bottom: 0.5rem;
  font-size: 1.2rem;
  line-height: 1.4;
}

.article-excerpt {
  color: #666;
  line-height: 1.6;
  margin-bottom: 0.5rem;
}

.article-meta {
  color: #999;
  font-size: 0.9rem;
}

.loading {
  text-align: center;
  color: #999;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
}

/* 右侧日历样式 */
.calendar-sidebar {
  position: sticky;
  top: 2rem;
}

.calendar {
  background: #fff;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  margin-bottom: 1rem;
  color: #333;
}

.nav-btn {
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #6c757d;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: all 0.3s;
}

.nav-btn:hover {
  background: #f8f9fa;
  color: #333;
}

.weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-weight: bold;
  color: #666;
  margin-bottom: 0.5rem;
  font-size: 0.85rem;
}

.days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.25rem;
  text-align: center;
}

.day {
  position: relative;
  padding: 0.5rem 0.25rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.85rem;
}

.day:hover {
  background: #f8f9fa;
}

.day.other-month {
  color: #ccc;
}

.day.today {
  background: #e6f7ff;
  color: #1890ff;
  font-weight: 600;
}

.day.selected {
  background: #1890ff;
  color: white;
  font-weight: 600;
}

.day.has-articles .article-dot {
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 4px;
  height: 4px;
  background: #1890ff;
  border-radius: 50%;
}

.day.selected .article-dot {
  background: white;
}

.today-indicator {
  text-align: center;
  color: #1890ff;
  font-weight: bold;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.3s;
}

.today-indicator:hover {
  text-decoration: underline;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .content {
    grid-template-columns: 280px 1fr;
  }
  
  .calendar-sidebar {
    display: none;
  }
}

@media (max-width: 768px) {
  .content {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
  
  .timeline-sidebar {
    position: static;
    max-height: none;
  }
  
  .article-item {
    flex-direction: column;
    gap: 1rem;
  }
  
  .article-date {
    min-width: auto;
  }
}
</style>