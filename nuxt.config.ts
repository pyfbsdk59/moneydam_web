export default defineNuxtConfig({
  modules: ['@nuxtjs/supabase', '@nuxtjs/tailwindcss'],
  supabase: {
    redirect: false // 這裡關閉預設的登入重導向，因為我們是公開頁面
  }
})