<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="modal-backdrop account-modal-backdrop" @click="handleClose">
      <div class="modal-content account-modal-content password-modal-content" @click.stop>
        <div class="modal-header account-modal-header">
          <h3>修改密码</h3>
          <button class="modal-close-button" @click="handleClose">×</button>
        </div>
        <div class="modal-body">
          <p class="account-modal-intro">设置新的登录密码，长度不少于 6 位。</p>
          <form @submit.prevent="handlePasswordChange">
            <div class="form-group">
              <label for="currentPassword" class="input-label">当前密码</label>
              <input
                type="password"
                id="currentPassword"
                class="input-field"
                v-model="passwordData.currentPassword"
                placeholder=" "
                autocomplete="current-password"
                required
              >
            </div>
            <div class="form-group">
              <label for="newPassword" class="input-label">新密码</label>
              <input
                type="password"
                id="newPassword"
                class="input-field"
                v-model="passwordData.newPassword"
                placeholder=" "
                autocomplete="new-password"
                required
              >
            </div>
            <div class="form-group">
              <label for="confirmNewPassword" class="input-label">确认新密码</label>
              <input
                type="password"
                id="confirmNewPassword"
                class="input-field"
                v-model="passwordData.confirmNewPassword"
                placeholder=" "
                autocomplete="new-password"
                required
              >
            </div>
            <button type="submit" class="submit-btn">确认修改</button>
          </form>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { inject, reactive, watch } from 'vue'
import { useUserStore } from '@/store/user'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const showMessage: any = inject('showMessage')
const userStore = useUserStore()

const passwordData = reactive({
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: ''
})

const resetFields = () => {
  passwordData.currentPassword = ''
  passwordData.newPassword = ''
  passwordData.confirmNewPassword = ''
}

watch(
  () => props.visible,
  visible => {
    if (!visible) resetFields()
  }
)

const handleClose = () => {
  resetFields()
  emit('close')
}

const handlePasswordChange = async () => {
  if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmNewPassword) {
    showMessage('请填写所有字段！', 'error')
    return
  }
  if (passwordData.newPassword !== passwordData.confirmNewPassword) {
    showMessage('两次输入的新密码不一致！', 'error')
    return
  }
  if (passwordData.newPassword.length < 6) {
    showMessage('新密码长度不能少于6位！', 'error')
    return
  }

  try {
    showMessage('正在修改密码...', 'info')
    await userStore.updatePassword({
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword
    })
    showMessage('密码修改成功！', 'success')
    handleClose()
  } catch (error: any) {
    console.error('修改密码失败:', error)
    showMessage(error.message || '修改密码失败，请检查当前密码是否正确', 'error')
  }
}
</script>
