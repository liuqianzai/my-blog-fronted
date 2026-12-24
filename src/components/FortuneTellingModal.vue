<template>

    <!-- 铜钱占卜法坛全屏弹窗 (东方金石典雅古韵 · 零AI塑料感) -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="open"
          class="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md select-none overflow-y-auto"
          @click.self="closeModal"
        >
          <!-- 核心神台卡片：暗红紫檀木与古铜金石雅韵，桌面端左右并排，移动端自适应上下堆叠 -->
          <div
            class="relative bg-[#15100f] border border-[#422b22] rounded-2xl p-3 sm:p-5 text-[#e6dcd0] shadow-2xl flex flex-col font-serif select-none w-full max-w-[990px] max-h-[92vh] overflow-y-auto custom-scrollbar my-auto"
            style="box-shadow: 0 28px 64px -15px rgba(0,0,0,0.96), 0 0 0 1px rgba(212, 158, 84, 0.16), inset 0 1px 0 rgba(232, 184, 114, 0.08);"
            @click.stop
          >
            <!-- 顶部雅致标题栏 -->
            <div class="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-[#34211a] shrink-0">
              <!-- 左侧：典籍题铭 -->
              <div class="flex items-baseline gap-2 sm:gap-3">
                <span class="text-base sm:text-lg font-bold tracking-widest text-[#e6bf74]">周易文王课</span>
                <span class="text-[10px] sm:text-xs text-[#9c8474] tracking-wider hidden xs:inline">《火珠林》法 · 三钱成象</span>
              </div>

              <!-- 右侧：卦谱/断语视图切换 + 音效 + 关闭 -->
              <div class="flex items-center gap-1.5 sm:gap-2">
                <!-- 已满六爻时提供【断卦签辞 / 六爻图谱】切换 -->
                <div v-if="todayResult" class="flex items-center rounded-lg bg-[#1d1412] border border-[#422b22] p-0.5 text-xs mr-1 sm:mr-2">
                  <button
                    type="button"
                    @click="rightTab = 'reading'"
                    class="px-2 sm:px-2.5 py-1 rounded font-medium transition-all cursor-pointer text-[11px] sm:text-xs"
                    :class="rightTab === 'reading' ? 'bg-[#c99549] text-[#18100d] font-bold shadow-sm' : 'text-[#9c8474] hover:text-[#e6bf74]'"
                  >
                    断卦签辞
                  </button>
                  <button
                    type="button"
                    @click="rightTab = 'yao'"
                    class="px-2 sm:px-2.5 py-1 rounded font-medium transition-all cursor-pointer text-[11px] sm:text-xs"
                    :class="rightTab === 'yao' ? 'bg-[#c99549] text-[#18100d] font-bold shadow-sm' : 'text-[#9c8474] hover:text-[#e6bf74]'"
                  >
                    六爻图谱
                  </button>
                </div>

                <!-- 静音切换 -->
                <button
                  type="button"
                  @click="toggleMute"
                  class="p-1 sm:p-1.5 rounded-lg text-[#9c8474] hover:text-[#e6bf74] hover:bg-[#241815] transition-colors cursor-pointer"
                  :title="isMuted ? '开启落币音效' : '静音'"
                >
                  <svg v-if="!isMuted" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  </svg>
                  <svg v-else class="w-4 h-4 text-[#69564b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                  </svg>
                </button>

                <!-- 关闭 -->
                <button
                  type="button"
                  class="p-1 sm:p-1.5 rounded-lg text-[#9c8474] hover:text-[#e6dcd0] hover:bg-[#241815] transition-colors cursor-pointer"
                  @click="closeModal"
                  title="收起法盘"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- 主演易区：桌面端左右两列 (450px + 470px)，移动端单列上下排列 (自适应宽度) -->
            <div class="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-3 sm:gap-5 mt-3 sm:mt-4">
              <!-- 左侧：3D 暗红紫檀镶铜法盘视口 (支持360°拖拽旋转、缩放、双击铜钱浮空细赏) -->
              <div
                class="w-full max-w-[340px] xs:max-w-[380px] sm:max-w-[420px] lg:w-[450px] aspect-square shrink-0 relative rounded-xl overflow-hidden bg-[#0f0b0a] border border-[#3d281f] group shadow-inner mx-auto"
                :class="isDraggingOrbit ? 'cursor-grabbing' : (isHoveringCoin ? 'cursor-pointer' : 'cursor-grab')"
              >
                <canvas
                  ref="canvas3dRef"
                  class="w-full h-full block touch-none"
                  @pointerdown="handleCanvasPointerDown"
                  @pointermove="handleCanvasPointerMove"
                  @pointerup="handleCanvasPointerUp"
                  @pointerleave="handleCanvasPointerLeave"
                  @dblclick="handleCanvasDblClick"
                ></canvas>

                <!-- 右上角极克制视图控制浮标 (仅在需要时出现) -->
                <div class="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                  <button
                    v-if="inspectedCoinIdx !== null"
                    type="button"
                    @click.stop="exitCoinInspect(true)"
                    class="px-2.5 py-1 rounded-md bg-[#1a110f]/90 hover:bg-[#291a16] border border-[#5a3b2b] text-[11px] text-[#e8c37a] font-serif transition-colors cursor-pointer shadow-md backdrop-blur-sm"
                  >
                    放回铜钱
                  </button>
                  <button
                    v-else-if="isCameraMoved && !isTossing"
                    type="button"
                    @click.stop="resetCameraView"
                    class="px-2.5 py-1 rounded-md bg-[#1a110f]/85 hover:bg-[#291a16] border border-[#4a3124] text-[11px] text-[#d6b272] font-serif transition-colors cursor-pointer shadow-md backdrop-blur-sm"
                  >
                    复位视角
                  </button>
                </div>

                <!-- 盘底典雅古风提示 -->
                <div class="absolute bottom-3.5 inset-x-0 flex items-center justify-center pointer-events-none px-3">
                  <div
                    v-if="inspectedCoinIdx !== null"
                    class="px-3.5 py-1 rounded-full bg-[#17100e]/92 border border-[#5e3f2c] text-[11px] text-[#ebc77f] tracking-wider shadow-md"
                  >
                    浮空细赏 · 拖动端详浮雕，轻点放回
                  </div>
                  <div
                    v-else-if="!isTossing && yaos.length < 6"
                    class="px-3.5 py-1 rounded-full bg-[#17100e]/90 border border-[#4b3124] text-[11px] text-[#dfba72] tracking-wider shadow-md"
                  >
                    轻点起爻 · 拖动旋转 · 双击铜钱细赏
                  </div>
                  <div
                    v-else-if="isTossing"
                    class="px-3.5 py-1 rounded-full bg-[#17100e]/90 border border-[#783028] text-[11px] text-[#e8b0a6] tracking-wider shadow-md flex items-center gap-1.5"
                  >
                    <span>铜钱翻腾 · 正在立爻</span>
                  </div>
                  <div
                    v-else-if="yaos.length === 6"
                    class="px-3.5 py-1 rounded-full bg-[#17100e]/90 border border-[#345438] text-[11px] text-[#aacaa8] tracking-wider shadow-md"
                  >
                    六爻既备 · 可拖动旋转或双击铜钱赏玩
                  </div>
                </div>
              </div>

              <!-- 右侧：桌面端 470px 宽 * 450px 高，移动端 w-full min-h-[380px] 信息台 -->
              <div class="w-full max-w-[340px] xs:max-w-[380px] sm:max-w-[450px] lg:w-[470px] min-h-[420px] lg:h-[450px] shrink-0 flex flex-col justify-between bg-[#1b1311]/85 border border-[#3d281f] rounded-xl p-3 sm:p-4 mx-auto">
                <!-- 场景 A：起爻阶段 或 手动查看六爻卦谱 -->
                <template v-if="yaos.length < 6 || rightTab === 'yao'">
                  <!-- 顶栏状态 -->
                  <div class="flex items-center justify-between text-xs text-[#a99384] border-b border-[#34211a] pb-2 font-mono">
                    <span>六爻卦画（自初至上）</span>
                    <span class="text-[#dfba72] font-serif">进境：{{ yaos.length }} / 6 爻</span>
                  </div>

                  <!-- 六爻容器：从上到下排布 上爻(5) -> 初爻(0) -->
                  <div class="flex flex-col-reverse justify-around h-[320px] py-2">
                    <div
                      v-for="(yName, index) in YAO_NAMES"
                      :key="index"
                      class="flex items-center gap-2 text-xs transition-all duration-300 px-2 py-1.5 rounded"
                      :class="yaos[index] ? 'bg-[#231815]/85' : (yaos.length === index ? 'bg-[#2c1d17] border border-[#613f2b]' : 'opacity-35')"
                    >
                      <!-- 爻位名 -->
                      <span class="w-8 text-[11px] text-[#a99384] font-serif shrink-0">
                        {{ yName }}
                      </span>

                      <!-- 爻形展示 -->
                      <div class="flex-1 flex items-center justify-center h-4 relative">
                        <template v-if="yaos[index]">
                          <!-- 阳爻 (实线) -->
                          <div
                            v-if="yaos[index].isYang"
                            class="w-full h-2.5 rounded-sm bg-[#d4a259] shadow-sm relative flex items-center justify-center"
                          >
                            <span v-if="yaos[index].isChanging" class="absolute -right-5 text-[#cf4c42] font-bold text-xs" title="老阳动爻">○</span>
                          </div>
                          <!-- 阴爻 (双断线) -->
                          <div
                            v-else
                            class="w-full h-2.5 flex justify-between relative items-center"
                          >
                            <div class="w-[44%] h-full rounded-sm bg-[#75665c]"></div>
                            <div class="w-[44%] h-full rounded-sm bg-[#75665c]"></div>
                            <span v-if="yaos[index].isChanging" class="absolute -right-5 text-[#cf4c42] font-bold text-xs" title="老阴动爻">✕</span>
                          </div>
                        </template>
                        <template v-else>
                          <div class="w-full h-0.5 border-b border-dashed border-[#463128]"></div>
                        </template>
                      </div>

                      <!-- 爻象属性 -->
                      <span class="w-16 text-[10px] text-right font-serif shrink-0" :class="yaos[index] ? (yaos[index].isChanging ? 'text-[#e6bf74] font-bold' : 'text-[#d4c5b5]') : 'text-[#6c594f]'">
                        {{ yaos[index] ? yaos[index].name : '待筮' }}
                      </span>
                    </div>
                  </div>

                  <!-- 卦体内外说明与操作控制 -->
                  <div>
                    <div class="flex items-center justify-between text-[10px] text-[#8d7668] pb-2 border-b border-[#311f18]">
                      <span>内卦（初/二/三爻）</span>
                      <span>外卦（四/五/上爻）</span>
                    </div>

                    <div class="mt-2.5 flex items-center gap-2">
                      <!-- 手动掷爻 -->
                      <button
                        v-if="yaos.length < 6"
                        type="button"
                        @click="handleTossNext"
                        :disabled="isTossing"
                        class="flex-1 py-2 px-3 rounded-lg font-serif text-xs bg-[#854624] hover:bg-[#9c532b] text-[#fcf5ea] transition-all active:scale-95 disabled:opacity-40 cursor-pointer shadow-sm tracking-wider"
                      >
                        {{ isTossing ? `正在掷${YAO_NAMES[yaos.length]}` : `起第 ${yaos.length + 1} 爻（${YAO_NAMES[yaos.length]}）` }}
                      </button>

                      <!-- 顺次毕卦 -->
                      <button
                        v-if="yaos.length < 6"
                        type="button"
                        @click="tossAllSix"
                        :disabled="isTossing"
                        class="py-2 px-3 rounded-lg font-serif text-xs bg-[#221714] hover:bg-[#2e1f1b] text-[#e0b86e] border border-[#4a3226] transition-all active:scale-95 disabled:opacity-40 cursor-pointer tracking-wider"
                      >
                        顺次毕卦
                      </button>

                      <!-- 已满六爻时转至解卦 -->
                      <button
                        v-else
                        type="button"
                        @click="rightTab = 'reading'"
                        class="flex-1 py-2 px-3 rounded-lg font-serif text-xs bg-[#854624] hover:bg-[#9c532b] text-[#fcf5ea] transition-all active:scale-95 cursor-pointer tracking-wider text-center"
                      >
                        查看卦辞详析
                      </button>

                      <button
                        v-if="yaos.length === 6"
                        type="button"
                        @click="resetDivination"
                        class="py-2 px-3 rounded-lg font-serif text-xs bg-[#221714] hover:bg-[#2e1f1b] text-[#e0b86e] border border-[#4a3226] transition-all active:scale-95 cursor-pointer"
                      >
                        再筮
                      </button>
                    </div>
                  </div>
                </template>

                <!-- 场景 B：六爻大成，呈现典籍解卦详析 (无滚动条，端严雅正) -->
                <template v-else-if="todayResult">
                  <!-- 1. 本卦与变卦总览 + 典藏印章 (结构100%统一：第一行卦象，第二行徽章独立居中，第三行断易诗) -->
                  <div class="bg-[#130d0c] border border-[#38251e] rounded-xl p-3 space-y-2 text-center">
                    <!-- 第一行：卦象对比或单卦展示 (严谨居中对称) -->
                    <div v-if="changeYaoIndices.length > 0 && changedHexagram" class="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-3 text-center">
                      <!-- 本卦 -->
                      <div class="space-y-0.5">
                        <span class="text-[9px] text-[#9c8474] tracking-widest font-mono whitespace-nowrap">【本卦 · 主运】</span>
                        <div class="text-base font-bold text-[#e6bf74] flex items-center justify-center gap-1 whitespace-nowrap">
                          <span class="font-mono text-sm">{{ todayResult.symbol }}</span>
                          <span>【{{ todayResult.name }}】</span>
                        </div>
                        <div class="text-[10px] text-[#9c8474] whitespace-nowrap">
                          上{{ todayResult.upperTrigram }}下{{ todayResult.lowerTrigram }} · {{ todayResult.nature }}
                        </div>
                      </div>

                      <!-- 动爻转换指示 -->
                      <div class="flex flex-col items-center justify-center px-1">
                        <span class="text-[#d4a259] text-xs">➔</span>
                        <span class="text-[9px] text-[#cc5247] pt-0.5 whitespace-nowrap">
                          {{ formattedChangingYaoText }}
                        </span>
                      </div>

                      <!-- 之卦 -->
                      <div class="space-y-0.5">
                        <span class="text-[9px] text-[#9c8474] tracking-widest font-mono whitespace-nowrap">【之卦 · 变运】</span>
                        <div class="text-base font-bold text-[#d4c5b5] flex items-center justify-center gap-1 whitespace-nowrap">
                          <span class="font-mono text-sm">{{ changedHexagram.symbol }}</span>
                          <span>【{{ changedHexagram.name }}】</span>
                        </div>
                        <div class="text-[10px] text-[#9c8474] whitespace-nowrap">
                          上{{ changedHexagram.upperTrigram }}下{{ changedHexagram.lowerTrigram }} · {{ changedHexagram.nature }}
                        </div>
                      </div>
                    </div>

                    <!-- 若无变卦 (六爻安静，纯本卦) -->
                    <div v-else class="flex flex-col items-center justify-center space-y-0.5 text-center">
                      <span class="text-[9px] text-[#9c8474] tracking-widest font-mono whitespace-nowrap">【本卦 · 主运】</span>
                      <div class="text-base font-bold text-[#e6bf74] flex items-center justify-center gap-1.5 whitespace-nowrap">
                        <span class="font-mono text-base">{{ todayResult.symbol }}</span>
                        <span>【{{ todayResult.name }}】</span>
                      </div>
                      <div class="text-[10px] text-[#9c8474] whitespace-nowrap">
                        上{{ todayResult.upperTrigram }}下{{ todayResult.lowerTrigram }} · {{ todayResult.nature }}
                      </div>
                    </div>

                    <!-- 第二行：金石古印徽章 (无论有无变卦，永远独立居中一行，结构100%固定统一) -->
                    <div class="flex justify-center pt-0.5">
                      <span class="px-2.5 py-1 rounded text-xs font-bold inline-block whitespace-nowrap" :class="luckBadgeClass">
                        {{ todayResult.luckTitle }}
                      </span>
                    </div>

                    <!-- 第三行：断易诗 (两句一行，古雅居中对仗，绝不拆断) -->
                    <div class="pt-2 border-t border-[#2d1e18] flex flex-col items-center gap-1 text-center">
                      <p
                        v-for="(line, idx) in verseLines"
                        :key="idx"
                        class="text-xs text-[#e6bf74] italic leading-relaxed tracking-wider font-serif whitespace-nowrap"
                      >
                        {{ line }}
                      </p>
                    </div>
                  </div>

                  <!-- 2. 周易卦辞与孔子大象传 -->
                  <div class="bg-[#130d0c] border border-[#35231c] rounded-xl p-2.5 space-y-1.5 text-[11px] leading-relaxed">
                    <div>
                      <span class="text-[#d4a259] font-bold">文王卦辞：</span>
                      <span class="text-[#e6dcd0]">{{ todayResult.guaci }}</span>
                    </div>
                    <div class="border-t border-[#291b16] pt-1">
                      <span class="text-[#9fb3c4] font-bold">孔子象传：</span>
                      <span class="text-[#e6dcd0]">{{ todayResult.daxiang }}</span>
                    </div>
                    <div class="border-t border-[#291b16] pt-1">
                      <span class="text-[#94be9e] font-bold">灵机断释：</span>
                      <span class="text-[#c4b4a4]">{{ todayResult.interpretation }}</span>
                    </div>
                  </div>

                  <!-- 3. 今日宜忌 (完整呈现无裁切) -->
                  <div class="bg-[#130d0c] border border-[#35231c] rounded-xl px-3 py-2 space-y-1.5 text-[11px] leading-relaxed">
                    <div class="flex items-start gap-2">
                      <span class="px-1.5 py-0.5 rounded bg-[#18291d] border border-[#2a4732] text-[#75be85] text-[10px] font-bold shrink-0">宜</span>
                      <span class="text-[#e6dcd0] leading-snug">{{ todayResult.yi }}</span>
                    </div>
                    <div class="flex items-start gap-2 border-t border-[#291b16] pt-1.5">
                      <span class="px-1.5 py-0.5 rounded bg-[#301817] border border-[#522926] text-[#d4746e] text-[10px] font-bold shrink-0">忌</span>
                      <span class="text-[#e6dcd0] leading-snug">{{ todayResult.ji }}</span>
                    </div>
                  </div>

                  <!-- 4. 气象锦囊一行 -->
                  <div class="bg-[#130d0c] border border-[#38251e] py-1.5 px-3 rounded-lg flex items-center justify-between text-[10px] text-[#a99384] font-mono whitespace-nowrap">
                    <div>吉数：<span class="text-[#e6bf74] font-bold">{{ todayResult.luckyNumber }}</span></div>
                    <div>吉色：<span class="text-[#e6bf74] font-bold">{{ todayResult.luckyColor }}</span></div>
                    <div>贵人方：<span class="text-[#e6bf74] font-bold">{{ todayResult.luckyCompass }}方</span></div>
                    <div>古语：<span class="text-[#e6bf74] font-serif">{{ todayResult.classicQuote }}</span></div>
                  </div>

                  <!-- 5. 底部操作栏 -->
                  <div class="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      @click="copyFortuneText"
                      class="flex-1 py-2 rounded-lg bg-[#854624] hover:bg-[#9c532b] text-[#fcf5ea] text-xs font-serif transition-all active:scale-95 cursor-pointer tracking-wider text-center shadow-sm"
                    >
                      誊录签辞
                    </button>
                    <button
                      type="button"
                      @click="resetDivination"
                      class="py-2 px-3.5 rounded-lg bg-[#221714] hover:bg-[#2e1f1b] text-[#e0b86e] border border-[#4a3226] text-xs font-serif transition-all active:scale-95 cursor-pointer"
                    >
                      净手再筮
                    </button>
                    <button
                      type="button"
                      @click="closeModal"
                      class="py-2 px-3.5 rounded-lg bg-[#19110f] hover:bg-[#241815] text-[#9c8474] hover:text-[#e6dcd0] border border-[#36241d] text-xs font-serif transition-all active:scale-95 cursor-pointer"
                    >
                      收起
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ElMessage } from 'element-plus/es/components/message/index'
import { useAgentStore } from '../store/agent'
import { getHexagramByBinary, type HexagramData } from '../utils/ichingData'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()


