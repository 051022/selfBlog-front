<template>
  <div class="h-full flex-center">
    <el-card class="w-96">
      <template #header>管理员登录</template>
      <el-form @submit.prevent="handleLogin">
        <el-form-item label="账号">
          <el-input v-model="form.username" placeholder="请输入账号" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-button native-type="submit" type="primary" class="w-full">登录</el-button>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'

const auth = useAuthStore()
const router = useRouter()
const form = reactive({ username: '', password: '' })

async function handleLogin() {
  try {
    const res = await request.post('/auth/login', form)
   
    
    const token = res.data.data?.token
    if (!token) {
      ElMessage.error('登录失败：未返回 token')
      return
    }
    
    auth.setToken(token)
    ElMessage.success('登录成功')
    router.replace('/admin/dashboard')
  } catch (e) {
    console.error('登录失败', e)
    ElMessage.error(e.response?.data?.message || '登录失败')
  }
}
</script>