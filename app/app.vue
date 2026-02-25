<template>
  <div class="min-h-screen bg-gray-100 p-4 md:p-8 font-sans">
    <div class="max-w-3xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
      
      <div class="bg-green-600 text-white p-6 text-center">
        <h1 class="text-2xl font-bold">六大水庫資金流向分析</h1>
        <p class="text-sm mt-2 opacity-80">資料接收與歷史紀錄查詢</p>
      </div>

      <div class="p-6">
        <div class="mb-6 p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
          <label class="block text-gray-700 font-bold mb-2">匯入最新的 JSON 分析檔</label>
          <input 
            type="file" 
            accept=".json" 
            @change="handleFileUpload" 
            class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 cursor-pointer"
          />
          <p v-if="uploadStatus" class="mt-2 text-sm text-green-600 font-bold">{{ uploadStatus }}</p>
        </div>

        <div class="mb-4">
          <label class="block text-gray-700 font-bold mb-2">選擇歷史分析紀錄</label>
          <select 
            v-model="selectedRecordId" 
            @change="displaySelectedRecord"
            class="w-full border border-gray-300 rounded-lg p-3 bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="" disabled>-- 請選擇歷史紀錄 --</option>
            <option v-for="record in records" :key="record.id" :value="record.id">
              {{ record.timestamp }}
            </option>
          </select>
        </div>

        <div v-if="currentContent" class="mt-6 bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h2 class="text-lg font-bold text-gray-800 mb-3 border-b pb-2">分析報告內容</h2>
          <pre class="whitespace-pre-wrap text-gray-700 text-sm md:text-base leading-relaxed font-mono">{{ currentContent }}</pre>
        </div>
        <div v-else class="mt-6 text-center text-gray-400 py-10">
          請從上方選擇一筆紀錄或上傳新資料以顯示內容。
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
const supabase = useSupabaseClient()

const records = ref([])
const selectedRecordId = ref('')
const currentContent = ref('')
const uploadStatus = ref('')

// 載入歷史紀錄
const fetchRecords = async () => {
  const { data, error } = await supabase
    .from('analyses')
    .select('id, timestamp, content')
    .order('created_at', { ascending: false }) // 最新的在最上面
  
  if (error) {
    console.error('讀取錯誤:', error)
  } else {
    records.value = data
    if (data.length > 0 && !selectedRecordId.value) {
      // 預設選取最新的一筆
      selectedRecordId.value = data[0].id
      currentContent.value = data[0].content
    }
  }
}

// 切換下拉選單時顯示內容
const displaySelectedRecord = () => {
  const record = records.value.find(r => r.id === selectedRecordId.value)
  if (record) {
    currentContent.value = record.content
  }
}

// 處理 JSON 檔案上傳
const handleFileUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const json = JSON.parse(e.target.result)
      
      if (!json.timestamp || !json.content) {
        alert('JSON 格式錯誤！缺少 timestamp 或 content 欄位。')
        return
      }

      uploadStatus.value = '上傳中...'

      // 寫入 Supabase
      const { data, error } = await supabase
        .from('analyses')
        .insert([
          { timestamp: json.timestamp, content: json.content }
        ])
        .select()

      if (error) throw error

      uploadStatus.value = '上傳成功！'
      event.target.value = '' // 清空 input
      
      // 重新拉取資料並顯示最新上傳的這筆
      await fetchRecords()
      if(data && data[0]){
          selectedRecordId.value = data[0].id
          currentContent.value = data[0].content
      }

      setTimeout(() => uploadStatus.value = '', 3000)

    } catch (err) {
      console.error(err)
      alert('解析或上傳失敗：' + err.message)
      uploadStatus.value = ''
    }
  }
  reader.readAsText(file)
}

onMounted(() => {
  fetchRecords()
})
</script>