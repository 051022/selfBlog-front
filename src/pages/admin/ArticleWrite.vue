<template>
  <div class="article-write-container">
    <el-card class="write-card">
      <template #header>
        <div class="card-header">
          <span class="title">{{ isEdit ? '编辑文章' : '写文章' }}</span>
          <div class="actions">
            <el-button @click="goBack">返回</el-button>
            <el-button type="primary" @click="publishArticle" :loading="publishing">
              {{ isEdit ? '更新文章' : '发布文章' }}
            </el-button>
          </div>
        </div>
      </template>

      <div class="editor-layout">
        <!-- 左侧编辑器 -->
        <div class="editor-main">
          <el-form :model="articleForm" :rules="rules" ref="formRef" label-width="80px">
            <el-form-item label="文章标题" prop="title">
              <el-input
                v-model="articleForm.title"
                placeholder="请输入文章标题"
                size="large"
                maxlength="100"
                show-word-limit
              />
            </el-form-item>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="文章分类" prop="categoryId">
                  <el-select
                    v-model="articleForm.categoryId"
                    placeholder="请选择文章分类"
                    style="width: 100%"
                    filterable
                  >
                    <el-option
                      v-for="category in categories"
                      :key="category.categoryId"
                      :label="category.name"
                      :value="category.categoryId"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="文章封面">
              <el-upload
                class="cover-uploader"
                action="/api/upload"
                :show-file-list="false"
                :before-upload="beforeCoverUpload"
                :on-success="handleCoverSuccess"
                :on-error="handleCoverError"
              >
                <img v-if="articleForm.cover" :src="articleForm.cover" class="cover-image" />
                <el-icon v-else class="cover-uploader-icon"><Plus /></el-icon>
              </el-upload>
              <div class="upload-tip">建议尺寸：1200x630像素，支持JPG、PNG格式</div>
            </el-form-item>

            <el-form-item label="文章摘要" prop="description">
              <el-input
                v-model="articleForm.description"
                type="textarea"
                :rows="3"
                placeholder="请输入文章摘要"
                maxlength="200"
                show-word-limit
              />
            </el-form-item>

            <el-form-item label="文章内容" prop="content" class="content-editor">
              <div class="editor-toolbar">
                <el-button-group>
                  <el-button :type="editorMode === 'wysiwyg' ? 'primary' : ''" @click="editorMode = 'wysiwyg'">
                    可视化编辑
                  </el-button>
                  <el-button :type="editorMode === 'markdown' ? 'primary' : ''" @click="editorMode = 'markdown'">
                    Markdown
                  </el-button>
                </el-button-group>
                <div class="editor-tips">
                  <el-tag type="info" size="small">支持图片上传</el-tag>
                  <el-tag type="info" size="small">支持代码高亮</el-tag>
                </div>
              </div>

              <!-- 可视化编辑器 -->
              <div v-if="editorMode === 'wysiwyg'" class="wysiwyg-editor">
                <el-input
                  v-model="articleForm.content"
                  type="textarea"
                  :rows="25"
                  placeholder="请输入文章内容..."
                  resize="none"
                />
              </div>

              <!-- Markdown编辑器 -->
              <div v-if="editorMode === 'markdown'" class="markdown-editor">
                <div class="editor-container">
                  <div class="editor-panel">
                    <div class="panel-header">编辑区</div>
                    <textarea
                      v-model="articleForm.content"
                      class="markdown-textarea"
                      placeholder="请输入Markdown格式的内容..."
                      ref="markdownTextarea"
                      @input="handleMarkdownInput"
                    ></textarea>
                  </div>
                  <div class="preview-panel">
                    <div class="panel-header">预览</div>
                    <div class="markdown-preview" v-html="compiledMarkdown" ref="previewPanel"></div>
                  </div>
                </div>
              </div>
            </el-form-item>
          </el-form>
        </div>

        <!-- 右侧目录 -->
        <div class="toc-sidebar" v-if="showToc">
          <div class="toc-header">
            <h3>文章目录</h3>
            <el-button type="text" @click="toggleToc">
              <el-icon><Close /></el-icon>
            </el-button>
          </div>
          <div class="toc-content">
            <div 
              v-for="heading in toc" 
              :key="heading.id"
              class="toc-item"
              :class="`level-${heading.level}`"
              :style="{ paddingLeft: (heading.level - 1) * 16 + 'px' }"
            >
              <a :href="`#${heading.id}`" @click.prevent="scrollToHeading(heading.id)">
                {{ heading.text }}
              </a>
            </div>
            <div v-if="toc.length === 0" class="toc-empty">
              暂无目录
            </div>
          </div>
        </div>
      </div>

      <!-- 目录开关按钮 -->
      <div class="toc-toggle" v-if="!showToc" @click="toggleToc">
        <el-tooltip content="显示目录" placement="left">
          <el-button type="primary" circle>
            <el-icon><Menu /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </el-card>
  </div>