const STORAGE_KEY_FORTUNE = 'myblog_daily_iching_fortune_v3'
const STORAGE_KEY_MUTED = 'myblog_fortune_muted'

// 爻位名称 (自下而上)
const YAO_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

// 单爻数据
interface YaoResult {
  score: number          // 点数和: 6, 7, 8, 9
  name: string           // 老阴、少阳、少阴、老阳
  isYang: boolean        // 阳爻(1) 还是 阴爻(0)
  isChanging: boolean    // 是否动爻 (6为老阴动，9为老阳动)
  coinFaces: boolean[]   // 三枚铜钱正反面 (true: 背面/阳3, false: 字面/阴2)
}


const isTossing = ref(false)
const isMuted = ref(false)

// 3D 视口交互状态
const isCameraMoved = ref(false)
const inspectedCoinIdx = ref<number | null>(null)
const isHoveringCoin = ref(false)
const isDraggingOrbit = ref(false)

const canvas3dRef = ref<HTMLCanvasElement | null>(null)
let resizeObserver: ResizeObserver | null = null

// 右侧面板视图：'reading' 断卦签辞 / 'yao' 六爻图谱
const rightTab = ref<'reading' | 'yao'>('reading')

// 当前六爻推演列表 (长度 0 至 6，自初爻向上累积)
const yaos = ref<YaoResult[]>([])

// 卦象结果
const todayResult = ref<HexagramData | null>(null)
const changedHexagram = ref<HexagramData | null>(null)
const changeYaoIndices = ref<number[]>([])

const luckBadgeClass = computed(() => {
  if (!todayResult.value) return ''
  const map: Record<string, string> = {
    supreme: 'bg-[#7a2828] text-[#f7e8aa] border border-[#963737]', // 朱砂金文印
    great: 'bg-[#223d2f] text-[#daf2e2] border border-[#335944]',   // 沉香翡翠印
    medium: 'bg-[#4d3d22] text-[#faedd4] border border-[#6b5530]',  // 老铜沉金印
    small: 'bg-[#31303d] text-[#e0e0ea] border border-[#484659]',   // 墨青印
    peace: 'bg-[#24242a] text-[#d6d6dc] border border-[#3c3c46]'    // 玄黑印
  }
  return map[todayResult.value.luckLevel] || 'bg-[#4d3d22] text-[#faedd4] border border-[#6b5530]'
})

const verseLines = computed(() => {
  if (!todayResult.value?.verse) return []
  const raw = todayResult.value.verse.trim()
  const parts = raw.split('。').map(s => s.trim()).filter(Boolean)
  if (parts.length >= 2) {
    return [parts[0] + '。', parts[1] + '。']
  }
  return [raw]
})

