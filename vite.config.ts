import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 相对路径：打包结果放到任何域名、任何子目录下都能直接打开
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      // 以项目根目录为准，和 tsconfig.json 里的 paths 对应
      '@': '/src',
    },
  },
  server: {
    port: 3000,
    open: true,
    // 测试截图和打包结果不用盯着：文件正在写的时候去盯，Windows 上开发服务器会崩
    watch: { ignored: ['**/tools/shots/**', '**/dist/**', '**/public/voice/**'] },
  },
})