</template>
<script setup>
import { onMounted, ref, reactive, computed, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Close, Menu } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { marked } from 'marked'

const router = useRouter()
const route = useRoute()
const formRef = ref()
const publishing = ref(false)
const editorMode = ref('markdown')
const showToc = ref(true)
const markdownTextarea = ref(null)
const previewPanel = ref(null)

const isEdit = computed(() => !!route.params.id)

// 文章表单数据
const articleForm = reactive({
  title: '',
  categoryId: null,
  cover: '',
  description: '',
  content: ''
})

// 目录数据
const toc = ref([])

// 分类列表
const categories = ref([])

// 表单验证规则
const rules = {
  title: [
    { required: true, message: '请输入文章标题', trigger: 'blur' },
    { min: 2, max: 100, message: '标题长度在 2 到 100 个字符', trigger: 'blur' }
  ],
  categoryId: [
    { required: true, message: '请选择文章分类', trigger: 'change' }
  ],
  description: [
    { required: true, message: '请输入文章摘要', trigger: 'blur' },
  ],
  content: [
    { required: true, message: '请输入文章内容', trigger: 'blur' },
    { min: 10, message: '文章内容不能少于10个字符', trigger: 'blur' }
  ]
}

// 配置marked选项
marked.setOptions({
  highlight: function(code, lang) {
    return code
  },
  breaks: true,
  gfm: true
})

// 使用marked编译Markdown
const compiledMarkdown = computed(() => {
  if (!articleForm.content) return ''
  return marked(articleForm.content)
})

// 生成目录
const generateToc = () => {
  if (!previewPanel.value) return []
  
  const headings = previewPanel.value.querySelectorAll('h1, h2, h3, h4, h5, h6')
  const tocItems = []
  
  headings.forEach((heading, index) => {
    const level = parseInt(heading.tagName.substring(1))
    const text = heading.textContent
    const id = `heading-${index}`
    
    heading.id = id
    
    tocItems.push({
      id,
      level,
      text
    })
  })
  
  return tocItems
}

// 滚动到指定标题
const scrollToHeading = (id) => {
  const element = previewPanel.value.querySelector(`#${id}`)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' })
  }
}

// 处理Markdown输入
const handleMarkdownInput = () => {
  nextTick(() => {
    toc.value = generateToc()
  })
}

// 切换目录显示
const toggleToc = () => {
  showToc.value = !showToc.value
}

// 获取分类列表
const fetchCategories = async () => {
  try {
    const response = await request.get('/categories')
    
    // 根据实际响应结构调整
    if (response.data && Array.isArray(response.data)) {
      categories.value = response.data
    } else if (response.data && response.data.data) {
      categories.value = response.data.data
    } else if (Array.isArray(response)) {
      categories.value = response
    } else {
      console.error('分类数据格式错误:', response)
      ElMessage.error('获取分类列表失败: 数据格式错误')
    }
  } catch (error) {
    console.error('获取分类列表失败:', error)
    ElMessage.error('获取分类列表失败')
  }
}

// 获取文章详情（编辑时）
const fetchArticleDetail = async (id) => {
  try {
    const response = await request.get(`/articles/${id}`)
    
    let article
    if (response.data) {
      article = response.data.data
  
    } else {
      article = response
    }
    
    // 填充表单数据
    articleForm.title = article.title || ''
    articleForm.categoryId = article.categoryId || null
    articleForm.cover = article.cover || ''
    articleForm.description = article.description || ''
    articleForm.content = article.content || ''
    
    // 更新目录
    nextTick(() => {
      toc.value = generateToc()
    })
  } catch (error) {
    console.error('获取文章详情失败:', error)
    ElMessage.error('获取文章详情失败')
  }
}

