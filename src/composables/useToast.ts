import { sileo } from 'sileo-vue'

/** One place for every notification. Titles are short; the longer explanation goes in the description. */
export const toast = {
  success: (title: string) => sileo.success({ title }),
  info: (title: string) => sileo.info({ title }),
  error: (description: string) => sileo.error({ title: 'Something went wrong', description, duration: 7000 }),
}

export const useToast = () => toast
