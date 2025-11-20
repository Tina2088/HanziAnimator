import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Fix: Use '.' instead of process.cwd() to avoid TypeScript error "Property 'cwd' does not exist on type 'Process'"
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react()],
    define: {
      // 这行代码非常关键：它允许在前端代码中使用 process.env.API_KEY
      // 在 Vercel 构建时，它会被替换为你在 Vercel 后台设置的真实 Key
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    }
  };
});