const formattedChangingYaoText = computed(() => {
  const indices = changeYaoIndices.value
  if (!indices || indices.length === 0) return ''
  if (indices.length === 6) return '六爻皆动'
  if (indices.length >= 4) {
    const shortNames = ['初', '二', '三', '四', '五', '上']
    return `动在${indices.map(i => shortNames[i]).join('、')}爻`
  }
  return `动在${indices.map(i => YAO_NAMES[i]).join('、')}`
})

// ==========================================
// Web Audio 真实铜钱碰撞音效合成器 (0网络依赖)
// ==========================================
function playCoinSound(intensity = 1.0) {
  if (isMuted.value) return
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const now = ctx.currentTime

    // 铜钱高频金属泛音打击模型
    const frequencies = [2400, 3600, 4800, 6200]
    frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 80, now + idx * 0.015)

      const baseVolume = 0.05 * intensity
      gain.gain.setValueAtTime(baseVolume, now + idx * 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.015 + 0.12)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now + idx * 0.015)
      osc.stop(now + idx * 0.015 + 0.13)
    })
  } catch {
    // 忽略音频限制
  }
}

function toggleMute() {
  isMuted.value = !isMuted.value
  localStorage.setItem(STORAGE_KEY_MUTED, isMuted.value ? 'true' : 'false')
}

// ==========================================
// Three.js 3D 暗红紫檀木镶铜法盘 & 传世古铜钱系统
// ==========================================
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let envRenderTarget: THREE.WebGLRenderTarget | null = null
let animFrameId: number | null = null

// 镜头默认位置、细赏焦点与交互控制状态
const DEFAULT_CAM_POS = new THREE.Vector3(0, 5.25, 4.95)
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, -0.04, 0.08)
const INSPECT_COIN_POS = new THREE.Vector3(0, 1.72, 0.24)
const INSPECT_CAM_POS = new THREE.Vector3(0, 2.35, 3.05)

let cameraGoalPos: THREE.Vector3 | null = null
let cameraGoalTarget: THREE.Vector3 | null = null
let cameraShakeIntensity = 0

// 烛光随指针轻移与射线检测
const pointerNdc = new THREE.Vector2(0, 0)
const candlePointerTarget = new THREE.Vector2(0, 0)
const candlePointerCurrent = new THREE.Vector2(0, 0)
const raycaster = new THREE.Raycaster()
let hoveredCoinIdx = -1

// 轻点 vs 拖拽 / 单击 vs 双击防误触状态
let pointerDownX = 0
let pointerDownY = 0
let isPointerDownOnCanvas = false
let singleClickTossTimer: number | null = null

// 落盘细金纹涟漪对象池
interface RippleEffect {
  mesh: THREE.Mesh
  age: number
  duration: number
  maxScale: number
  baseOpacity: number
}
let activeRipples: RippleEffect[] = []

interface CoinEntity {
  group: THREE.Group
  pos: THREE.Vector3
  vel: THREE.Vector3
  rot: THREE.Euler
  rotVel: THREE.Vector3
  restPos: THREE.Vector3
  targetPos: THREE.Vector3
  targetRotX: number
  targetRotZ: number
  isResting: boolean
  currentScale: number
  hoverLift: number
}

let coins: CoinEntity[] = []
let particles: THREE.Points | null = null
let maxAnisotropy = 4

// 确定性伪随机数生成器，保证每次打开紫檀木纹与包浆纹理一致稳定
function createSeededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// 0. 构建程序化暖光书房环境反射贴图 (IBL，激活 PBR 金属与紫檀清漆真实反光)
function createStudioEnvironment(webglRenderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmremGenerator = new THREE.PMREMGenerator(webglRenderer)
  pmremGenerator.compileEquirectangularShader()

  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x160c0a)

  // 顶部柔和暖白柔光箱
  const topLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.95, 1.55) })
  const topPanel = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), topLightMat)
  topPanel.position.set(0, 7, 0)
  topPanel.rotation.x = Math.PI / 2
  envScene.add(topPanel)

  // 右上烛光暖金主反光板
  const keyPanelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.55, 1.5) })
  const keyPanel = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), keyPanelMat)
  keyPanel.position.set(5.5, 4.5, 4.5)
  keyPanel.lookAt(0, 0, 0)
  envScene.add(keyPanel)

  // 左后柔和月白轮廓反光板
  const rimPanelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.35, 1.25) })
  const rimPanel = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), rimPanelMat)
  rimPanel.position.set(-5.5, 3.8, -4.0)
  rimPanel.lookAt(0, 0, 0)
  envScene.add(rimPanel)

  // 前下微暖补光带
  const fillPanelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.72, 0.45) })
  const fillPanel = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.5), fillPanelMat)
  fillPanel.position.set(0, 1.8, 6.5)
  fillPanel.lookAt(0, 0, 0)
  envScene.add(fillPanel)

  const renderTarget = pmremGenerator.fromScene(envScene, 0.04)

  // 释放临时环境构建资源
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose())
      else obj.material.dispose()
    }
  })
  pmremGenerator.dispose()
  return renderTarget
}