// 封面图片上传前验证
const beforeCoverUpload = (file) => {
  const isJPGOrPNG = file.type === 'image/jpeg' || file.type === 'image/png'
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isJPGOrPNG) {
    ElMessage.error('封面图片只能是 JPG/PNG 格式!')
    return false
  }
  if (!isLt2M) {
    ElMessage.error('封面图片大小不能超过 2MB!')
    return false
  }
  return true
}

// 封面图片上传成功
const handleCoverSuccess = (response) => {
  // 根据实际响应结构调整
  if (response.success || (response.data && response.data.url)) {
    articleForm.cover = response.data?.url || response.url
    ElMessage.success('封面图片上传成功')
  } else {
    ElMessage.error('封面图片上传失败')
  }
}

// 封面图片上传失败
const handleCoverError = () => {
  ElMessage.error('封面图片上传失败')
}

// 发布文章 - 修复响应处理
const publishArticle = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    publishing.value = true
    
    // 构建提交数据
    const submitData = {
      title: articleForm.title,
      content: articleForm.content,
      description: articleForm.description,
      cover: articleForm.cover || '',
      categoryId: articleForm.categoryId
    }
    
    // 验证必填字段
    if (!submitData.title || !submitData.content || !submitData.categoryId) {
      ElMessage.error('请填写完整信息')
      return
    }
    
    const url = isEdit.value ? `/articles/${route.params.id}` : '/articles'
    const method = isEdit.value ? 'put' : 'post'
    
    const response = await request[method](url, submitData)
    
    // 更灵活的响应处理
    let success = false
    let message = ''
    
    // 根据不同的响应格式判断是否成功
    if (response.data) {
      // 如果响应有data字段
      if (response.data.success !== undefined) {
        success = response.data.success
        message = response.data.message
      } else if (response.data.id || response.data.articleId) {
        // 如果有id字段，认为创建成功
        success = true
        message = '操作成功'
      }
    } else if (response.success !== undefined) {
      // 如果响应直接包含success字段
      success = response.success
      message = response.message
    } else if (response.status === 200 || response.status === 201) {
      // 如果HTTP状态码表示成功
      success = true
      message = '操作成功'
    }
    
    if (success) {
      ElMessage.success(isEdit.value ? '文章更新成功' : '文章发布成功')
      setTimeout(() => {
        router.push('/admin/articles')
      }, 1000)
    } else {
      ElMessage.error(message || '操作失败，请检查数据格式')
    }
    
  } catch (error) {
    console.error('发布文章失败:', error)
    
    // 更详细的错误处理
    if (error.response) {
      const { status, data } = error.response
      switch (status) {
        case 400:
          ElMessage.error(data?.message || '请求参数错误')
          break
        case 401:
          ElMessage.error('登录已过期，请重新登录')
          break
        case 403:
          ElMessage.error('权限不足')
          break
        case 500:
          ElMessage.error('服务器内部错误')
          break
        default:
          ElMessage.error(data?.message || `操作失败: ${status}`)
      }
    } else if (error.request) {
      ElMessage.error('网络连接失败，请检查网络')
    } else {
      ElMessage.error('请求配置错误: ' + error.message)
    }
  } finally {
    publishing.value = false
  }
}

// 返回文章列表
const goBack = () => {
  router.push('/admin/articles')
}

// 监听路由变化，处理编辑状态
watch(
  () => route.params.id,
  (newId) => {
    if (newId) {
      fetchArticleDetail(newId)
    } else {
      // 重置表单
      Object.assign(articleForm, {
        title: '',
        categoryId: null,
        cover: '',
        description: '',
        content: ''
      })
    }
  },
  { immediate: true }
)

// 监听内容变化，更新目录
watch(
  () => articleForm.content,
  () => {
    nextTick(() => {
      toc.value = generateToc()
    })
  }
)

onMounted(() => {
  fetchCategories()
})
</script>

<style scoped>
.article-write-container {
  padding: 20px;
  height: calc(100vh - 40px);
  display: flex;
  flex-direction: column;
}

.write-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow-y: scroll;
}

:deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow-y: scroll;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.title {
  font-size: 18px;
  font-weight: bold;
}

.editor-layout {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.editor-main {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

:deep(.el-form) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.cover-uploader {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  width: 178px;
  height: 178px;
}

.cover-uploader:hover {
  border-color: #409eff;
}

.cover-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 178px;
  height: 178px;
  line-height: 178px;
  text-align: center;
}

.cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 7px;
}

.content-editor {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-bottom: 0;
}

:deep(.content-editor .el-form-item__content) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.editor-tips {
  display: flex;
  gap: 8px;
}

.wysiwyg-editor,
.markdown-editor {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  flex: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
}

.wysiwyg-editor :deep(.el-textarea) {
  height: 100%;
  width: 100%;
}

.wysiwyg-editor :deep(.el-textarea__inner) {
  height: 100%;
  resize: none;
  border: none;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
  line-height: 1.6;
}

.markdown-editor .editor-container {
  display: flex;
  height: 100%;
  flex: 1;
}

.markdown-editor .editor-panel,
.markdown-editor .preview-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.markdown-editor .editor-panel {
  border-right: 1px solid #dcdfe6;
}

.panel-header {
  padding: 8px 12px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
  font-weight: 500;
}

.markdown-textarea {
  flex: 1;
  border: none;
  padding: 12px;
  resize: none;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
  line-height: 1.6;
  outline: none;
}

.markdown-preview {
  padding: 12px;
  flex: 1;
  overflow-y: auto;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  line-height: 1.6;
}

/* Markdown预览样式 */
.markdown-preview h1,
.markdown-preview h2,
.markdown-preview h3,
.markdown-preview h4,
.markdown-preview h5,
.markdown-preview h6 {
  margin-top: 1.5em;
  margin-bottom: 0.5em;
  font-weight: 600;
}

.markdown-preview h1 {
  font-size: 2em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.markdown-preview h2 {
  font-size: 1.5em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.markdown-preview h3 {
  font-size: 1.25em;
}

.markdown-preview p {
  margin-bottom: 1em;
}

.markdown-preview code {
  background-color: #f6f8fa;
  padding: 0.2em 0.4em;
  border-radius: 3px;
  font-size: 0.85em;
}

.markdown-preview pre {
  background-color: #f6f8fa;
  padding: 1em;
  border-radius: 6px;
  overflow: auto;
}

.markdown-preview blockquote {
  border-left: 4px solid #dfe2e5;
  padding-left: 1em;
  margin-left: 0;
  color: #6a737d;
}

.markdown-preview ul,
.markdown-preview ol {
  padding-left: 2em;
  margin-bottom: 1em;
}

.markdown-preview table {
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 1em;
}

.markdown-preview th,
.markdown-preview td {
  border: 1px solid #dfe2e5;
  padding: 0.5em 1em;
}

.markdown-preview th {
  background-color: #f6f8fa;
}

.actions {
  display: flex;
  gap: 10px;
}

/* 目录侧边栏 */
.toc-sidebar {
  width: 280px;
  border-left: 1px solid #e6e6e6;
  background-color: #fafafa;
  display: flex;
  flex-direction: column;
}

.toc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e6e6e6;
  background-color: #fff;
}

.toc-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.toc-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.toc-item {
  padding: 6px 16px;
  margin-bottom: 4px;
  transition: all 0.2s;
}

.toc-item:hover {
  background-color: #f0f0f0;
}

.toc-item a {
  color: #606266;
  text-decoration: none;
  font-size: 14px;
  display: block;
  transition: color 0.2s;
}

.toc-item a:hover {
  color: #409eff;
}

.toc-item.level-1 {
  font-weight: 600;
}

.toc-item.level-2 {
  font-weight: 500;
}

.toc-item.level-3,
.toc-item.level-4,
.toc-item.level-5,
.toc-item.level-6 {
  font-weight: 400;
  color: #909399;
}

.toc-empty {
  padding: 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}

/* 目录切换按钮 */
.toc-toggle {
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 10;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .toc-sidebar {
    width: 240px;
  }
}

@media (max-width: 992px) {
  .toc-sidebar {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: 100;
    box-shadow: -2px 0 8px rgba(0, 0, 0, 0.1);
  }
}
</style>