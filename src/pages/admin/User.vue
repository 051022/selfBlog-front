<template>
  <div>
    <div class="mb-4">
      <el-button type="primary" @click="showAddDialog = true">添加用户</el-button>
      <el-button @click="refreshList">刷新</el-button>
    </div>
    
    <el-table :data="list" border style="width: 100%" v-loading="loading">
      <el-table-column prop="userId" label="ID" width="80" />
      <el-table-column prop="name" label="用户名" width="120" />
      <el-table-column prop="email" label="邮箱" width="200" />
      <el-table-column prop="nickname" label="昵称" width="120">
        <template #default="{ row }">
          {{ row.nickname || '未设置' }}
        </template>
      </el-table-column>
      <el-table-column prop="avatar" label="头像" width="80">
        <template #default="{ row }">
          <el-avatar 
            v-if="row.avatar" 
            :size="40" 
            :src="row.avatar" 
            :alt="row.nickname || row.name"
          />
          <el-avatar v-else :size="40">
            {{ (row.nickname || row.name).charAt(0) }}
          </el-avatar>
        </template>
      </el-table-column>
      <el-table-column prop="role" label="角色" width="100">
        <template #default="{ row }">
          <el-tag :type="getRoleType(row.role)">
            {{ getRoleText(row.role) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="description" label="描述">
        <template #default="{ row }">
          {{ row.description || '暂无描述' }}
        </template>
      </el-table-column>
      <el-table-column prop="createdTime" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.createdTime) }}
        </template>
      </el-table-column>
      <el-table-column prop="updatedTime" label="更新时间" width="180">
        <template #default="{ row }">
          {{ formatDate(row.updatedTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="edit(row)">编辑</el-button>
          <el-button 
            type="danger" 
            link 
            @click="del(row)"
            :disabled="row.userId === currentUser?.userId"
          >
            删除
          </el-button>
          <el-button type="warning" link @click="resetPassword(row)">重置密码</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 添加/编辑用户对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="isEditing ? '编辑用户' : '添加用户'"
      width="600px"
    >
      <el-form :model="userForm" :rules="rules" ref="formRef" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="12">
            <!-- 重要：改为 name -->
            <el-form-item label="用户名" prop="name">
              <el-input v-model="userForm.name" placeholder="请输入用户名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="userForm.email" placeholder="请输入邮箱" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="userForm.nickname" placeholder="请输入昵称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="角色" prop="role">
              <el-select v-model="userForm.role" placeholder="请选择角色" style="width: 100%">
                <el-option label="作者" value="author" />
                <el-option label="访客" value="visitor" />
                <el-option label="管理员" value="admin" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="头像" prop="avatar">
          <el-input v-model="userForm.avatar" placeholder="请输入头像URL" />
        </el-form-item>
        
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="userForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入用户描述"
          />
        </el-form-item>
        
        <el-form-item v-if="!isEditing" label="密码" prop="password">
          <el-input 
            v-model="userForm.password" 
            type="password" 
            placeholder="请输入密码" 
            show-password 
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="saveUser" :loading="saving">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码对话框 -->
    <el-dialog
      v-model="showResetPasswordDialog"
      title="重置密码"
      width="400px"
    >
      <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" label-width="80px">
        <el-form-item label="新密码" prop="newPassword">
          <el-input 
            v-model="passwordForm.newPassword" 
            type="password" 
            placeholder="请输入新密码" 
            show-password 
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input 
            v-model="passwordForm.confirmPassword" 
            type="password" 
            placeholder="请再次输入密码" 
            show-password 
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showResetPasswordDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmResetPassword" :loading="resettingPassword">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref, reactive } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const list = ref([])
const loading = ref(false)
const saving = ref(false)
const resettingPassword = ref(false)
const showAddDialog = ref(false)
const showResetPasswordDialog = ref(false)
const isEditing = ref(false)
const formRef = ref()
const passwordFormRef = ref()
const currentUserId = ref(null)
const resetPasswordUserId = ref(null)
const currentUser = ref(null)

// 用户表单 - 重要：使用 name 而不是 username
const userForm = reactive({
  name: '', // 改为 name
  email: '',
  nickname: '',
  avatar: '',
  role: '',
  description: '',
  password: ''
})

// 密码表单
const passwordForm = reactive({
  newPassword: '',
  confirmPassword: ''
})

// 表单验证规则 - 重要：使用 name 而不是 username
const rules = {
  name: [ // 改为 name
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 20, message: '用户名长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ],
  role: [
    { required: true, message: '请选择用户角色', trigger: 'change' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少为 6 个字符', trigger: 'blur' }
  ]
}

// 密码验证规则
const passwordRules = {
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少为 6 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { 
      validator: (rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 获取用户列表
const fetchUsers = async () => {
  loading.value = true
  try {
    const response = await request.get('/users')
    
    // 更灵活的数据解析
    if (response.data && Array.isArray(response.data)) {
      list.value = response.data
    } else if (response.data && response.data.data) {
      list.value = response.data.data
    } else if (Array.isArray(response)) {
      list.value = response
    } else {
      console.error('用户数据格式错误:', response)
      ElMessage.error('获取用户列表失败: 数据格式错误')
    }
  } catch (error) {
    console.error('获取用户列表失败:', error)
    if (error.response) {
      ElMessage.error(`获取用户列表失败: ${error.response.status} ${error.response.statusText}`)
    } else {
      ElMessage.error('获取用户列表失败')
    }
  } finally {
    loading.value = false
  }
}

// 刷新列表
const refreshList = () => {
  fetchUsers()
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

// 获取角色类型
const getRoleType = (role) => {
  const roleMap = {
    'admin': 'danger',
    'author': 'primary',
    'visitor': 'info'
  }
  return roleMap[role] || 'info'
}

// 获取角色文本
const getRoleText = (role) => {
  const roleMap = {
    'admin': '管理员',
    'author': '作者',
    'visitor': '访客'
  }
  return roleMap[role] || '未知'
}

// 重置表单 
const resetForm = () => {
  userForm.name = '' 
  userForm.email = ''
  userForm.nickname = ''
  userForm.avatar = ''
  userForm.role = ''
  userForm.description = ''
  userForm.password = ''
  currentUserId.value = null
  isEditing.value = false
  if (formRef.value) {
    formRef.value.clearValidate()
  }
}

// 编辑用户
const edit = (row) => {
  resetForm()
  isEditing.value = true
  currentUserId.value = row.userId
  userForm.name = row.name 
  userForm.email = row.email
  userForm.nickname = row.nickname || ''
  userForm.avatar = row.avatar || ''
  userForm.role = row.role || ''
  userForm.description = row.description || ''
  showAddDialog.value = true
}

// 保存用户 
const saveUser = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    saving.value = true
    
    // 深拷贝表单数据
    const submitData = JSON.parse(JSON.stringify(userForm))
    
    let response
    if (isEditing.value) {
      // 编辑用户 - 不更新密码
      const { password, ...updateData } = submitData
      response = await request.put(`/users/${currentUserId.value}`, updateData)
    } else {
      // 添加用户
      response = await request.post('/users', submitData)
    }
    
   
    // 强制刷新列表，确保看到最新数据
    setTimeout(() => {
      fetchUsers()
    }, 500)
    
    ElMessage.success(isEditing.value ? '用户更新成功' : '用户添加成功')
    showAddDialog.value = false
    
  } catch (error) {
    console.error('❌ 保存用户失败:', error)
    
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
        case 409:
          ElMessage.error(data?.message || '用户名或邮箱已存在')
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
    saving.value = false
  }
}

// 删除用户
const del = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户 "${row.name}" 吗？此操作不可恢复！`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    await request.delete(`/users/${row.userId}`)
    ElMessage.success('删除成功')
    fetchUsers()
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 重置密码
const resetPassword = (row) => {
  resetPasswordUserId.value = row.userId
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  showResetPasswordDialog.value = true
}

// 确认重置密码
const confirmResetPassword = async () => {
  if (!passwordFormRef.value) return
  
  try {
    await passwordFormRef.value.validate()
    resettingPassword.value = true
    
    const response = await request.post('/auth/change-password', {
      password: passwordForm.newPassword
    })
    
    
    ElMessage.success('密码重置成功')
    showResetPasswordDialog.value = false
  } catch (error) {
    if (error.errors) {
      // 表单验证错误
      return
    }
    console.error('重置密码失败:', error)
    if (error.response?.data?.message) {
      ElMessage.error(`重置密码失败: ${error.response.data.message}`)
    } else {
      ElMessage.error('重置密码失败')
    }
  } finally {
    resettingPassword.value = false
  }
}

// 获取当前用户信息
const getCurrentUser = () => {
  // 从 localStorage 获取当前用户信息
  const userStr = localStorage.getItem('user')
  if (userStr) {
    try {
      currentUser.value = JSON.parse(userStr)
    } catch (e) {
      console.error('解析用户信息失败:', e)
    }
  }
}

onMounted(() => {
  fetchUsers()
  getCurrentUser()
})
</script>

<style scoped>
.mb-4 {
  margin-bottom: 1rem;
}
</style>