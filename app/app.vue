<template>
  <div class="min-h-screen bg-gray-100 p-4 md:p-8 font-sans">
    <div class="max-w-3xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
      
      <div class="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 text-center shadow-inner">
        <h1 class="text-2xl font-bold tracking-wide">六大水庫資金流向分析</h1>
        <p class="text-sm mt-2 text-teal-100">總體經濟監測儀表板</p>
      </div>

      <div class="p-4 md:p-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-xl border border-gray-200">
          <div>
            <label class="block text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">匯入新分析</label>
            <input 
              type="file" 
              accept=".json" 
              @change="handleFileUpload" 
              class="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer"
            />
            <p v-if="uploadStatus" class="mt-1 text-xs text-teal-600 font-bold">{{ uploadStatus }}</p>
          </div>
          <div>
            <label class="block text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">歷史紀錄</label>
            <select 
              v-model="selectedRecordId" 
              @change="displaySelectedRecord"
              class="w-full border border-gray-300 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
            >
              <option value="" disabled>-- 選擇報告 --</option>
              <option v-for="record in records" :key="record.id" :value="record.id">
                {{ record.timestamp }}
              </option>
            </select>
          </div>
        </div>

        <div v-if="currentContent" class="flex justify-center space-x-2 mb-6 bg-gray-200 p-1 rounded-lg w-fit mx-auto">
          <button @click="viewMode = 'gui'" :class="viewMode === 'gui' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'" class="px-5 py-2 rounded-md font-bold text-sm transition-all duration-200">📊 視覺儀表板</button>
          <button @click="viewMode = 'text'" :class="viewMode === 'text' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'" class="px-5 py-2 rounded-md font-bold text-sm transition-all duration-200">📝 原始文字</button>
        </div>

        <div v-if="!currentContent" class="text-center text-gray-400 py-16 flex flex-col items-center">
          <svg class="w-12 h-12 mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
          <p>請上傳 JSON 或選擇歷史紀錄</p>
        </div>

        <div v-else-if="viewMode === 'gui' && parsedData" class="space-y-6 animate-fade-in">
          
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div v-for="(item, index) in parsedData.reservoirs" :key="index"
                 class="relative p-5 rounded-2xl border-l-4 shadow-sm bg-white hover:shadow-md transition-shadow duration-300"
                 :class="item.isGoodForStock ? 'border-emerald-500' : 'border-rose-500'">
              
              <div class="flex justify-between items-start mb-2">
                <div class="flex items-center space-x-3">
                  <span class="text-3xl bg-gray-50 p-2 rounded-xl">{{ item.icon }}</span>
                  <h3 class="font-bold text-gray-800 text-lg">{{ item.name }}</h3>
                </div>
                <span class="text-xs font-bold px-2 py-1.5 rounded-md"
                      :class="item.isGoodForStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'">
                  {{ item.status.split('(')[0] }}
                </span>
              </div>
              
              <div class="mt-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <p class="text-sm font-mono text-gray-600 break-words">{{ item.value }}</p>
                <p class="text-xs text-gray-400 mt-2 italic">{{ item.status }}</p>
              </div>
            </div>
          </div>

          <div class="mt-8 p-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-100 border border-indigo-200 text-center shadow-sm">
            <h2 class="text-xl font-black text-indigo-900 mb-3 flex items-center justify-center gap-2">
              <span>🎯</span> 綜合判定結論
            </h2>
            <p class="text-indigo-800 font-medium leading-relaxed md:text-lg">
              {{ parsedData.conclusion }}
            </p>
          </div>
        </div>

        <div v-else-if="viewMode === 'text'" class="bg-gray-800 p-5 rounded-xl shadow-inner overflow-x-auto animate-fade-in">
          <pre class="text-green-400 text-xs md:text-sm leading-relaxed font-mono whitespace-pre-wrap">{{ currentContent }}</pre>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
const supabase = useSupabaseClient()

