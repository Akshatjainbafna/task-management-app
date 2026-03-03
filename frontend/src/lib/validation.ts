import { z } from 'zod'

export const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

const passwordRegex = {
  lower: /[a-z]/,
  upper: /[A-Z]/,
  number: /[0-9]/,
  special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/,
}

function passwordStrength(message: string) {
  return z.string().min(8, 'Password must be at least 8 characters').refine(
    (val) =>
      passwordRegex.lower.test(val) &&
      passwordRegex.upper.test(val) &&
      passwordRegex.number.test(val) &&
      passwordRegex.special.test(val),
    { message }
  )
}

export const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  username: z.string().min(2, 'Username must be at least 2 characters'),
  password: passwordStrength(
    'Password must include a small letter, a capital letter, a number and a special character'
  ),
  full_name: z.string().optional(),
})

export const taskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  due_date: z.string().optional(),
  tags: z.string().optional(),
  assigned_to: z.union([z.string(), z.number()]).optional(),
})

export const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty'),
})

export type LoginForm = z.infer<typeof loginSchema>
export type RegisterForm = z.infer<typeof registerSchema>
export type TaskFormValues = z.infer<typeof taskSchema>
export type CommentFormValues = z.infer<typeof commentSchema>