// 1. 生成传世古铜钱 PBR 三通道贴图 (Color + Bump浮雕 + Roughness包浆)
interface CoinPbrMaps {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

function createCoinFaceMaps(isBack: boolean): CoinPbrMaps {
  const size = 1024
  const cx = size / 2
  const cy = size / 2
  const rand = createSeededRandom(isBack ? 709 : 307)

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  // --- A. 钱肉地章底色 (传世熟坑古铜包浆) ---
  const baseGrad = cCtx.createRadialGradient(cx, cy, 110, cx, cy, 460)
  baseGrad.addColorStop(0, '#785422')
  baseGrad.addColorStop(0.5, '#65441a')
  baseGrad.addColorStop(0.85, '#4b3112')
  baseGrad.addColorStop(1, '#36210a')
  cCtx.fillStyle = baseGrad
  cCtx.fillRect(0, 0, size, size)

  // 高度图地章基准 (凹面偏暗)
  bCtx.fillStyle = '#383838'
  bCtx.fillRect(0, 0, size, size)

  // 粗糙度图地章基准 (包浆哑光，数值偏亮=高粗糙度)
  rCtx.fillStyle = '#9c9c9c'
  rCtx.fillRect(0, 0, size, size)

  // 细腻铸造砂眼与同心车削微痕
  for (let r = 155; r < 430; r += 5) {
    cCtx.strokeStyle = `rgba(225, 185, 105, ${0.025 + (r % 15 === 0 ? 0.03 : 0)})`
    cCtx.lineWidth = 1.2
    cCtx.beginPath()
    cCtx.arc(cx, cy, r, 0, Math.PI * 2)
    cCtx.stroke()
  }

  for (let i = 0; i < 1600; i++) {
    const px = rand() * size
    const py = rand() * size
    const dist = Math.hypot(px - cx, py - cy)
    if (dist > 140 && dist < 445) {
      const sz = 1.5 + rand() * 3.5
      const kind = rand()
      if (kind < 0.45) {
        cCtx.fillStyle = `rgba(38, 22, 6, ${0.18 + rand() * 0.24})`
        bCtx.fillStyle = 'rgba(20, 20, 20, 0.35)'
        rCtx.fillStyle = 'rgba(185, 185, 185, 0.35)'
      } else if (kind < 0.78) {
        cCtx.fillStyle = `rgba(215, 172, 92, ${0.1 + rand() * 0.16})`
        bCtx.fillStyle = 'rgba(95, 95, 95, 0.25)'
        rCtx.fillStyle = 'rgba(90, 90, 90, 0.25)'
      } else {
        // 极微弱古铜氧化青锈点缀
        cCtx.fillStyle = `rgba(74, 102, 76, ${0.12 + rand() * 0.14})`
        bCtx.fillStyle = 'rgba(75, 75, 75, 0.2)'
        rCtx.fillStyle = 'rgba(210, 210, 210, 0.4)'
      }
      cCtx.fillRect(px, py, sz, sz)
      bCtx.fillRect(px, py, sz, sz)
      rCtx.fillRect(px, py, sz, sz)
    }
  }

  // --- B. 绘制高浮雕铭文与纹饰 (三张贴图同步绘制，保证凹凸与高光完美对齐) ---
  const drawEmbossedText = (text: string, x: number, y: number, fontSize: number) => {
    const fontStr = `bold ${fontSize}px "Songti SC", "SimSun", "STSong", "Noto Serif SC", serif`

    // 1) Color Map: 暗底包浆描边 + 磨亮鎏金字面
    cCtx.save()
    cCtx.font = fontStr
    cCtx.textAlign = 'center'
    cCtx.textBaseline = 'middle'
    cCtx.lineJoin = 'round'
    cCtx.strokeStyle = 'rgba(32, 18, 4, 0.85)'
    cCtx.lineWidth = 14
    cCtx.strokeText(text, x, y)

    const textGrad = cCtx.createLinearGradient(x - fontSize * 0.4, y - fontSize * 0.4, x + fontSize * 0.4, y + fontSize * 0.4)
    textGrad.addColorStop(0, '#f5d98e')
    textGrad.addColorStop(0.5, '#dfb057')
    textGrad.addColorStop(1, '#c48d36')
    cCtx.fillStyle = textGrad
    cCtx.fillText(text, x, y)
    cCtx.restore()

    // 2) Bump Map: 柔边白字浮雕高度
    bCtx.save()
    bCtx.font = fontStr
    bCtx.textAlign = 'center'
    bCtx.textBaseline = 'middle'
    bCtx.lineJoin = 'round'
    bCtx.strokeStyle = '#999999'
    bCtx.lineWidth = 10
    bCtx.strokeText(text, x, y)
    bCtx.fillStyle = '#f2f2f2'
    bCtx.fillText(text, x, y)
    bCtx.restore()

    // 3) Roughness Map: 磨亮凸起字面呈现低粗糙度 (暗色 = 光滑反光)
    rCtx.save()
    rCtx.font = fontStr
    rCtx.textAlign = 'center'
    rCtx.textBaseline = 'middle'
    rCtx.fillStyle = '#383838'
    rCtx.fillText(text, x, y)
    rCtx.restore()
  }

  const drawEmbossedTrigram = (cyPos: number, lines: number[]) => {
    const barW = 146
    const barH = 19
    const gap = 26
    const spacing = 34

    lines.forEach((bit, idx) => {
      const y = cyPos + (idx - 1) * spacing
      const rects = bit === 1
        ? [{ x: cx - barW / 2, w: barW }]
        : [
            { x: cx - barW / 2, w: (barW - gap) / 2 },
            { x: cx + gap / 2, w: (barW - gap) / 2 }
          ]

      rects.forEach((rc) => {
        // Color
        cCtx.fillStyle = 'rgba(30, 16, 4, 0.85)'
        cCtx.fillRect(rc.x - 4, y - barH / 2 - 4, rc.w + 8, barH + 8)
        cCtx.fillStyle = '#e8c26d'
        cCtx.fillRect(rc.x, y - barH / 2, rc.w, barH)

        // Bump
        bCtx.fillStyle = '#9a9a9a'
        bCtx.fillRect(rc.x - 3, y - barH / 2 - 3, rc.w + 6, barH + 6)
        bCtx.fillStyle = '#f0f0f0'
        bCtx.fillRect(rc.x, y - barH / 2, rc.w, barH)

        // Roughness
        rCtx.fillStyle = '#363636'
        rCtx.fillRect(rc.x, y - barH / 2, rc.w, barH)
      })
    })
  }

  if (!isBack) {
    // 正面字面 (阴·数2)：乾坤通宝
    drawEmbossedText('乾', cx, cy - 282, 134)
    drawEmbossedText('坤', cx, cy + 282, 134)
    drawEmbossedText('通', cx + 282, cy, 134)
    drawEmbossedText('宝', cx - 282, cy, 134)

    // 角落四粒星纹点缀
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const sx = cx + Math.cos(a) * 285
      const sy = cy + Math.sin(a) * 285
      cCtx.fillStyle = '#d9ac56'
      cCtx.beginPath(); cCtx.arc(sx, sy, 9, 0, Math.PI * 2); cCtx.fill()
      bCtx.fillStyle = '#dcdcdc'
      bCtx.beginPath(); bCtx.arc(sx, sy, 9, 0, Math.PI * 2); bCtx.fill()
      rCtx.fillStyle = '#404040'
      rCtx.beginPath(); rCtx.arc(sx, sy, 9, 0, Math.PI * 2); rCtx.fill()
    }
  } else {
    // 背面八卦纹 (阳·数3)：几何精确乾坤爻画 + 泰顺篆文 + 环星连珠纹
    drawEmbossedTrigram(cy - 286, [1, 1, 1]) // 上乾
    drawEmbossedTrigram(cy + 286, [0, 0, 0]) // 下坤
    drawEmbossedText('泰', cx - 282, cy, 118)
    drawEmbossedText('顺', cx + 282, cy, 118)

    // 外圈二十四连珠星点
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24
      const px = cx + Math.cos(a) * 388
      const py = cy + Math.sin(a) * 388
      cCtx.fillStyle = '#e6bd66'
      cCtx.beginPath(); cCtx.arc(px, py, 6.5, 0, Math.PI * 2); cCtx.fill()
      bCtx.fillStyle = '#e0e0e0'
      bCtx.beginPath(); bCtx.arc(px, py, 6.5, 0, Math.PI * 2); bCtx.fill()
      rCtx.fillStyle = '#3c3c3c'
      rCtx.beginPath(); rCtx.arc(px, py, 6.5, 0, Math.PI * 2); rCtx.fill()
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = maxAnisotropy
  map.needsUpdate = true

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.anisotropy = maxAnisotropy
  bumpMap.needsUpdate = true

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.anisotropy = maxAnisotropy
  roughnessMap.needsUpdate = true

  return { map, bumpMap, roughnessMap }
}

// 2. 生成暗红紫檀木镶铜法盘 2048×2048 PBR 贴图组 (木纹 + 镶金二十四山/八卦/太极)
interface PlatePbrMaps {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
  woodRimMap: THREE.CanvasTexture
}

function createRosewoodPlateMaps(): PlatePbrMaps {
  const size = 2048
  const cx = size / 2
  const cy = size / 2
  const rand = createSeededRandom(512)

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  // --- A. 暗红老料紫檀木基底 ---
  const baseGrad = cCtx.createRadialGradient(cx, cy, 80, cx, cy, 1024)
  baseGrad.addColorStop(0, '#531d16')
  baseGrad.addColorStop(0.52, '#3c130e')
  baseGrad.addColorStop(0.86, '#270b08')
  baseGrad.addColorStop(1, '#180604')
  cCtx.fillStyle = baseGrad
  cCtx.fillRect(0, 0, size, size)

  // 木面高度与粗糙度基底
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#8a8a8a'
  rCtx.fillRect(0, 0, size, size)

  // 有机流动紫檀木纹 + 牛毛纹 + 微金星
  cCtx.save()
  bCtx.save()
  rCtx.save()
  ;[cCtx, bCtx, rCtx].forEach((ctx) => {
    ctx.translate(cx, cy)
    ctx.rotate(-0.24)
    ctx.translate(-cx, -cy)
  })

  for (let y = -120; y < size + 120; y += 5.5) {
    const isDarkStreak = rand() > 0.42
    const amp = 10 + rand() * 24
    const freq = 0.0022 + rand() * 0.0028
    const phase = rand() * Math.PI * 2
    const lw = 1.6 + rand() * 3.8

    cCtx.beginPath()
    bCtx.beginPath()
    for (let x = -120; x <= size + 120; x += 48) {
      const offset =
        Math.sin(x * freq + phase) * amp +
        Math.sin(x * freq * 2.3 + y * 0.012) * (amp * 0.35)
      if (x === -120) {
        cCtx.moveTo(x, y + offset)
        bCtx.moveTo(x, y + offset)
      } else {
        cCtx.lineTo(x, y + offset)
        bCtx.lineTo(x, y + offset)
      }
    }
    cCtx.strokeStyle = isDarkStreak
      ? `rgba(18, 4, 3, ${0.24 + rand() * 0.3})`
      : `rgba(146, 52, 34, ${0.14 + rand() * 0.16})`
    cCtx.lineWidth = lw
    cCtx.stroke()

    bCtx.strokeStyle = isDarkStreak ? 'rgba(95, 95, 95, 0.25)' : 'rgba(150, 150, 150, 0.18)'
    bCtx.lineWidth = lw * 0.8
    bCtx.stroke()
  }

  // 紫檀特有细微金星棕眼
  for (let i = 0; i < 1400; i++) {
    const px = rand() * size
    const py = rand() * size
    const len = 6 + rand() * 14
    cCtx.fillStyle = `rgba(220, 168, 92, ${0.06 + rand() * 0.12})`
    cCtx.fillRect(px, py, len, 1.8)
    bCtx.fillStyle = 'rgba(55, 55, 55, 0.28)'
    bCtx.fillRect(px, py, len, 1.8)
  }

  cCtx.restore()
  bCtx.restore()
  rCtx.restore()

  // 保存一份纯粹紫檀木纹贴图，给外圈阶梯盘壁和底座使用
  const rimCanvas = document.createElement('canvas')
  rimCanvas.width = 512
  rimCanvas.height = 512
  const rimCtx = rimCanvas.getContext('2d')!
  rimCtx.drawImage(colorCanvas, 0, 0, 512, 512)
  const woodRimMap = new THREE.CanvasTexture(rimCanvas)
  woodRimMap.colorSpace = THREE.SRGBColorSpace
  woodRimMap.wrapS = THREE.RepeatWrapping
  woodRimMap.wrapT = THREE.RepeatWrapping
  woodRimMap.repeat.set(3, 1)
  woodRimMap.anisotropy = maxAnisotropy

  // --- B. 盘心镶铜/鎏金罗盘刻度、八卦与太极 ---
  const goldBright = '#f2ca78'
  const goldMid = 'rgba(228, 178, 94, 0.88)'
  const goldSoft = 'rgba(218, 165, 82, 0.45)'

  const strokeInlaidCircle = (radius: number, width: number, color: string) => {
    cCtx.strokeStyle = color
    cCtx.lineWidth = width
    cCtx.beginPath(); cCtx.arc(cx, cy, radius, 0, Math.PI * 2); cCtx.stroke()

    bCtx.strokeStyle = '#c8c8c8'
    bCtx.lineWidth = width
    bCtx.beginPath(); bCtx.arc(cx, cy, radius, 0, Math.PI * 2); bCtx.stroke()

    rCtx.strokeStyle = '#2e2e2e'
    rCtx.lineWidth = width + 2
    rCtx.beginPath(); rCtx.arc(cx, cy, radius, 0, Math.PI * 2); rCtx.stroke()
  }

  strokeInlaidCircle(968, 7, goldBright)
  strokeInlaidCircle(938, 3, goldSoft)
  strokeInlaidCircle(776, 5.5, goldMid)
  strokeInlaidCircle(572, 5, goldMid)
  strokeInlaidCircle(338, 7, goldBright)

  // 二十四山方位铭文环
  const mountains = [
    '子', '癸', '丑', '艮', '寅', '甲', '卯', '乙', '辰', '巽', '巳', '丙',
    '午', '丁', '未', '坤', '申', '庚', '酉', '辛', '戌', '乾', '亥', '壬'
  ]
  const mountainFont = 'bold 54px "Songti SC", "SimSun", "STSong", "Noto Serif SC", serif'

  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24 - Math.PI / 2
    const aSep = a - Math.PI / 24

    ;[cCtx, bCtx, rCtx].forEach((ctx, idx) => {
      ctx.strokeStyle = idx === 0 ? goldSoft : (idx === 1 ? '#b0b0b0' : '#404040')
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(aSep) * 776, cy + Math.sin(aSep) * 776)
      ctx.lineTo(cx + Math.cos(aSep) * 938, cy + Math.sin(aSep) * 938)
      ctx.stroke()

      ctx.save()
      ctx.translate(cx + Math.cos(a) * 856, cy + Math.sin(a) * 856)
      ctx.rotate(a + Math.PI / 2)
      ctx.font = mountainFont
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = idx === 0 ? goldMid : (idx === 1 ? '#d8d8d8' : '#303030')
      ctx.fillText(mountains[i], 0, 0)
      ctx.restore()
    })
  }

  // 后天八卦几何爻画与卦名
  const baguaList = [
    { name: '离', lines: [1, 0, 1] },
    { name: '坤', lines: [0, 0, 0] },
    { name: '兑', lines: [1, 1, 0] },
    { name: '乾', lines: [1, 1, 1] },
    { name: '坎', lines: [0, 1, 0] },
    { name: '艮', lines: [0, 0, 1] },
    { name: '震', lines: [1, 0, 0] },
    { name: '巽', lines: [0, 1, 1] }
  ]
  const baguaFont = 'bold 68px "Songti SC", "SimSun", "STSong", "Noto Serif SC", serif'

  baguaList.forEach((b, i) => {
    const a = (i * Math.PI * 2) / 8 - Math.PI / 2
    const aSep = a - Math.PI / 8

    ;[cCtx, bCtx, rCtx].forEach((ctx, idx) => {
      ctx.strokeStyle = idx === 0 ? goldSoft : (idx === 1 ? '#b2b2b2' : '#424242')
      ctx.lineWidth = 3.2
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(aSep) * 572, cy + Math.sin(aSep) * 572)
      ctx.lineTo(cx + Math.cos(aSep) * 776, cy + Math.sin(aSep) * 776)
      ctx.stroke()

      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(a + Math.PI / 2)

      // 精确三爻符号
      const barW = 152
      const barH = 20
      const gap = 28
      ctx.fillStyle = idx === 0 ? goldBright : (idx === 1 ? '#e2e2e2' : '#2a2a2a')
      b.lines.forEach((bit, lineIdx) => {
        const y = -418 - lineIdx * 40
        if (bit === 1) {
          ctx.fillRect(-barW / 2, y - barH / 2, barW, barH)
        } else {
          const half = (barW - gap) / 2
          ctx.fillRect(-barW / 2, y - barH / 2, half, barH)
          ctx.fillRect(gap / 2, y - barH / 2, half, barH)
        }
      })

      // 卦名
      ctx.font = baguaFont
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(b.name, 0, -674)
      ctx.restore()
    })
  })

  // 盘心鎏金太极双鱼
  const tr = 280
  const taijiGrad = cCtx.createLinearGradient(cx - tr, cy - tr, cx + tr, cy + tr)
  taijiGrad.addColorStop(0, '#f7d88f')
  taijiGrad.addColorStop(0.5, '#d89b44')
  taijiGrad.addColorStop(1, '#8c5718')

  const drawYangFish = (ctx: CanvasRenderingContext2D, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(cx, cy, tr, -Math.PI / 2, Math.PI / 2, false)
    ctx.arc(cx, cy + tr / 2, tr / 2, Math.PI / 2, -Math.PI / 2, true)
    ctx.arc(cx, cy - tr / 2, tr / 2, Math.PI / 2, -Math.PI / 2, false)
    ctx.closePath()
    ctx.fill()
  }

  // 阴鱼微沉底色
  cCtx.fillStyle = 'rgba(24, 6, 4, 0.72)'
  cCtx.beginPath()
  cCtx.arc(cx, cy, tr, 0, Math.PI * 2)
  cCtx.fill()

  // 阳鱼鎏金镶片
  drawYangFish(cCtx, taijiGrad)
  drawYangFish(bCtx, '#d8d8d8')
  drawYangFish(rCtx, '#2c2c2c')

  // 阳中阴眼 & 阴中阳眼
  cCtx.fillStyle = '#240907'
  cCtx.beginPath(); cCtx.arc(cx, cy - tr / 2, 38, 0, Math.PI * 2); cCtx.fill()
  bCtx.fillStyle = '#686868'
  bCtx.beginPath(); bCtx.arc(cx, cy - tr / 2, 38, 0, Math.PI * 2); bCtx.fill()
  rCtx.fillStyle = '#8a8a8a'
  rCtx.beginPath(); rCtx.arc(cx, cy - tr / 2, 38, 0, Math.PI * 2); rCtx.fill()

  cCtx.fillStyle = taijiGrad
  cCtx.beginPath(); cCtx.arc(cx, cy + tr / 2, 38, 0, Math.PI * 2); cCtx.fill()
  bCtx.fillStyle = '#e0e0e0'
  bCtx.beginPath(); bCtx.arc(cx, cy + tr / 2, 38, 0, Math.PI * 2); bCtx.fill()
  rCtx.fillStyle = '#282828'
  rCtx.beginPath(); rCtx.arc(cx, cy + tr / 2, 38, 0, Math.PI * 2); rCtx.fill()

  strokeInlaidCircle(tr, 6, goldBright)

  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = maxAnisotropy
  map.needsUpdate = true

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.anisotropy = maxAnisotropy
  bumpMap.needsUpdate = true

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.anisotropy = maxAnisotropy
  roughnessMap.needsUpdate = true

  return { map, bumpMap, roughnessMap, woodRimMap }
}

