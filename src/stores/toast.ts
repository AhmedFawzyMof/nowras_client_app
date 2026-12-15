import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {
  const message = ref('')
  const icon = ref('check_circle')
  let timer: ReturnType<typeof setTimeout> | undefined

  function show(msg: string, iconName = 'check_circle'): void {
    message.value = msg
    icon.value = iconName
    clearTimeout(timer)
    timer = setTimeout(() => (message.value = ''), 2600)
  }

  return { message, icon, show }
})
