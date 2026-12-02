import { toast } from 'vue-sonner'

export const useToast = () => ({
  info: (message: string) => toast(message),
  error: (message: string) => toast.error(message, { duration: 7000 }),
})