// 3. 构建柔和径向光晕粒子贴图 (替代默认硬方块点)
function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255, 228, 170, 1)')
  grad.addColorStop(0.35, 'rgba(235, 175, 95, 0.55)')
  grad.addColorStop(1, 'rgba(235, 175, 95, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// 4. 构建真实立体单枚古铜钱 (立体外郭 + 立体内方框 + 精确归一化UV浮雕地章)
function buildCoinGroup(frontMaps: CoinPbrMaps, backMaps: CoinPbrMaps): THREE.Group {
  const group = new THREE.Group()

  const outerR = 0.96
  const innerRimR = 0.81
  const holeHalf = 0.215
  const innerRimHalf = 0.305

  // 材质1：磨亮古黄铜凸缘 (外郭与内方框)
  const raisedBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xdca54a,
    metalness: 0.9,
    roughness: 0.24,
    envMapIntensity: 1.25
  })

  // 材质2：氧化暗古铜钱肉与侧壁
  const patinaBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x7a5420,
    metalness: 0.84,
    roughness: 0.42,
    envMapIntensity: 1.0
  })

  // (a) 钱肉核心基板 (z ∈ [-0.034, +0.034])
  const coreShape = new THREE.Shape()
  coreShape.absarc(0, 0, outerR - 0.02, 0, Math.PI * 2, false)
  const coreHole = new THREE.Path()
  coreHole.moveTo(-holeHalf, -holeHalf)
  coreHole.lineTo(holeHalf, -holeHalf)
  coreHole.lineTo(holeHalf, holeHalf)
  coreHole.lineTo(-holeHalf, holeHalf)
  coreHole.closePath()
  coreShape.holes.push(coreHole)

  const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
    depth: 0.068,
    bevelEnabled: false,
    curveSegments: 48
  })
  coreGeo.center()
  const coreMesh = new THREE.Mesh(coreGeo, patinaBronzeMat)
  coreMesh.castShadow = true
  coreMesh.receiveShadow = true
  group.add(coreMesh)

  // (b) 真实立体外郭凸沿 (总厚 0.084 + 2*0.021 = 0.126, 半厚 0.063，高出钱肉表面)
  const outerRimShape = new THREE.Shape()
  outerRimShape.absarc(0, 0, outerR, 0, Math.PI * 2, false)
  const outerRimHole = new THREE.Path()
  outerRimHole.absarc(0, 0, innerRimR, 0, Math.PI * 2, true)
  outerRimShape.holes.push(outerRimHole)

  const outerRimGeo = new THREE.ExtrudeGeometry(outerRimShape, {
    depth: 0.084,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.018,
    bevelThickness: 0.021,
    curveSegments: 56
  })
  outerRimGeo.center()
  const outerRimMesh = new THREE.Mesh(outerRimGeo, raisedBronzeMat)
  outerRimMesh.castShadow = true
  outerRimMesh.receiveShadow = true
  group.add(outerRimMesh)

  // (c) 真实立体内方孔郭框 (同样高出钱肉表面，中心真实镂空)
  const innerRimShape = new THREE.Shape()
  innerRimShape.moveTo(-innerRimHalf, -innerRimHalf)
  innerRimShape.lineTo(innerRimHalf, -innerRimHalf)
  innerRimShape.lineTo(innerRimHalf, innerRimHalf)
  innerRimShape.lineTo(-innerRimHalf, innerRimHalf)
  innerRimShape.closePath()
  const innerSqHole = new THREE.Path()
  innerSqHole.moveTo(-holeHalf, -holeHalf)
  innerSqHole.lineTo(holeHalf, -holeHalf)
  innerSqHole.lineTo(holeHalf, holeHalf)
  innerSqHole.lineTo(-holeHalf, holeHalf)
  innerSqHole.closePath()
  innerRimShape.holes.push(innerSqHole)

  const innerRimGeo = new THREE.ExtrudeGeometry(innerRimShape, {
    depth: 0.082,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.018
  })
  innerRimGeo.center()
  const innerRimMesh = new THREE.Mesh(innerRimGeo, raisedBronzeMat)
  innerRimMesh.castShadow = true
  innerRimMesh.receiveShadow = true
  group.add(innerRimMesh)

  // (d) 精确归一化 UV 的浮雕钱肉面 (外径 0.825 内接于外郭，内孔 0.295 外接于内郭)
  const faceShape = new THREE.Shape()
  faceShape.absarc(0, 0, innerRimR + 0.015, 0, Math.PI * 2, false)
  const faceHole = new THREE.Path()
  const fh = innerRimHalf - 0.01
  faceHole.moveTo(-fh, -fh)
  faceHole.lineTo(fh, -fh)
  faceHole.lineTo(fh, fh)
  faceHole.lineTo(-fh, fh)
  faceHole.closePath()
  faceShape.holes.push(faceHole)

  const faceGeo = new THREE.ShapeGeometry(faceShape, 48)
  // 手动将 ShapeGeometry UV 严格归一化至 [0, 1]，确保字口与圆心、方孔像素级居中对齐
  const posAttr = faceGeo.attributes.position
  const uvArr = new Float32Array(posAttr.count * 2)
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i)
    const y = posAttr.getY(i)
    uvArr[i * 2] = x / (outerR * 2) + 0.5
    uvArr[i * 2 + 1] = y / (outerR * 2) + 0.5
  }
  faceGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2))

  const frontMat = new THREE.MeshStandardMaterial({
    map: frontMaps.map,
    bumpMap: frontMaps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: frontMaps.roughnessMap,
    metalness: 0.88,
    roughness: 0.65,
    envMapIntensity: 1.2,
    side: THREE.FrontSide
  })
  const frontMesh = new THREE.Mesh(faceGeo, frontMat)
  frontMesh.position.z = 0.036
  frontMesh.receiveShadow = true
  group.add(frontMesh)

  const backMat = new THREE.MeshStandardMaterial({
    map: backMaps.map,
    bumpMap: backMaps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: backMaps.roughnessMap,
    metalness: 0.88,
    roughness: 0.65,
    envMapIntensity: 1.2,
    side: THREE.FrontSide
  })
  const backMesh = new THREE.Mesh(faceGeo, backMat)
  backMesh.rotation.y = Math.PI
  backMesh.position.z = -0.036
  backMesh.receiveShadow = true
  group.add(backMesh)

  return group
}

// 5. 构建多层雕琢暗红紫檀木镶铜八卦法盘 (LatheGeometry 车床回转体 + 双层铜嵌边 + 八方铜钉)
function buildRosewoodPlateGroup(maps: PlatePbrMaps): THREE.Group {
  const plateGroup = new THREE.Group()

  // (a) 紫檀木阶梯护壁与承台底座 (精准控制盘心承接面在 y = 0)
  const lathePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(2.48, -0.34), // 底座底缘
    new THREE.Vector2(2.62, -0.26), // 底座下收腰
    new THREE.Vector2(2.68, -0.17), // 束腰凹线
    new THREE.Vector2(2.90, -0.10), // 托盘外鼓腹
    new THREE.Vector2(2.93, 0.04),  // 外壁弧肩
    new THREE.Vector2(2.87, 0.145), // 盘缘外倒角
    new THREE.Vector2(2.74, 0.16),  // 盘缘顶面微拱
    new THREE.Vector2(2.50, 0.145), // 盘缘内倒角
    new THREE.Vector2(2.36, 0.0),   // 盘心护壁下斜至 y = 0
    new THREE.Vector2(2.28, 0.0),   // 盘心安全承接面边缘
    new THREE.Vector2(2.28, -0.02)
  ]
  const bodyGeo = new THREE.LatheGeometry(lathePoints, 96)
  const rosewoodRimMat = new THREE.MeshPhysicalMaterial({
    map: maps.woodRimMap,
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.48,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.05
  })
  const bodyMesh = new THREE.Mesh(bodyGeo, rosewoodRimMat)
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  plateGroup.add(bodyMesh)

  // (b) 盘心高清紫檀镶金八卦罗盘平面 (y = 0.001，与铜钱物理基准面严丝合缝)
  const centerGeo = new THREE.CircleGeometry(2.36, 96)
  const centerMat = new THREE.MeshPhysicalMaterial({
    map: maps.map,
    bumpMap: maps.bumpMap,
    bumpScale: 0.012,
    roughnessMap: maps.roughnessMap,
    roughness: 0.72,
    metalness: 0.24,
    clearcoat: 0.36,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.15
  })
  const centerMesh = new THREE.Mesh(centerGeo, centerMat)
  centerMesh.rotation.x = -Math.PI / 2
  centerMesh.position.y = 0.001
  centerMesh.receiveShadow = true
  plateGroup.add(centerMesh)

  // (c) 立体镶铜嵌边双环 + 底座腰线铜圈
  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: 0xdca046,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.35
  })

  const outerTrimRing = new THREE.Mesh(new THREE.TorusGeometry(2.81, 0.032, 16, 96), brassTrimMat)
  outerTrimRing.rotation.x = Math.PI / 2
  outerTrimRing.position.y = 0.148
  outerTrimRing.castShadow = true
  outerTrimRing.receiveShadow = true
  plateGroup.add(outerTrimRing)

  const innerTrimRing = new THREE.Mesh(new THREE.TorusGeometry(2.49, 0.026, 16, 96), brassTrimMat)
  innerTrimRing.rotation.x = Math.PI / 2
  innerTrimRing.position.y = 0.144
  innerTrimRing.castShadow = true
  innerTrimRing.receiveShadow = true
  plateGroup.add(innerTrimRing)

  const waistTrimRing = new THREE.Mesh(new THREE.TorusGeometry(2.91, 0.018, 12, 96), brassTrimMat)
  waistTrimRing.rotation.x = Math.PI / 2
  waistTrimRing.position.y = -0.055
  plateGroup.add(waistTrimRing)

  // (d) 盘缘八方立体半球黄铜定位铆钉
  const studGeo = new THREE.SphereGeometry(0.068, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)
  const studOrbit = 2.65
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    const stud = new THREE.Mesh(studGeo, brassTrimMat)
    stud.position.set(Math.cos(angle) * studOrbit, 0.152, Math.sin(angle) * studOrbit)
    stud.scale.set(1, 0.65, 1)
    stud.castShadow = true
    stud.receiveShadow = true
    plateGroup.add(stud)
  }

  return plateGroup
}

