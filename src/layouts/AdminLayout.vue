<template>
  <el-container class="h-screen">
    <el-aside width="200px" class="bg-gray-800 text-white">
      <div class="p-4 text-center border-b border-gray-700">博客后台</div>
      <el-menu 
        router 
        :default-active="$route.path" 
        background-color="#2d3748" 
        text-color="#fff"
        active-text-color="#409EFF"
        style="height: 100vh;"
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><Odometer /></el-icon>
          <span>仪表盘</span>
        </el-menu-item>
        <el-menu-item index="/admin/articles">
          <el-icon><Document /></el-icon>
          <span>文章管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/categories">
          <el-icon><Folder /></el-icon>
          <span>分类管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/settings">
          <el-icon><Setting /></el-icon>
          <span>系统设置</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="flex items-center justify-between bg-white shadow px-6" style="height: 60px;">
        <div class="flex-1"></div>
        <div class="flex items-center space-x-4">
          <!-- 用户信息下拉菜单 -->
          <el-dropdown @command="handleUserCommand" trigger="hover">
            <span class="flex items-center cursor-pointer">
              <el-avatar 
                :size="32" 
                :src="getFullAvatarUrl(userInfo?.avatar) || defaultAvatar"
                class="mr-2"
              />
              <span class="text-gray-700">{{ userInfo?.nickname || userInfo?.username }}</span>
              <el-icon class="ml-1"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>
                  个人信息
                </el-dropdown-item>
                <el-dropdown-item command="changePassword">
                  <el-icon><Lock /></el-icon>
                  修改密码
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="p-4"><router-view /></el-main>
    </el-container>
  </el-container>

  <!-- 修改个人信息对话框 -->
  <el-dialog
    v-model="profileDialogVisible"
    title="修改个人信息"
    width="500px"
    :before-close="handleProfileDialogClose"
  >
    <el-form
      ref="profileFormRef"
      :model="profileForm"
      :rules="profileRules"
      label-width="80px"
    >
      <el-form-item label="昵称" prop="nickname">
        <el-input v-model="profileForm.nickname" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="profileForm.email" />
      </el-form-item>
      <el-form-item label="头像" prop="avatar">
        <div class="flex items-center space-x-4">
          <el-avatar 
            :size="60" 
            :src="getFullAvatarUrl(profileForm.avatar) || defaultAvatar"
            class="flex-shrink-0"
          />
          <div class="flex-1">
            <el-upload
              class="avatar-uploader"
              action="#"
              :show-file-list="false"
              :before-upload="beforeAvatarUpload"
              :http-request="handleAvatarUpload"
              :disabled="uploading"
            >
              <el-button type="primary" size="small" :loading="uploading">
                {{ uploading ? '上传中...' : '选择图片' }}
              </el-button>
              <template #tip>
                <div class="el-upload__tip text-xs text-gray-500 mt-1">
                  支持 JPG、PNG 格式，大小不超过 2MB
                </div>
              </template>
            </el-upload>
          
          </div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="profileDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleUpdateProfile" :loading="profileLoading">
        保存
      </el-button>
    </template>
  </el-dialog>

  <!-- 修改密码对话框 -->
  <el-dialog
    v-model="passwordDialogVisible"
    title="修改密码"
    width="400px"
    :before-close="handlePasswordDialogClose"
  >
    <el-form
      ref="passwordFormRef"
      :model="passwordForm"
      :rules="passwordRules"
      label-width="80px"
    >
      <el-form-item label="旧密码" prop="oldPassword">
        <el-input 
          v-model="passwordForm.oldPassword" 
          type="password" 
          show-password 
        />
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword">
        <el-input 
          v-model="passwordForm.newPassword" 
          type="password" 
          show-password 
        />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input 
          v-model="passwordForm.confirmPassword" 
          type="password" 
          show-password 
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="passwordDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleChangePassword" :loading="passwordLoading">
        修改
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'
import {
  Odometer,
  Document,
  Folder,
  User,
  Setting,
  ArrowDown,
  Lock,
  SwitchButton
} from '@element-plus/icons-vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

// 默认头像
const defaultAvatar = '/default-avatar.png'

// 用户信息
const userInfo = ref(null)

// 对话框状态
const profileDialogVisible = ref(false)
const passwordDialogVisible = ref(false)
const profileLoading = ref(false)
const passwordLoading = ref(false)
const uploading = ref(false) // 添加上传状态变量

// 表单引用
const profileFormRef = ref()
const passwordFormRef = ref()

// 个人信息表单
const profileForm = reactive({
  nickname: '',
  email: '',
  avatar: ''
})

