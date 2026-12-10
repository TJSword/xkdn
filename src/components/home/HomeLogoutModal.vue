<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="modal-backdrop account-modal-backdrop" @click="handleClose" @keydown.esc="handleClose">
      <section
        class="modal-content account-modal-content logout-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        @click.stop
      >
        <div class="modal-header account-modal-header">
          <h3 id="logout-modal-title">退出登录</h3>
          <button type="button" class="modal-close-button" aria-label="关闭退出登录弹窗" :disabled="isLoggingOut" @click="handleClose">×</button>
        </div>
        <div class="modal-body notification-intro-body">
          <p>确定退出当前账号？退出后可使用其他账号登录。</p>
          <div class="notification-intro-actions">
            <button type="button" class="notification-intro-secondary" :disabled="isLoggingOut" @click="handleClose">
              取消
            </button>
            <button type="button" class="notification-intro-primary" :disabled="isLoggingOut" @click="emit('confirm')">
              {{ isLoggingOut ? '正在退出…' : '确认退出' }}
            </button>
          </div>
        </div>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const props = defineProps<{
  visible: boolean
  isLoggingOut: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm'): void
}>()

const handleClose = () => {
  if (!props.isLoggingOut) emit('close')
}
</script>