function initThreeScene() {
  const canvas = canvas3dRef.value
  if (!canvas) return

  // 防止重复初始化导致资源堆积
  disposeThree()

  const width = canvas.clientWidth || 450
  const height = canvas.clientHeight || 450

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0f0b0a)

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50)
  camera.position.copy(DEFAULT_CAM_POS)
  camera.lookAt(DEFAULT_CAM_TARGET)

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setSize(width, height, false)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  // 360° 阻尼轨道旋转与缩放控制器
  controls = new OrbitControls(camera, canvas)
  controls.target.copy(DEFAULT_CAM_TARGET)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.enablePan = false
  controls.rotateSpeed = 0.72
  controls.zoomSpeed = 0.85
  controls.minDistance = 2.1
  controls.maxDistance = 10.2
  controls.minPolarAngle = 0.12
  controls.maxPolarAngle = Math.PI * 0.485
  controls.addEventListener('start', () => {
    // 用户主动拖拽时立刻交还镜头控制权，取消自动回正插值
    cameraGoalPos = null
    cameraGoalTarget = null
    isDraggingOrbit.value = true
  })
  controls.addEventListener('end', () => {
    isDraggingOrbit.value = false
  })
  controls.update()

  maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8)

  // 生成程序化工作室暖光环境贴图 (IBL)
  envRenderTarget = createStudioEnvironment(renderer)
  scene.environment = envRenderTarget.texture

  // 监听容器尺寸变化动态响应，杜绝拉伸失真
  const handleResize = () => {
    if (!canvas || !renderer || !camera) return
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (w > 0 && h > 0) {
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(canvas)
  }

  // 三点古风暖光布光系统 + 真实柔和投影
  const hemiLight = new THREE.HemisphereLight(0xffe6c7, 0x26100c, 0.5)
  scene.add(hemiLight)

  const keyLight = new THREE.DirectionalLight(0xffe0a3, 2.3)
  keyLight.position.set(3.4, 7.6, 4.2)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.width = 1024
  keyLight.shadow.mapSize.height = 1024
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 18
  keyLight.shadow.camera.left = -3.8
  keyLight.shadow.camera.right = 3.8
  keyLight.shadow.camera.top = 3.8
  keyLight.shadow.camera.bottom = -3.8
  keyLight.shadow.bias = -0.0006
  keyLight.shadow.radius = 3.2
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(0xf3d8ba, 0.95)
  rimLight.position.set(-4.5, 4.8, -3.5)
  scene.add(rimLight)

  const altarPointLight = new THREE.PointLight(0xd98a3c, 1.1, 10, 1.6)
  altarPointLight.position.set(0.2, 2.8, 0.6)
  scene.add(altarPointLight)

  // 案几暗底承托面 (承接紫檀法盘自身的柔和落地阴影)
  const deskGeo = new THREE.PlaneGeometry(16, 16)
  const deskMat = new THREE.ShadowMaterial({ opacity: 0.58 })
  const deskMesh = new THREE.Mesh(deskGeo, deskMat)
  deskMesh.rotation.x = -Math.PI / 2
  deskMesh.position.y = -0.34
  deskMesh.receiveShadow = true
  scene.add(deskMesh)

  // 构建暗红紫檀木镶铜法盘
  const plateMaps = createRosewoodPlateMaps()
  const plateGroup = buildRosewoodPlateGroup(plateMaps)
  scene.add(plateGroup)

  // 檀香微尘柔光粒子
  const particleCount = 34
  const particleGeo = new THREE.BufferGeometry()
  const particlePos = new Float32Array(particleCount * 3)
  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 0.3 + Math.random() * 2.3
    particlePos[i * 3] = Math.cos(angle) * radius
    particlePos[i * 3 + 1] = 0.12 + Math.random() * 1.7
    particlePos[i * 3 + 2] = Math.sin(angle) * radius
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3))
  const particleMat = new THREE.PointsMaterial({
    map: createSoftParticleTexture(),
    color: 0xf7cfa0,
    size: 0.14,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
  particles = new THREE.Points(particleGeo, particleMat)
  scene.add(particles)

  // 构建三枚传世古铜钱
  const frontMaps = createCoinFaceMaps(false)
  const backMaps = createCoinFaceMaps(true)

  const COIN_SCALE = 0.7
  const REST_CENTER_Y = 0.046 // 严丝合缝贴合盘心 y = 0.001 与外郭半厚 0.0441

  const initialPositions = [
    new THREE.Vector3(-0.98, REST_CENTER_Y, -0.42),
    new THREE.Vector3(0.98, REST_CENTER_Y, -0.32),
    new THREE.Vector3(0.04, REST_CENTER_Y, 0.90)
  ]

  coins = initialPositions.map((pos, idx) => {
    const group = buildCoinGroup(frontMaps, backMaps)
    group.scale.set(COIN_SCALE, COIN_SCALE, COIN_SCALE)
    group.rotation.x = -Math.PI / 2 // 默认字面朝上
    group.rotation.z = (idx - 1) * 0.18
    group.position.copy(pos)
    scene!.add(group)

    return {
      group,
      pos: pos.clone(),
      vel: new THREE.Vector3(0, 0, 0),
      rot: group.rotation.clone(),
      rotVel: new THREE.Vector3(0, 0, 0),
      restPos: pos.clone(),
      targetPos: pos.clone(),
      targetRotX: -Math.PI / 2,
      targetRotZ: (idx - 1) * 0.18,
      isResting: true,
      currentScale: COIN_SCALE,
      hoverLift: 0
    }
  })

  // 如果已存在已起爻的结果，恢复最后一爻的三枚铜钱正反面
  if (yaos.value.length > 0) {
    const lastYao = yaos.value[yaos.value.length - 1]
    if (lastYao && lastYao.coinFaces) {
      lastYao.coinFaces.forEach((isBack, i) => {
        const c = coins[i]
        if (c) {
          c.targetRotX = isBack ? Math.PI / 2 : -Math.PI / 2
          c.rot.x = c.targetRotX
          c.group.rotation.x = c.targetRotX
        }
      })
    }
  }

  const clock = new THREE.Clock()
  const tempCoinNormal = new THREE.Vector3()
  const R_COIN = 0.96 * COIN_SCALE // 真实圆盘半径 0.672
  const H_COIN = 0.045             // 外郭缩放后精确半厚 + 盘面微裕量
  const INSPECT_COIN_SCALE = 1.12  // 浮空细赏放大倍率
  const baseKeyLightPos = new THREE.Vector3(3.4, 7.6, 4.2)
  const basePointLightPos = new THREE.Vector3(0.2, 2.8, 0.6)
  const shakeOffset = new THREE.Vector3()

  const renderLoop = () => {
    animFrameId = requestAnimationFrame(renderLoop)
    const delta = Math.min(clock.getDelta(), 0.08)

    // 1. 烛光随指针轻移 (丝滑阻尼流光)
    const lightLerp = Math.min(delta * 5.5, 1)
    candlePointerCurrent.lerp(candlePointerTarget, lightLerp)
    keyLight.position.set(
      baseKeyLightPos.x + candlePointerCurrent.x * 1.65,
      baseKeyLightPos.y,
      baseKeyLightPos.z - candlePointerCurrent.y * 1.45
    )
    altarPointLight.position.set(
      basePointLightPos.x + candlePointerCurrent.x * 1.45,
      basePointLightPos.y + candlePointerCurrent.y * 0.25,
      basePointLightPos.z - candlePointerCurrent.y * 1.25
    )

    // 2. 轨道视角平滑复位 / 聚焦插值
    if (camera && controls) {
      if (cameraGoalPos && cameraGoalTarget) {
        const camLerp = Math.min(delta * 6.5, 1)
        camera.position.lerp(cameraGoalPos, camLerp)
        controls.target.lerp(cameraGoalTarget, camLerp)
        if (
          camera.position.distanceTo(cameraGoalPos) < 0.015 &&
          controls.target.distanceTo(cameraGoalTarget) < 0.015
        ) {
          camera.position.copy(cameraGoalPos)
          controls.target.copy(cameraGoalTarget)
          cameraGoalPos = null
          cameraGoalTarget = null
        }
      }
      controls.update()

      // 判断是否已偏离默认俯瞰视角 (决定是否浮现「复位视角」按钮)
      const moved =
        camera.position.distanceTo(DEFAULT_CAM_POS) > 0.28 ||
        controls.target.distanceTo(DEFAULT_CAM_TARGET) > 0.12
      if (isCameraMoved.value !== moved) {
        isCameraMoved.value = moved
      }
    }

    // 3. 檀香微尘柔光粒子缓慢升腾
    if (particles) {
      const posArr = particles.geometry.attributes.position.array as Float32Array
      for (let i = 1; i < posArr.length; i += 3) {
        posArr[i] += delta * 0.14
        if (posArr[i] > 1.95) posArr[i] = 0.08
      }
      particles.geometry.attributes.position.needsUpdate = true
      particles.rotation.y += delta * 0.045
    }

    // 4. 更新落盘细金纹涟漪扩张与渐隐
    for (let i = activeRipples.length - 1; i >= 0; i--) {
      const rp = activeRipples[i]
      rp.age += delta
      const progress = rp.age / rp.duration
      if (progress >= 1) {
        scene?.remove(rp.mesh)
        rp.mesh.geometry.dispose()
        ;(rp.mesh.material as THREE.Material).dispose()
        activeRipples.splice(i, 1)
      } else {
        const easeOut = 1 - Math.pow(1 - progress, 3)
        const scale = 0.88 + (rp.maxScale - 0.88) * easeOut
        rp.mesh.scale.set(scale, scale, 1)
        const mat = rp.mesh.material as THREE.MeshBasicMaterial
        mat.opacity = rp.baseOpacity * Math.pow(1 - progress, 1.8)
      }
    }

    // 5. 三枚铜钱物理抛掷 / 浮空细赏 / 悬停微浮更新
    coins.forEach((coin, idx) => {
      const isInspected = inspectedCoinIdx.value === idx

      if (isInspected) {
        // 浮空细赏姿态：托起至镜头前方放大并优雅立起缓慢自转，360° 展示正反浮雕与镂空方孔
        const inspectLerp = Math.min(delta * 7.5, 1)
        coin.pos.lerp(INSPECT_COIN_POS, inspectLerp)
        coin.currentScale += (INSPECT_COIN_SCALE - coin.currentScale) * inspectLerp
        coin.rot.x += (-0.28 - coin.rot.x) * inspectLerp
        coin.rot.z += (0 - coin.rot.z) * inspectLerp
        coin.rot.y += delta * 0.85

        coin.group.scale.setScalar(coin.currentScale)
        coin.group.position.copy(coin.pos)
        coin.group.rotation.copy(coin.rot)
        return
      }

      // 非细赏状态：平滑恢复标准尺寸
      if (Math.abs(coin.currentScale - COIN_SCALE) > 0.001) {
        coin.currentScale += (COIN_SCALE - coin.currentScale) * Math.min(delta * 10, 1)
      } else {
        coin.currentScale = COIN_SCALE
      }
      coin.group.scale.setScalar(coin.currentScale)

      // 悬停感应微浮 (仅静止且非细赏状态时生效)
      const wantHoverLift =
        coin.isResting &&
        !isTossing.value &&
        inspectedCoinIdx.value === null &&
        !isDraggingOrbit.value &&
        hoveredCoinIdx === idx
          ? 0.055
          : 0
      coin.hoverLift += (wantHoverLift - coin.hoverLift) * Math.min(delta * 12, 1)

      // 当前倾角下圆盘最低点相对于中心的下垂距离：R*sqrt(1-ny^2) + H*|ny|
      tempCoinNormal.set(0, 0, 1).applyEuler(coin.rot)
      const ny = Math.abs(tempCoinNormal.y)
      const currentMinCenterY = 0.001 + R_COIN * Math.sqrt(Math.max(0, 1 - ny * ny)) + H_COIN * ny

      if (!coin.isResting) {
        // 重力加速
        coin.vel.y -= 13.5 * delta

        // 水平回中引力：空中持续将硬币导向专属目标落点，杜绝连续投掷时的位移累加漂移
        coin.vel.x += (coin.targetPos.x - coin.pos.x) * 3.5 * delta
        coin.vel.z += (coin.targetPos.z - coin.pos.z) * 3.5 * delta
        coin.vel.x *= 0.985
        coin.vel.z *= 0.985

        coin.pos.addScaledVector(coin.vel, delta)

        // 强边界安全兜底：盘心平底半径 2.34，限制铜钱中心绝对不超过半径 1.54，永不触碰或穿透翘起盘壁
        const dist = Math.hypot(coin.pos.x, coin.pos.z)
        if (dist > 1.54) {
          const factor = 1.54 / dist
          coin.pos.x *= factor
          coin.pos.z *= factor
          coin.vel.x *= -0.4
          coin.vel.z *= -0.4
        }

        // 旋转姿态更新
        coin.rot.x += coin.rotVel.x * delta
        coin.rot.y += coin.rotVel.y * delta
        coin.rot.z += coin.rotVel.z * delta

        // 碰撞盘面判定：只有在向下坠落 (coin.vel.y < 0) 且最低边缘触碰到盘心表面时才触发碰撞
        if (coin.vel.y < 0 && coin.pos.y <= currentMinCenterY) {
          const impactSpeed = Math.abs(coin.vel.y)
          coin.pos.y = currentMinCenterY
          if (coin.vel.y < -0.8) {
            coin.vel.y = -coin.vel.y * 0.32
            coin.vel.x *= 0.6
            coin.vel.z *= 0.6
            coin.rotVel.multiplyScalar(0.35)
            coin.rot.x += (coin.targetRotX - coin.rot.x) * 0.45
            coin.rot.z += (coin.targetRotZ - coin.rot.z) * 0.45
            playCoinSound(0.65)

            // 落盘物理触感：细金纹微涟漪 + 克制相机微震
            const impactNorm = Math.min(impactSpeed / 5.5, 1)
            spawnImpactRipple(coin.pos.x, coin.pos.z, Math.max(0.45, impactNorm))
            cameraShakeIntensity = Math.min(0.048, cameraShakeIntensity + impactNorm * 0.026)
          } else {
            coin.vel.set(0, 0, 0)
            coin.isResting = true
            playCoinSound(0.35)
            spawnImpactRipple(coin.pos.x, coin.pos.z, 0.35)
          }
        }
      } else {
        // 静止落定状态：姿态迅速平滑收敛至平躺 (若刚从细赏退回，从高空柔和落回盘心)
        const settleLerp = Math.min(delta * 12, 1)
        coin.rot.x += (coin.targetRotX - coin.rot.x) * settleLerp
        // 归一化 rot.y 到 [-PI, PI] 避免细赏自转多圈后高速倒转
        if (Math.abs(coin.rot.y) > Math.PI) {
          coin.rot.y = ((coin.rot.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
        }
        coin.rot.y += (0 - coin.rot.y) * settleLerp
        coin.rot.z += (coin.targetRotZ - coin.rot.z) * settleLerp

        // 高度与水平位置精准回归落点 + 悬停微浮高度
        tempCoinNormal.set(0, 0, 1).applyEuler(coin.rot)
        const restNy = Math.abs(tempCoinNormal.y)
        const exactRestY = 0.001 + R_COIN * Math.sqrt(Math.max(0, 1 - restNy * restNy)) + H_COIN * restNy + coin.hoverLift
        if (coin.pos.y > exactRestY + 0.08) {
          coin.pos.y += (exactRestY - coin.pos.y) * Math.min(delta * 10, 1)
        } else {
          coin.pos.y = exactRestY
        }

        coin.pos.x += (coin.targetPos.x - coin.pos.x) * Math.min(delta * 10, 1)
        coin.pos.z += (coin.targetPos.z - coin.pos.z) * Math.min(delta * 10, 1)
      }

      coin.group.position.copy(coin.pos)
      coin.group.rotation.copy(coin.rot)
    })

    // 6. 瞬时相机微震叠加 (渲染前加微偏移、渲染后精确还原，完全不破坏 OrbitControls 状态)
    let appliedShake = false
    if (camera && cameraShakeIntensity > 0.0005) {
      shakeOffset.set(
        (Math.random() - 0.5) * 2 * cameraShakeIntensity,
        (Math.random() - 0.5) * 1.4 * cameraShakeIntensity,
        (Math.random() - 0.5) * 2 * cameraShakeIntensity
      )
      camera.position.add(shakeOffset)
      appliedShake = true
      cameraShakeIntensity *= Math.pow(0.0004, delta)
    } else {
      cameraShakeIntensity = 0
    }

    renderer?.render(scene!, camera!)

    if (appliedShake && camera) {
      camera.position.sub(shakeOffset)
    }
  }
  renderLoop()
}

// ==========================================
// 3D 视口交互系统 (拖拽旋转 / 双击细赏 / 烛光随移 / 落盘涟漪)
// ==========================================
function spawnImpactRipple(x: number, z: number, intensity = 0.7) {
  if (!scene) return
  const ringGeo = new THREE.RingGeometry(0.61, 0.655, 48)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf2c978,
    transparent: true,
    opacity: 0.48 * intensity,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
  const ringMesh = new THREE.Mesh(ringGeo, ringMat)
  ringMesh.rotation.x = -Math.PI / 2
  ringMesh.position.set(x, 0.006, z)
  scene.add(ringMesh)

  activeRipples.push({
    mesh: ringMesh,
    age: 0,
    duration: 0.52 + intensity * 0.16,
    maxScale: 1.55 + intensity * 0.45,
    baseOpacity: 0.48 * intensity
  })
}

function pickCoinIndexAtEvent(e: PointerEvent | MouseEvent): number {
  const canvas = canvas3dRef.value
  if (!canvas || !camera || coins.length === 0) return -1
  const rect = canvas.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return -1

  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)

  for (let i = 0; i < coins.length; i++) {
    const hits = raycaster.intersectObject(coins[i].group, true)
    if (hits.length > 0) return i
  }
  return -1
}

function resetCameraView() {
  cameraGoalPos = DEFAULT_CAM_POS.clone()
  cameraGoalTarget = DEFAULT_CAM_TARGET.clone()
}

function enterCoinInspect(idx: number) {
  if (isTossing.value || !coins[idx]) return
  inspectedCoinIdx.value = idx
  hoveredCoinIdx = -1
  isHoveringCoin.value = false
  if (controls) {
    controls.maxPolarAngle = Math.PI * 0.72
  }
  cameraGoalPos = INSPECT_CAM_POS.clone()
  cameraGoalTarget = INSPECT_COIN_POS.clone()
  playCoinSound(0.28)
}

function exitCoinInspect(withSound = true) {
  if (inspectedCoinIdx.value === null) return
  const idx = inspectedCoinIdx.value
  inspectedCoinIdx.value = null
  if (controls) {
    controls.maxPolarAngle = Math.PI * 0.485
  }
  resetCameraView()
  if (withSound && coins[idx]) {
    playCoinSound(0.32)
    spawnImpactRipple(coins[idx].targetPos.x, coins[idx].targetPos.z, 0.35)
  }
}

function handleCanvasPointerDown(e: PointerEvent) {
  isPointerDownOnCanvas = true
  pointerDownX = e.clientX
  pointerDownY = e.clientY
}

function handleCanvasPointerMove(e: PointerEvent) {
  const canvas = canvas3dRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) {
    candlePointerTarget.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    candlePointerTarget.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
  }

  // 非拖拽且非抛掷状态下执行铜钱悬停检测
  if (!isPointerDownOnCanvas && !isTossing.value && inspectedCoinIdx.value === null) {
    const hitIdx = pickCoinIndexAtEvent(e)
    hoveredCoinIdx = hitIdx
    isHoveringCoin.value = hitIdx !== -1
  }
}

function handleCanvasPointerLeave() {
  isPointerDownOnCanvas = false
  candlePointerTarget.set(0, 0)
  hoveredCoinIdx = -1
  isHoveringCoin.value = false
}

function handleCanvasPointerUp(e: PointerEvent) {
  if (!isPointerDownOnCanvas) return
  isPointerDownOnCanvas = false

  // 位移超过 6px 视为拖拽旋转视角，绝不误触发掷币或放回
  const moveDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY)
  if (moveDist >= 6) return

  // 细赏状态下轻点画布：优雅放回铜钱
  if (inspectedCoinIdx.value !== null) {
    exitCoinInspect(true)
    return
  }

  if (isTossing.value) return

  const hitCoinIdx = pickCoinIndexAtEvent(e)
  // 若已满六爻，不再掷币；等待双击或直接交由用户赏玩
  if (yaos.value.length >= 6) return

  if (hitCoinIdx !== -1) {
    // 轻点落在铜钱上时短暂等待 220ms，避免与双击「浮空细赏」冲突
    if (singleClickTossTimer !== null) {
      window.clearTimeout(singleClickTossTimer)
    }
    singleClickTossTimer = window.setTimeout(() => {
      singleClickTossTimer = null
      if (inspectedCoinIdx.value === null && !isTossing.value && yaos.value.length < 6) {
        handleTossNext()
      }
    }, 220)
  } else {
    // 点击盘面空白处，零延迟直接掷币起爻
    handleTossNext()
  }
}

