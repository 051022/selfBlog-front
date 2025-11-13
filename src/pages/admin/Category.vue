<template>
  <div>
    <div class="mb-4">
      <!-- 修改这里：将 @click 绑定到 addCategory 方法 -->
      <el-button type="primary" @click="addCategory">添加分类</el-button>
    </div>
    
    <el-table :data="list" border style="width: 100%">
      <el-table-column prop="categoryId" label="ID" width="80" />
      <el-table-column prop="name" label="分类名称" width="150" />
      <el-table-column prop="description" label="描述" />
      <el-table-column prop="articleNum" label="文章数量" width="100">
        <template #default="{ row }">
          <el-tag :type="row.articleNum > 0 ? 'primary' : 'info'">
            {{ row.articleNum }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <el-button type="primary" link @click="edit(row)">编辑</el-button>
          <el-button 
            type="danger" 
            link 
            @click="del(row)"
            :disabled="row.articleNum > 0"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 添加/编辑分类对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="isEditing ? '编辑分类' : '添加分类'"
      width="500px"
    >
      <el-form :model="categoryForm" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="categoryForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入分类描述"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="saveCategory">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref, reactive } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const list = ref([])
const showAddDialog = ref(false)
const isEditing = ref(false)
const formRef = ref()
const currentCategoryId = ref(null)

// 分类表单
const categoryForm = reactive({
  name: '',
  description: ''
})

// 表单验证规则
const rules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 1, max: 20, message: '分类名称长度在 1 到 20 个字符', trigger: 'blur' }
  ]
}

// 获取分类列表
const fetchCategories = async () => {
  try {
    const response = await request.get('/categories')
    list.value = response.data.data
  } catch (error) {
    console.error('获取分类列表失败:', error)
    ElMessage.error('获取分类列表失败')
  }
}

// 重置表单
const resetForm = () => {
  categoryForm.name = ''
  categoryForm.description = ''
  currentCategoryId.value = null
  isEditing.value = false
  if (formRef.value) {
    formRef.value.clearValidate()
  }
}

// 添加分类
const addCategory = () => {
  resetForm()
  showAddDialog.value = true
}

// 编辑分类
const edit = (row) => {
  resetForm()
  isEditing.value = true
  currentCategoryId.value = row.categoryId
  categoryForm.name = row.name
  categoryForm.description = row.description || ''
  showAddDialog.value = true
}

// 保存分类（添加或编辑）
const saveCategory = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    
    if (isEditing.value) {
      // 编辑分类
      await request.put(`/categories/${currentCategoryId.value}`, categoryForm)
      ElMessage.success('分类更新成功')
    } else {
      // 添加分类
      await request.post('/categories', categoryForm)
      ElMessage.success('分类添加成功')
    }
    
    showAddDialog.value = false
    fetchCategories() // 刷新列表
  } catch (error) {
    if (error.errors) {
      // 表单验证错误
      return
    }
    console.error('保存分类失败:', error)
    ElMessage.error('保存分类失败')
  }
}

// 删除分类
const del = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除分类 "${row.name}" 吗？此操作不可恢复！`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    await request.delete(`/categories/${row.categoryId}`)
    ElMessage.success('删除成功')
    fetchCategories() // 刷新列表
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  fetchCategories()
})
</script>

<style scoped>
.mb-4 {
  margin-bottom: 1rem;
}
</style>