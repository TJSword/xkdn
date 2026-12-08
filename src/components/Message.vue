<template>
  <div class="message-container" role="status" aria-live="polite">
    <transition-group name="message" tag="div" class="message-list">
      <div v-for="message in messages" :key="message.id" :class="['message-item', message.type]">
        <span class="message-dot" aria-hidden="true"></span>
        <div class="message-content">{{ message.text }}</div>
      </div>
    </transition-group>
  </div>
</template>

<script lang="ts">
  import { defineComponent } from 'vue'
  import type { PropType } from 'vue'
  import type { Message } from '../composables/useMessage'

  export default defineComponent({
      name: 'MessageComponent',
      props: {
          messages: {
              type: Array as PropType<Readonly<Message[]>>,
              required: true
          }
      },
      setup() {
          return {}
      }
  })
</script>

<style scoped>
  .message-container {
      position: fixed;
      top: 24px;
      right: 24px;
      z-index: 12000;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      max-width: calc(100vw - 32px);
      pointer-events: none;
  }

  .message-list {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      width: 100%;
  }

  .message-item {
      --toast-accent: #38bdf8;

      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.82rem 1.1rem;
      margin-bottom: 12px;
      min-width: 240px;
      max-width: 400px;
      color: #eef6ff;
      background: linear-gradient(180deg, rgb(17 28 42 / 94%), rgb(10 17 28 / 96%));
      border: 1px solid color-mix(in srgb, var(--toast-accent) 36%, rgb(148 180 210 / 22%));
      border-left: 3px solid var(--toast-accent);
      border-radius: 12px;
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 10%),
          0 12px 32px rgb(0 0 0 / 48%),
          0 0 18px color-mix(in srgb, var(--toast-accent) 16%, transparent);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: auto;
      box-sizing: border-box;
  }

  .message-item:last-child {
      margin-bottom: 0;
  }

  .message-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--toast-accent);
      box-shadow: 0 0 10px var(--toast-accent);
      flex: 0 0 auto;
  }

  .message-item.info {
      --toast-accent: #38bdf8;
  }

  .message-item.success {
      --toast-accent: #34d399;
  }

  .message-item.warning {
      --toast-accent: #fbbf24;
  }

  .message-item.error {
      --toast-accent: #f87171;
  }

  .message-content {
      font-size: 0.9rem;
      font-weight: 500;
      line-height: 1.45;
      word-break: break-word;
  }

  .message-enter-active,
  .message-leave-active {
      transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .message-enter-from,
  .message-leave-to {
      opacity: 0;
      transform: translate3d(28px, 0, 0) scale(0.97);
  }

  @media (max-width: 640px) {
      .message-container {
          top: 16px;
          right: 16px;
          left: 16px;
          align-items: center;
          max-width: none;
      }

      .message-list {
          align-items: center;
      }

      .message-item {
          min-width: 0;
          width: min(100%, 360px);
          padding: 0.72rem 0.95rem;
      }

      .message-content {
          font-size: 0.85rem;
      }

      .message-enter-from,
      .message-leave-to {
          transform: translate3d(0, -16px, 0) scale(0.97);
      }
  }
</style>