function handleCanvasDblClick(e: MouseEvent) {
  if (singleClickTossTimer !== null) {
    window.clearTimeout(singleClickTossTimer)
    singleClickTossTimer = null
  }
  if (isTossing.value) return

  if (inspectedCoinIdx.value !== null) {
    exitCoinInspect(true)
    return
  }

  const hitIdx = pickCoinIndexAtEvent(e)
  if (hitIdx !== -1) {
    enterCoinInspect(hitIdx)
  } else if (isCameraMoved.value) {
    // 双击空白处快捷复位默认俯瞰视角
    resetCameraView()
  }
}

// ==========================================
// 正统文王六爻成卦算法 (火珠林法)
// ==========================================

/**
 * 掷单爻核心计算:
 * 规则 (《火珠林》正典):
 * 字面为阴，数 2;
 * 背面为阳，数 3.
 * 三枚铜钱组合：
 * 1. 三字无背 (2+2+2 = 6): 老阴 (交阴，动爻 ✕，本卦为阴爻0，变卦化为阳爻1)
 * 2. 一背两字 (3+2+2 = 7): 少阳 (单阳，静爻，本卦为阳爻1，不变)
 * 3. 两背一字 (3+3+2 = 8): 少阴 (拆阴，静爻，本卦为阴爻0，不变)
 * 4. 三背无字 (3+3+3 = 9): 老阳 (重阳，动爻 ○，本卦为阳爻1，变卦化为阴爻0)
 */
