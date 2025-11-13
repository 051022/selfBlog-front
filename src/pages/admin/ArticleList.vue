<template>
  <div>
    <div class="mb-4">
      <el-button type="primary" @click="$router.push('/admin/write')">写文章</el-button>
      <el-button @click="refreshList">刷新</el-button>
      <el-button type="danger" @click="batchDelete" :disabled="selectedArticles.length === 0">
        批量删除
      </el-button>
    </div>
    
    <el-table 
      :data="list" 
      border 
      style="width: 100%" 
      v-loading="loading"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column label="ID" prop="articleId" width="80" />
      <el-table-column label="标题" min-width="200" prop="title" />
      <el-table-column label="封面" width="80">
        <template #default="{ row }">
          <el-avatar 
            v-if="row.cover" 
            :size="40" 
            :src="row.cover" 
            shape="square"
          />
          <el-avatar v-else :size="40" shape="square">
            <span>无</span>
          </el-avatar>
        </template>
      </el-table-column>
      <el-table-column label="分类" width="120">
        <template #default="{ row }">
          <el-tag>{{ row.categoryName }}</el-tag>
        </template>
      </el-table-column>

      <el-table-column label="作者" width="120" prop="userName" />

      <el-table-column label="发布时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.postTime) }}
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.updatedTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="edit(row)">编辑</el-button>
          <el-button type="danger" link @click="del(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-container mt-4">
      <el-pagination
        v-model:current-page="pagination.current"
        v-model:page-size="pagination.size"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 批量删除确认对话框 -->
    <el-dialog
      v-model="showBatchDialog"
      title="批量删除"
      width="400px"
    >
      <p>确定要删除选中的 {{ selectedArticles.length }} 篇文章吗？此操作不可恢复！</p>
      <template #footer>
        <el-button @click="showBatchDialog = false">取消</el-button>
        <el-button type="danger" @click="confirmBatchDelete">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const list = ref([])
const loading = ref(false)
const showBatchDialog = ref(false)
const selectedArticles = ref([])

// 分页配置
const pagination = reactive({
  current: 1,
  size: 10,
  total: 0
})

// 获取文章列表
const fetchArticles = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.current,
      size: pagination.size
    }
    
    const response = await request.get('/articles/with-details', { params })
    list.value = response.data.data
    console.log(response.data.data);
    
    pagination.total = response.data.total || response.data.data.length
  } catch (error) {
    console.error('获取文章列表失败:', error)
    ElMessage.error('获取文章列表失败')
  } finally {
    loading.value = false
  }
}

// 刷新列表
const refreshList = () => {
  pagination.current = 1
  fetchArticles()
  ElMessage.success('列表已刷新')
}

// 日期格式化
const formatDate = (dateString) => {
  if (!dateString) return '未知'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 编辑文章
const edit = (row) => {
  router.push(`/admin/article/edit/${row.articleId}`)
}

// 删除文章
const del = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除文章 "${row.title}" 吗？此操作不可恢复！`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    await request.delete(`/articles/${row.articleId}`)
    ElMessage.success('删除成功')
    fetchArticles() // 刷新列表
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 选择改变
const handleSelectionChange = (selection) => {
  selectedArticles.value = selection
}

// 批量删除
const batchDelete = () => {
  if (selectedArticles.value.length === 0) {
    ElMessage.warning('请选择要删除的文章')
    return
  }
  showBatchDialog.value = true
}

// 确认批量删除
const confirmBatchDelete = async () => {
  try {
    const articleIds = selectedArticles.value.map(item => item.articleId)
    
    await request.post('/articles/batch-delete', { articleIds })
    ElMessage.success('批量删除成功')
    
    showBatchDialog.value = false
    selectedArticles.value = []
    fetchArticles() // 刷新列表
    
  } catch (error) {
    console.error('批量删除失败:', error)
    ElMessage.error('批量删除失败')
  }
}

// 分页大小改变
const handleSizeChange = (size) => {
  pagination.size = size
  pagination.current = 1
  fetchArticles()
}

// 当前页改变
const handleCurrentChange = (current) => {
  pagination.current = current
  fetchArticles()
}

onMounted(() => {
  fetchArticles()
})
</script>

<style scoped>
.mb-4 {
  margin-bottom: 1rem;
}

.mt-4 {
  margin-top: 1rem;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
}
</style>