const records = ref([])
const selectedRecordId = ref('')
const currentContent = ref('')
const uploadStatus = ref('')
const viewMode = ref('gui') // 預設顯示儀表板

// === 核心魔法：解析 Python 輸出的純文字 ===
const parsedData = computed(() => {
  if (!currentContent.value) return null
  const lines = currentContent.value.split('\n')

  // 輔助函式：根據關鍵字尋找數據行與判定行
// === 輔助函式：根據關鍵字尋找數據行與判定行 (增強版) ===
  const extract = (keyword) => {
    let result = { value: '無數據', status: '未知狀態', isGoodForStock: false }
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(keyword)) {
        
        // 找到標題後，往下最多掃描 10 行，尋找真正的數據行
        for (let j = 1; j <= 10; j++) {
          if (i + j < lines.length && lines[i+j].includes('| 判定:')) {
            const parts = lines[i+j].split('| 判定:')
            if (parts.length === 2) {
              // 取出數據並去掉箭頭符號
              result.value = parts[0].replace(/->/g, '').trim()
              result.status = parts[1].trim()
              // 判斷邏輯
              result.isGoodForStock = result.status.includes('釋放') || result.status.includes('未吸金')
            }
            break; // 找到數據就停止往下找
          }
        }
        break; // 找到該水庫區塊就停止整個外層迴圈
      }
    }
    return result
  }

  // 擷取結論段落
  let conclusion = "暫無結論數據"
  const conclusionIndex = lines.findIndex(l => l.includes('【資金流向綜合判定】'))
  if (conclusionIndex !== -1 && conclusionIndex + 2 < lines.length) {
     conclusion = lines[conclusionIndex + 1].trim() + " " + lines[conclusionIndex + 2].trim()
  }

  return {
    reservoirs: [
      { name: '外匯市場', icon: '💵', ...extract('[水庫二：外匯市場]') },
      { name: '債券市場', icon: '📜', ...extract('[水庫三：債券市場]') },
      { name: '原物料與通膨', icon: '🛢️', ...extract('[水庫四：原物料/通膨]') },
      { name: '央行與銀行', icon: '🏦', ...extract('[水庫五：央行與銀行體系]') },
      { name: '房地產市場', icon: '🏠', ...extract('[水庫六：房地產市場]') }
    ],
    conclusion
  }
})

// === 資料庫讀取與上傳邏輯 ===
const fetchRecords = async () => {
  const { data, error } = await supabase
    .from('analyses')
    .select('id, timestamp, content')
    .order('created_at', { ascending: false })
  
  if (!error && data) {
    records.value = data
    if (data.length > 0 && !selectedRecordId.value) {
      selectedRecordId.value = data[0].id
      currentContent.value = data[0].content
    }
  }
}

const displaySelectedRecord = () => {
  const record = records.value.find(r => r.id === selectedRecordId.value)
  if (record) currentContent.value = record.content
}

const handleFileUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const json = JSON.parse(e.target.result)
      if (!json.timestamp || !json.content) throw new Error('JSON 格式錯誤')

      uploadStatus.value = '上傳中...'
      const { data, error } = await supabase
        .from('analyses')
        .insert([{ timestamp: json.timestamp, content: json.content }])
        .select()

      if (error) throw error

      uploadStatus.value = '上傳成功！'
      event.target.value = '' 
      
      await fetchRecords()
      if(data && data[0]){
          selectedRecordId.value = data[0].id
          currentContent.value = data[0].content
      }
      setTimeout(() => uploadStatus.value = '', 3000)
    } catch (err) {
      alert('上傳失敗：' + err.message)
      uploadStatus.value = ''
    }
  }
  reader.readAsText(file)
}

onMounted(() => {
  fetchRecords()
})
</script>

<style>
/* 簡單的淡入動畫，讓切換視圖時更滑順 */
.animate-fade-in {
  animation: fadeIn 0.4s ease-in-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>