function tossSingleYaoAnimation(): Promise<YaoResult> {
  return new Promise(resolve => {
    // 抛掷前若处于细赏或偏离视角，平滑回正俯瞰位并恢复铜钱尺寸
    if (inspectedCoinIdx.value !== null) {
      inspectedCoinIdx.value = null
      if (controls) controls.maxPolarAngle = Math.PI * 0.485
    }
    hoveredCoinIdx = -1
    isHoveringCoin.value = false
    resetCameraView()

    isTossing.value = true
    playCoinSound(1.2)

    // 随机三枚铜钱正反面 (true 为 背面/阳3，false 为 字面/阴2)
    const coinOutcomes = [Math.random() > 0.5, Math.random() > 0.5, Math.random() > 0.5]
    const backCount = coinOutcomes.filter(Boolean).length // 背面(阳)数量

    let score = 0
    let name = ''
    let isYang = false
    let isChanging = false

    if (backCount === 0) {
      score = 6
      name = '老阴 (六·动)'
      isYang = false
      isChanging = true
    } else if (backCount === 1) {
      score = 7
      name = '少阳 (七·静)'
      isYang = true
      isChanging = false
    } else if (backCount === 2) {
      score = 8
      name = '少阴 (八·静)'
      isYang = false
      isChanging = false
    } else {
      score = 9
      name = '老阳 (九·动)'
      isYang = true
      isChanging = true
    }

    // 给 3D 铜钱施加抛掷物理参数
    coins.forEach((coin, idx) => {
      coin.isResting = false

      // 计算本次落点：围绕品字形基准点产生自然微随机偏移 (±0.12)，绝不累积漂移且三钱互不穿模
      const offsetX = (Math.random() - 0.5) * 0.24
      const offsetZ = (Math.random() - 0.5) * 0.24
      coin.targetPos.set(
        coin.restPos.x + offsetX,
        0.046,
        coin.restPos.z + offsetZ
      )

      // 抬升起步高度，确保起飞瞬间脱离盘面
      coin.pos.y = 0.10

      // 垂直发射初速度 (强劲腾空)
      coin.vel.y = 5.5 + Math.random() * 0.7

      // 水平速度：基于空中总飞行时间(约0.75s)精准引导至目标落点
      const flightTime = 0.75
      coin.vel.x = (coin.targetPos.x - coin.pos.x) / flightTime + (Math.random() - 0.5) * 0.3
      coin.vel.z = (coin.targetPos.z - coin.pos.z) / flightTime + (Math.random() - 0.5) * 0.3

      // 剧烈三维立体翻转角速度
      coin.rotVel.x = (16 + Math.random() * 10) * (Math.random() > 0.5 ? 1 : -1)
      coin.rotVel.y = (10 + Math.random() * 8) * (Math.random() > 0.5 ? 1 : -1)
      coin.rotVel.z = (8 + Math.random() * 6) * (Math.random() > 0.5 ? 1 : -1)

      // 目标平躺角度：
      // 背面(阳)向上时为 Math.PI / 2；字面(阴)向上时为 -Math.PI / 2
      const isBack = coinOutcomes[idx]
      coin.targetRotX = isBack ? Math.PI / 2 : -Math.PI / 2
      coin.targetRotZ = (idx - 1) * 0.18 + (Math.random() - 0.5) * 0.2
    })

    setTimeout(() => {
      isTossing.value = false
      resolve({
        score,
        name,
        isYang,
        isChanging,
        coinFaces: coinOutcomes
      })
    }, 1050)
  })
}

// 手动掷下一爻
async function handleTossNext() {
  if (isTossing.value || yaos.value.length >= 6) return
  const result = await tossSingleYaoAnimation()
  yaos.value.push(result)

  // 若已掷满六爻，计算本卦与变卦
  if (yaos.value.length === 6) {
    calculateHexagrams()
  }
}

// 一键自动掷满六爻 (快捷模式)
async function tossAllSix() {
  if (isTossing.value) return
  while (yaos.value.length < 6) {
    const result = await tossSingleYaoAnimation()
    yaos.value.push(result)
    // 间隔等待铜钱稳稳落定并让用户看清爻象
    await new Promise(r => setTimeout(r, 260))
  }
  calculateHexagrams()
}

// 依据六爻结果推演本卦与变卦
function calculateHexagrams() {
  if (yaos.value.length !== 6) return

  // 1. 本卦二进制 (自初爻至上爻: 0为阴, 1为阳)
  const baseBinary = yaos.value.map(y => (y.isYang ? '1' : '0')).join('')

  // 2. 统计变爻
  const changeIndices: number[] = []
  const changedBits = yaos.value.map((y, idx) => {
    if (y.isChanging) {
      changeIndices.push(idx)
      // 老阳(9)变阴(0)，老阴(6)变阳(1)
      return y.score === 9 ? '0' : '1'
    }
    return y.isYang ? '1' : '0'
  })
  const changedBinary = changedBits.join('')

  changeYaoIndices.value = changeIndices

  // 3. 查询周易典籍库
  todayResult.value = getHexagramByBinary(baseBinary)
  if (changeIndices.length > 0) {
    changedHexagram.value = getHexagramByBinary(changedBinary)
  } else {
    changedHexagram.value = null
  }

  // 4. 持久化当日首签
  const todayStr = new Date().toISOString().split('T')[0]
  const record = {
    date: todayStr,
    yaos: yaos.value,
    hexagram: todayResult.value,
    changedHexagram: changedHexagram.value,
    changeYaoIndices: changeIndices
  }
  localStorage.setItem(STORAGE_KEY_FORTUNE, JSON.stringify(record))

  // 5. 联动小宠物行为感知：顺应卦象推荐好文
  if (todayResult.value) {
    const agentStore = useAgentStore()
    agentStore.triggerFortuneAction({
      name: todayResult.value.name,
      luckTitle: todayResult.value.luckTitle,
      classicQuote: todayResult.value.classicQuote,
      nature: todayResult.value.nature,
      interpretation: todayResult.value.interpretation,
    })
  }

  // 六爻掷定后稍作停顿，自动切换至卦象详解视图
  setTimeout(() => {
    rightTab.value = 'reading'
  }, 900)
}

// 重新起卦 (重置法盘)
function resetDivination() {
  inspectedCoinIdx.value = null
  if (controls) controls.maxPolarAngle = Math.PI * 0.485
  hoveredCoinIdx = -1
  isHoveringCoin.value = false
  resetCameraView()
  yaos.value = []
  todayResult.value = null
  changedHexagram.value = null
  changeYaoIndices.value = []
  rightTab.value = 'reading'
  coins.forEach(c => {
    c.targetPos.copy(c.restPos)
    c.targetRotX = -Math.PI / 2
    c.isResting = true
    c.vel.set(0, 0, 0)
  })
}

// 复制签文
async function copyFortuneText() {
  if (!todayResult.value) return
  const r = todayResult.value
  let text = `【文王六爻 · 周易神课】\n`
  text += `本卦：【${r.name}】（${r.luckTitle}）\n`
  text += `卦象：上${r.upperTrigram}下${r.lowerTrigram} · ${r.nature}\n`
  if (changeYaoIndices.value.length > 0 && changedHexagram.value) {
    text += `动爻：动在${changeYaoIndices.value.map(i => YAO_NAMES[i]).join('、')}，之卦为【${changedHexagram.value.name}】\n`
  }
  text += `断易诗：“${r.verse}”\n`
  text += `文王卦辞：${r.guaci}\n`
  text += `孔子象传：${r.daxiang}\n`
  text += `灵机断释：${r.interpretation}\n`
  text += `今日宜：${r.yi}\n`
  text += `今日忌：${r.ji}\n`
  text += `吉数：${r.luckyNumber} · 贵人方位：${r.luckyCompass}方`

  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('签辞已誊录至剪贴板，福泽常伴。')
  } catch {
    ElMessage.info('复制未成，请截屏保存签辞。')
  }
}

function closeModal() {
  disposeThree()
  emit('close')
}

watch(
  () => props.open,
  (opened) => {
    if (opened) {
      loadCachedFortune()
      nextTick(() => {
        setTimeout(() => {
          if (props.open) {
            initThreeScene()
          }
        }, 60)
      })
    } else {
      disposeThree()
    }
  },
  { immediate: true }
)

// 缓存加载
function loadCachedFortune() {
  const cached = localStorage.getItem(STORAGE_KEY_FORTUNE)
  if (cached) {
    try {
      const data = JSON.parse(cached)
      const todayStr = new Date().toISOString().split('T')[0]
      if (data.date === todayStr && data.yaos && data.yaos.length === 6) {
        yaos.value = data.yaos
        todayResult.value = data.hexagram
        changedHexagram.value = data.changedHexagram
        changeYaoIndices.value = data.changeYaoIndices || []
        rightTab.value = 'reading'
        const lastYao = data.yaos[5]
        if (lastYao && lastYao.coinFaces && coins.length === 3) {
          lastYao.coinFaces.forEach((isBack: boolean, i: number) => {
            const c = coins[i]
            if (c) {
              c.targetRotX = isBack ? Math.PI / 2 : -Math.PI / 2
              c.rot.x = c.targetRotX
              c.group.rotation.x = c.targetRotX
            }
          })
        }
      } else {
        rightTab.value = 'reading'
      }
    } catch {
      rightTab.value = 'reading'
    }
  } else {
    rightTab.value = 'reading'
  }
}

function disposeThree() {
  if (singleClickTossTimer !== null) {
    window.clearTimeout(singleClickTossTimer)
    singleClickTossTimer = null
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  if (animFrameId) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }
  if (controls) {
    controls.dispose()
    controls = null
  }
  if (envRenderTarget) {
    envRenderTarget.dispose()
    envRenderTarget = null
  }
  activeRipples = []
  cameraGoalPos = null
  cameraGoalTarget = null
  cameraShakeIntensity = 0
  inspectedCoinIdx.value = null
  isCameraMoved.value = false
  isHoveringCoin.value = false
  isDraggingOrbit.value = false
  hoveredCoinIdx = -1
  isPointerDownOnCanvas = false

  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose()
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        mats.forEach((mat) => {
          if (!mat) return
          const stdMat = mat as THREE.MeshPhysicalMaterial
          stdMat.map?.dispose()
          stdMat.bumpMap?.dispose()
          stdMat.roughnessMap?.dispose()
          mat.dispose()
        })
      }
    })
  }
  if (renderer) {
    renderer.dispose()
    renderer = null
  }
  scene = null
  camera = null
  coins = []
  particles = null
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    if (inspectedCoinIdx.value !== null) {
      exitCoinInspect(true)
    } else {
      closeModal()
    }
  }
}

onMounted(() => {
  const cachedMuted = localStorage.getItem(STORAGE_KEY_MUTED)
  if (cachedMuted === 'true') {
    isMuted.value = true
  }
  loadCachedFortune()
  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  disposeThree()
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<style scoped>
/* 弹窗渐变动画 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
  transform: scale(0.96) translateY(-10px);
}

/* 签文淡入 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}

/* 细滚动条 */
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(245, 158, 11, 0.25);
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(245, 158, 11, 0.45);
}
</style>