// 密码表单
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 表单验证规则
const profileRules = {
  nickname: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { min: 2, max: 20, message: '昵称长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
}

const passwordRules = {
  oldPassword: [
    { required: true, message: '请输入旧密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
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

// 创建axios实例
const api = axios.create({
  baseURL: 'http://localhost:8080',
  timeout: 10000
})

// 请求拦截器，自动添加token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器，处理通用错误
api.interceptors.response.use(
  response => {
    return response
  },
  error => {
    if (error.response?.status === 401) {
      ElMessage.error('登录已过期，请重新登录')
      auth.clear()
      router.push('/admin/login')
    }
    return Promise.reject(error)
  }
)

// 获取完整头像URL
const getFullAvatarUrl = (avatarPath) => {
  if (!avatarPath) return ''
  if (avatarPath.startsWith('http')) return avatarPath
  if (avatarPath.startsWith('/uploads/')) return `http://localhost:8080${avatarPath}`
  return avatarPath
}

// 头像上传前的验证
const beforeAvatarUpload = (file) => {
  const isJPGOrPNG = file.type === 'image/jpeg' || file.type === 'image/png'
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isJPGOrPNG) {
    ElMessage.error('头像图片只能是 JPG 或 PNG 格式!')
    return false
  }
  if (!isLt2M) {
    ElMessage.error('头像图片大小不能超过 2MB!')
    return false
  }
  return true
}

// 处理头像上传
const handleAvatarUpload = async (options) => {
  const file = options.file
  uploading.value = true
  
  try {
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await api.post('/api/upload/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    if (response.data.success) {
      profileForm.avatar = response.data.data
      ElMessage.success('头像上传成功')
    } else {
      ElMessage.error(response.data.message || '头像上传失败')
    }
  } catch (error) {
    console.error('头像上传失败:', error)
    if (error.response?.data?.message) {
      ElMessage.error(`头像上传失败: ${error.response.data.message}`)
    } else {
      ElMessage.error('头像上传失败')
    }
  } finally {
    uploading.value = false
  }
}

// 获取用户信息
const fetchUserInfo = async () => {
  try {
    const response = await api.get('/api/users/profile')
    if (response.data.success) {
      userInfo.value = response.data.data
      // 填充个人信息表单
      Object.assign(profileForm, {
        nickname: response.data.data.nickname || '',
        email: response.data.data.email || '',
        avatar: response.data.data.avatar || ''
      })
    } else {
      ElMessage.error('获取用户信息失败')
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    ElMessage.error('获取用户信息失败')
  }
}

// 更新个人信息
const updateProfile = async (profileData) => {
  try {
    const response = await api.put('/api/users/profile', profileData)
    return response.data
  } catch (error) {
    console.error('更新个人信息失败:', error)
    throw error
  }
}

// 修改密码
const changePassword = async (passwordData) => {
  try {
    const response = await api.post('/api/auth/change-password', passwordData)
    return response.data
  } catch (error) {
    console.error('修改密码失败:', error)
    throw error
  }
}

// 用户下拉菜单命令处理
const handleUserCommand = (command) => {
  switch (command) {
    case 'profile':
      profileDialogVisible.value = true
      break
    case 'changePassword':
      passwordDialogVisible.value = true
      break
    case 'logout':
      handleLogout()
      break
  }
}

// 更新个人信息
const handleUpdateProfile = async () => {
  try {
    await profileFormRef.value.validate()
    profileLoading.value = true
    
    const response = await updateProfile(profileForm)
    if (response.success) {
      ElMessage.success('个人信息更新成功')
      profileDialogVisible.value = false
      // 重新获取用户信息
      await fetchUserInfo()
    } else {
      ElMessage.error(response.message || '更新失败')
    }
  } catch (error) {
    console.error('更新个人信息失败:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else {
      ElMessage.error('更新失败')
    }
  } finally {
    profileLoading.value = false
  }
}

// 修改密码
const handleChangePassword = async () => {
  try {
    await passwordFormRef.value.validate()
    passwordLoading.value = true
    
    const response = await changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    
    if (response.success) {
      ElMessage.success('密码修改成功')
      passwordDialogVisible.value = false
      // 重置密码表单
      Object.assign(passwordForm, {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      })
    } else {
      ElMessage.error(response.message || '密码修改失败')
    }
  } catch (error) {
    console.error('修改密码失败:', error)
    if (error.response?.data?.message) {
      ElMessage.error(error.response.data.message)
    } else {
      ElMessage.error('修改密码失败')
    }
  } finally {
    passwordLoading.value = false
  }
}

// 对话框关闭处理
const handleProfileDialogClose = () => {
  profileFormRef.value?.clearValidate()
  profileDialogVisible.value = false
}

const handlePasswordDialogClose = () => {
  passwordFormRef.value?.clearValidate()
  passwordDialogVisible.value = false
  // 重置密码表单
  Object.assign(passwordForm, {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
}

// 退出登录
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要退出登录吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    // 清除认证信息
    auth.clear()
    localStorage.removeItem('token')
    
    ElMessage.success('退出成功')
    router.push('/admin/login')
    
  } catch (error) {
    if (error === 'cancel') {
      console.log('用户取消退出')
    } else {
      console.error('退出失败:', error)
      ElMessage.error('退出失败')
    }
  }
}

// 组件挂载时获取用户信息
onMounted(() => {
  fetchUserInfo()
})
</script>

<style scoped>
.el-header {
  border-bottom: 1px solid #e4e7ed;
}

.avatar-uploader {
  display: block;
}
</style>