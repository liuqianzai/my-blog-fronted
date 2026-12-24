/**
 * 桌宠环境感知自主行为树 (Scene-Aware Pet AI)
 *
 * 行为优先级：
 * 1. 拖拽 / 自由落体 -> 交由物理引擎接管
 * 2. 气泡展开 / 对话抽屉打开 -> 停步端坐或水下悬停，确保访客轻松点击按钮不追逐气泡
 * 3. 今日静音 -> 乖巧蜷睡打盹
 * 4. 场景活物互动 -> 追扑低空花瓣/竹叶、戏弄夜萤、水下追鱼、池底端详落水铜钱
 * 5. DOM 卡片栖息 / 水岸漫步 / 坐看 / 小跳 / 蜷睡
 */

import {
  getSceneEnvironment,
  getSceneTargetEntities,
  getSceneWaterShoreY,
  emitPetDisturbEntity,
  type SceneTargetEntity,
} from '../../utils/petSceneBridge'
import { getCoinPosition, isCoinSubmerged, triggerWindGust } from '../../utils/wind'
import type { PetPhysicsEngine } from './petPhysics'
import type { PixelPetSpecies } from './petPixelAtlas64'

type AiTaskKind =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'lick'
  | 'stretch'
  | 'curious'
  | 'nap'
  | 'perch'
  | 'swim_patrol'
  | 'chase_entity'
  | 'admire_coin'
  | 'watch_hanging_coin'

interface AiTask {
  kind: AiTaskKind
  timer: number
  targetX: number
  targetY: number
  speed: number
  entity?: SceneTargetEntity
  disturbed?: boolean
  coinStage?: 'approach' | 'inspect' | 'wait_glide'
  coinStageTimer?: number
  coinBatCount?: number
}

export class PetAIController {
  private task: AiTask = {
    kind: 'idle',
    timer: 1.8,
    targetX: 0,
    targetY: 0,
    speed: 75,
  }
  private zzzTimer = 0
  private chaseCooldown = 0
  private coinAdmireCooldown = 0
  private hangingCoinCooldown = 8
  private perchCooldown = 4
  private curiousCooldown = 6
  private lastSawFallingCoin = false
  private perchSubState: 'sit' | 'lick' | 'patrol' = 'sit'
  private perchSubTimer = 2.6
  private perchPatrolDir: 1 | -1 = 1

  /**
   * 外部主动互动事件（起卦、推荐命中、点击抚摸）触发的情绪行为反馈
   */
  public reactToAgentEvent(
    engine: PetPhysicsEngine,
    mood: string,
    species: PixelPetSpecies = 'black_cat',
  ) {
    const s = engine.state
    if (s.action === 'drag') return

    // 面向视口中心，便于配合气泡展示
    const centerX = window.innerWidth * 0.5
    s.facing = centerX >= s.x ? 1 : -1

    if (mood === 'HAPPY' || mood === 'ENERGETIC') {
      if (!s.underwater && s.grounded) {
        engine.triggerJump(0, 380, 'jump')
      }
      engine.spawnParticle('heart', s.facing * 8, -76)
      engine.spawnParticle('sparkle', -s.facing * 12, -66)
      engine.showMicroThought(species === 'black_cat' ? 'GOOD' : '顺应天时', 2.0)
      this.task = { kind: 'sit', timer: 3.5, targetX: s.x, targetY: s.y, speed: 0 }
    } else if (mood === 'THINKING') {
      s.vx = 0
      s.action = s.underwater ? 'swim' : 'curious'
      engine.spawnParticle('question', s.facing * 14, -78, '?')
      engine.showMicroThought(species === 'black_cat' ? '盯紧卦象' : '观象推演', 2.0)
      this.task = { kind: 'sit', timer: 4.5, targetX: s.x, targetY: s.y, speed: 0 }
    } else if (mood === 'GUIDE') {
      s.vx = 0
      s.action = s.underwater ? 'swim' : 'sit'
      engine.spawnParticle('sparkle', s.facing * 12, -74)
      engine.showMicroThought(species === 'black_cat' ? '陪你读这篇' : '为你荐好文', 2.0)
      this.task = { kind: 'sit', timer: 3.8, targetX: s.x, targetY: s.y, speed: 0 }
    }
  }

  /**
   * 被轻戳/点击抚摸时的可爱反馈
   */
  public reactToPetting(engine: PetPhysicsEngine, species: PixelPetSpecies = 'black_cat') {
    const s = engine.state
    engine.applySquash(1.16, 0.86)
    engine.spawnParticle('heart', (Math.random() - 0.5) * 18, -74)
    engine.spawnParticle('sparkle', (Math.random() - 0.5) * 24, -62)
    const pool =
      species === 'black_cat'
        ? ['GOOD', '咕噜咕噜', '盯...', '再摸一下']
        : ['呼噜呼噜', '月色真美', '好暖和', '摇尾巴']
    engine.showMicroThought(pool[Math.floor(Math.random() * pool.length)], 1.9)
    s.vx = 0
    if (!s.underwater && s.action !== 'perch') {
      s.action = 'sit'
    }
    this.task = { kind: 'sit', timer: 2.6, targetX: s.x, targetY: s.y, speed: 0 }
  }

  /**
   * 鼠标来回揉头触发的连击撒娇反馈（黑猫触发招牌 GOOD 彩蛋）
   */
  public reactToRubbing(engine: PetPhysicsEngine, species: PixelPetSpecies = 'black_cat') {
    const s = engine.state
    if (s.action === 'drag') return
    engine.applySquash(1.2, 0.83)
    engine.spawnParticle('heart', -10, -78)
    engine.spawnParticle('heart', 12, -72)
    engine.spawnParticle('sparkle', 0, -84)
    engine.showMicroThought(species === 'black_cat' ? 'GOOD' : '最喜欢揉头', 2.2)
    s.vx = 0
    if (!s.underwater && !s.perchedEl) {
      s.action = 'sit'
    }
    this.task = { kind: 'sit', timer: 3.0, targetX: s.x, targetY: s.y, speed: 0 }
  }

  /**
   * 强行重置任务（拖拽结束、归位后调用）
   */
  public resetDecision(delay = 1.4) {
    this.task = {
      kind: 'idle',
      timer: delay,
      targetX: 0,
      targetY: 0,
      speed: 0,
    }
  }

  /**
   * 每帧推进 AI 决策
   */
  public step(
    dt: number,
    engine: PetPhysicsEngine,
    options: { isMuted: boolean; holdStillForUI: boolean; species: PixelPetSpecies },
  ) {
    const s = engine.state
    this.chaseCooldown = Math.max(0, this.chaseCooldown - dt)
    this.coinAdmireCooldown = Math.max(0, this.coinAdmireCooldown - dt)
    this.hangingCoinCooldown = Math.max(0, this.hangingCoinCooldown - dt)
    this.perchCooldown = Math.max(0, this.perchCooldown - dt)
    this.curiousCooldown = Math.max(0, this.curiousCooldown - dt)

    // 1. 物理主导期（拖拽、坠落、跳跃腾空、出水抖毛中）不干预
    if (
      s.action === 'drag' ||
      s.action === 'fall' ||
      s.action === 'jump' ||
      s.action === 'pounce' ||
      s.action === 'shake'
    ) {
      return
    }

    // 2. 气泡或对话抽屉展示中：乖巧停步原地等待访客操作（彻底杜绝按钮漂移）
    if (options.holdStillForUI) {
      s.vx *= Math.pow(0.01, dt)
      if (s.underwater) {
        s.action = 'swim'
        s.vy *= Math.pow(0.1, dt)
      } else if (s.action !== 'perch') {
        s.action = 'sit'
      }
      return
    }

    // 3. 今日静音状态：安静打盹，极少走动
    if (options.isMuted) {
      s.vx *= Math.pow(0.02, dt)
      if (s.underwater) {
        s.action = 'swim'
      } else {
        s.action = 'nap'
        this.emitNapZzz(dt, engine)
      }
      return
    }

    // 4. 若当前处于卡片栖息状态：在卡片顶部端坐、舔爪或沿卡片顶边轻巧巡逻后跃下
    if (s.perchedEl) {
      this.task.timer -= dt
      this.perchSubTimer -= dt

      if (this.perchSubTimer <= 0) {
        const subRoll = Math.random()
        if (subRoll < 0.42) {
          this.perchSubState = 'patrol'
          this.perchPatrolDir = Math.random() > 0.5 ? 1 : -1
          this.perchSubTimer = 1.6 + Math.random() * 1.4
        } else if (subRoll < 0.72) {
          this.perchSubState = 'lick'
          this.perchSubTimer = 2.0 + Math.random() * 1.0
        } else {
          this.perchSubState = 'sit'
          this.perchSubTimer = 2.2 + Math.random() * 1.4
        }
      }

      if (this.perchSubState === 'patrol') {
        s.facing = this.perchPatrolDir
        s.vx = this.perchPatrolDir * 52
        s.action = 'walk'
      } else if (this.perchSubState === 'lick') {
        s.vx = 0
        s.action = 'lick'
      } else {
        s.vx = 0
        s.action = 'perch'
      }

      if (this.task.timer <= 0) {
        // 轻盈跳下卡片继续探索
        const jumpDir = Math.random() > 0.5 ? 1 : -1
        s.facing = jumpDir
        engine.triggerJump(jumpDir * 115, 290, 'jump')
        this.perchCooldown = 12
        this.perchSubState = 'sit'
        this.resetDecision(1.8)
      }
      return
    }

    // 5. 推进当前行为任务
    this.task.timer -= dt

    if (s.underwater) {
      this.stepUnderwaterTask(dt, engine, options.species)
    } else {
      this.stepSurfaceTask(dt, engine, options.species)
    }
  }

  /**
   * 水下行为推进：自在潜泳、追鱼、追接与拨弄落水古铜钱
   */
  private stepUnderwaterTask(dt: number, engine: PetPhysicsEngine, species: PixelPetSpecies) {
    const s = engine.state
    const env = getSceneEnvironment()

    // 铜钱刚从导航栏坠入水中瞬间：立刻兴奋中断闲逛前去追接！
    const hasCoin = Boolean(env.fallingCoin)
    if (hasCoin && !this.lastSawFallingCoin && this.task.kind !== 'admire_coin') {
      this.coinAdmireCooldown = 0
      this.startCoinPlayTask(env.fallingCoin!)
    }
    this.lastSawFallingCoin = hasCoin

    if (this.task.kind === 'chase_entity' && this.task.entity) {
      const fresh = this.findMatchingEntity(this.task.entity)
      if (!fresh || this.task.timer <= 0) {
        this.pickNextUnderwaterTask(engine)
        return
      }
      this.task.entity = fresh
      const dx = fresh.x - s.x
      const dy = fresh.y - (s.y - 34)
      const dist = Math.hypot(dx, dy)

      s.action = 'swim'
      if (Math.abs(dx) > 6) s.facing = dx > 0 ? 1 : -1

      // 朝游鱼优雅加速游近
      const swimAccel = 260
      s.vx += (dx / Math.max(1, dist)) * swimAccel * dt
      s.vy += (dy / Math.max(1, dist)) * swimAccel * dt

      // 靠得很近：惊动游鱼欢快摆尾游开 + 冒星芒
      if (dist < 56 && !this.task.disturbed) {
        this.task.disturbed = true
        emitPetDisturbEntity(fresh.kind, fresh.index, s.x, s.y - 34)
        engine.spawnParticle('sparkle', s.facing * 14, -44)
        engine.showMicroThought(species === 'black_cat' ? '小鱼别跑' : '游鱼惊起', 1.8)
        this.chaseCooldown = 6.5
        this.task.timer = 0.6
      }
      return
    }

    if (this.task.kind === 'admire_coin' && env.fallingCoin) {
      const coin = env.fallingCoin
      const stage = this.task.coinStage ?? 'approach'
      const batCount = this.task.coinBatCount ?? 0

      // 始终用眼神盯着闪闪发光的古铜钱
      engine.setLookTarget(coin.x, coin.y, true)
      s.action = 'swim'

      if (stage === 'wait_glide') {
        // 轻拍后悬停欣赏铜钱翻滚滑行，随后顺势再逗一次
        s.facing = coin.x >= s.x ? 1 : -1
        s.vx *= Math.pow(0.08, dt)
        s.vy *= Math.pow(0.08, dt)
        this.task.coinStageTimer = (this.task.coinStageTimer ?? 0.85) - dt
        if (this.task.coinStageTimer <= 0) {
          if (batCount < 2 && this.task.timer > 1.8) {
            this.task.coinStage = 'approach'
          } else {
            this.coinAdmireCooldown = 11
            this.pickNextUnderwaterTask(engine)
          }
        }
        return
      }

      if (stage === 'inspect') {
        s.facing = coin.x >= s.x ? 1 : -1
        s.vx *= Math.pow(0.06, dt)
        s.vy *= Math.pow(0.06, dt)
        this.task.coinStageTimer = (this.task.coinStageTimer ?? 0.9) - dt
        if (this.task.coinStageTimer <= 0) {
          this.performCoinBat(engine, coin, species)
        }
        return
      }

      // stage === 'approach'：朝下沉或静躺的铜钱游近
      const isFalling = coin.state === 'falling'
      const standOffset = isFalling ? 18 : 34
      const targetX = coin.x + (s.x >= coin.x ? standOffset : -standOffset)
      const targetY = Math.min(window.innerHeight - 22, coin.y + (isFalling ? 12 : 4))
      const dx = targetX - s.x
      const dy = targetY - s.y
      const dist = Math.hypot(dx, dy)

      if (dist > 22 && this.task.timer > 0) {
        s.facing = dx >= 0 ? 1 : -1
        const swimAccel = isFalling ? 250 : 195
        s.vx += (dx / dist) * swimAccel * dt
        s.vy += (dy / dist) * swimAccel * dt
      } else if (this.task.timer > 0) {
        s.facing = coin.x >= s.x ? 1 : -1
        if (isFalling || batCount > 0) {
          // 下落接截或第二下追玩：直接伸爪轻拍拨弄！
          this.performCoinBat(engine, coin, species)
        } else {
          // 首次游到池底铜钱旁：先好奇端详再伸爪拨弄
          this.task.coinStage = 'inspect'
          this.task.coinStageTimer = 0.95
          engine.spawnParticle('question', s.facing * 10, -68, '?')
          engine.showMicroThought(species === 'black_cat' ? '亮晶晶...' : '古韵灵钱', 1.5)
        }
      }

      if (this.task.timer <= 0) {
        this.coinAdmireCooldown = 11
        this.pickNextUnderwaterTask(engine)
      }
      return
    }

    if (this.task.kind === 'swim_patrol') {
      const dx = this.task.targetX - s.x
      const dy = this.task.targetY - s.y
      const dist = Math.hypot(dx, dy)
      s.action = 'swim'

      if (dist > 28 && this.task.timer > 0) {
        if (Math.abs(dx) > 8) s.facing = dx > 0 ? 1 : -1
        s.vx += (dx / dist) * 170 * dt
        s.vy += (dy / dist) * 170 * dt
      } else {
        this.pickNextUnderwaterTask(engine)
      }
      return
    }

    // 刚进入水下或旧陆地任务完成：切入水下决策
    this.pickNextUnderwaterTask(engine)
  }

  private startCoinPlayTask(coin: { x: number; y: number }) {
    this.task = {
      kind: 'admire_coin',
      timer: 8.5,
      targetX: coin.x,
      targetY: coin.y,
      speed: 120,
      disturbed: false,
      coinStage: 'approach',
      coinStageTimer: 0,
      coinBatCount: 0,
    }
  }

  private performCoinBat(
    engine: PetPhysicsEngine,
    coin: { x: number; y: number; state: 'falling' | 'flattening' | 'resting' },
    species: PixelPetSpecies,
  ) {
    const s = engine.state
    const nextCount = (this.task.coinBatCount ?? 0) + 1
    this.task.coinBatCount = nextCount
    this.task.coinStage = 'wait_glide'
    this.task.coinStageTimer = 0.95

    s.facing = coin.x >= s.x ? 1 : -1
    s.vx = s.facing * 42
    engine.applySquash(1.2, 0.84)
    emitPetDisturbEntity('coin', 0, s.x, s.y - 20)
    engine.spawnParticle('sparkle', s.facing * 18, -32)
    engine.spawnParticle('sparkle', s.facing * 26, -46)

    const catTexts = coin.state === 'falling' ? ['接住金币', '叮当！'] : ['叮当！', 'GOOD', '滚起来啦']
    const foxTexts = coin.state === 'falling' ? ['灵钱落水', '接住了'] : ['乾坤生吉', '叮咚', '金波荡漾']
    const pool = species === 'black_cat' ? catTexts : foxTexts
    engine.showMicroThought(pool[Math.floor(Math.random() * pool.length)], 1.8)
  }

  private pickNextUnderwaterTask(engine: PetPhysicsEngine) {
    const s = engine.state
    const env = getSceneEnvironment()
    const w = window.innerWidth
    const h = window.innerHeight

    // 优先检测水下或池底是否存在落水铜钱（高达 65% 概率主动游去玩铜钱）
    if (env.fallingCoin && this.coinAdmireCooldown <= 0) {
      if (env.fallingCoin.state === 'falling' || Math.random() < 0.65) {
        this.startCoinPlayTask(env.fallingCoin)
        return
      }
    }

    // 次优先检测附近是否有游鱼可追逐
    if (this.chaseCooldown <= 0) {
      const fish = this.pickNearestEntity(s.x, s.y - 30, ['fish'], 320)
      if (fish && Math.random() < 0.55) {
        this.task = {
          kind: 'chase_entity',
          timer: 4.5,
          targetX: fish.x,
          targetY: fish.y,
          speed: 130,
          entity: fish,
          disturbed: false,
        }
        return
      }
    }

    // 常规水下自由巡游
    const shoreY = getSceneWaterShoreY(s.x)
    const minY = Math.max(120, shoreY + 42)
    const maxY = h - 28
    const targetX = 80 + Math.random() * Math.max(100, w - 160)
    const targetY = minY + Math.random() * Math.max(30, maxY - minY)

    this.task = {
      kind: 'swim_patrol',
      timer: 4.0 + Math.random() * 3.0,
      targetX,
      targetY,
      speed: 85,
    }
  }

  /**
   * 陆地/浅水岸行为推进：漫步、仰望/微风轻晃顶部铜钱挂坠、追扑花瓣/萤火虫、跃上卡片、坐看、打盹
   */
  private stepSurfaceTask(dt: number, engine: PetPhysicsEngine, species: PixelPetSpecies) {
    const s = engine.state
    this.lastSawFallingCoin = false

    // 0. 仰望顶部导航栏铜钱挂坠并跃起引风轻晃
    if (this.task.kind === 'watch_hanging_coin') {
      const coinPos = getCoinPosition()
      if (!coinPos.active || isCoinSubmerged() || this.task.timer <= 0) {
        this.pickNextSurfaceTask(engine)
        return
      }
      s.facing = coinPos.x >= s.x ? 1 : -1
      s.vx = 0
      s.action = 'curious'
      engine.setLookTarget(coinPos.x, coinPos.y, true)

      if (!this.task.disturbed && this.task.timer < 1.35) {
        this.task.disturbed = true
        // 轻巧一跃并引动一阵微风，让导航栏里的真实铜钱挂坠跟着晃起来！
        engine.triggerJump(s.facing * 26, 310, 'jump')
        triggerWindGust(0.8, s.facing)
        engine.spawnParticle('sparkle', s.facing * 12, -78)
        engine.showMicroThought(
          species === 'black_cat' ? '想够铜钱' : '风动灵钱',
          1.9,
        )
        this.hangingCoinCooldown = 22
        this.task = { kind: 'idle', timer: 1.5, targetX: s.x, targetY: s.y, speed: 0 }
      }
      return
    }

    // 0.5. 鼠标在近旁静置超过 1.5s：停下动作歪头好奇对视
    if (
      s.cursorNearTimer > 1.55 &&
      this.curiousCooldown <= 0 &&
      (this.task.kind === 'idle' || this.task.kind === 'sit')
    ) {
      s.facing = s.lastCursorX >= s.x ? 1 : -1
      s.vx = 0
      s.action = 'curious'
      engine.spawnParticle('question', s.facing * 14, -76, '?')
      engine.showMicroThought(species === 'black_cat' ? '盯...' : '嗯？', 1.7)
      this.curiousCooldown = 14
      this.task = { kind: 'curious', timer: 1.9, targetX: s.x, targetY: s.y, speed: 0 }
      return
    }

    // 1. 追扑花瓣 / 竹叶 / 萤火虫
    if (this.task.kind === 'chase_entity' && this.task.entity) {
      const fresh = this.findMatchingEntity(this.task.entity)
      if (!fresh || this.task.timer <= 0) {
        this.pickNextSurfaceTask(engine)
        return
      }
      this.task.entity = fresh
      const dx = fresh.x - s.x
      const absDx = Math.abs(dx)
      const dy = s.y - fresh.y // 正值表示目标在桌宠上方

      s.facing = dx >= 0 ? 1 : -1

      if (absDx > 38) {
        s.action = 'chase'
        const targetVx = s.facing * 145
        s.vx += (targetVx - s.vx) * Math.min(1, dt * 7)
      } else {
        // 距离够近：轻巧扑跳！
        if (!this.task.disturbed) {
          this.task.disturbed = true
          if (dy > 26 && dy < 150) {
            engine.triggerJump(s.facing * 75, Math.min(460, 290 + dy * 1.4), 'pounce')
          } else {
            engine.applySquash(1.18, 0.85)
          }
          emitPetDisturbEntity(fresh.kind, fresh.index, s.x, s.y - 36)
          engine.spawnParticle('sparkle', s.facing * 12, -56)
          if (fresh.kind === 'firefly') {
            engine.showMicroThought(species === 'white_fox' ? '扑到夜萤啦' : '亮晶晶', 1.8)
          } else {
            engine.showMicroThought(species === 'black_cat' ? '抓到花瓣啦' : '落英缤纷', 1.8)
          }
          this.chaseCooldown = 7.5
          this.task = { kind: 'idle', timer: 1.5, targetX: s.x, targetY: s.y, speed: 0 }
        }
      }
      return
    }

    // 2. 水岸踱步漫步
    if (this.task.kind === 'walk') {
      const dx = this.task.targetX - s.x
      const absDx = Math.abs(dx)
      if (absDx < 14 || this.task.timer <= 0) {
        s.vx = 0
        s.action = 'idle'
        this.pickNextSurfaceTask(engine)
        return
      }

      const dir: 1 | -1 = dx > 0 ? 1 : -1
      s.facing = dir
      // 靠近目标点时平滑减速停步
      const decelFactor = Math.min(1, absDx / 60)
      const desiredVx = dir * this.task.speed * Math.max(0.35, decelFactor)
      s.vx += (desiredVx - s.vx) * Math.min(1, dt * 6.5)
      s.action = this.task.speed > 105 ? 'trot' : 'walk'
      return
    }

    // 3. 蜷缩打盹 -> 醒来先优雅伸个懒腰！
    if (this.task.kind === 'nap') {
      s.action = 'nap'
      s.vx = 0
      this.emitNapZzz(dt, engine)
      if (this.task.timer <= 0) {
        s.action = 'stretch'
        engine.applySquash(1.06, 0.94)
        this.task = { kind: 'stretch', timer: 1.5, targetX: s.x, targetY: s.y, speed: 0 }
      }
      return
    }

    // 4. 睡醒伸懒腰 / 端坐舔爪 / 歪头好奇
    if (
      this.task.kind === 'stretch' ||
      this.task.kind === 'lick' ||
      this.task.kind === 'curious'
    ) {
      s.action = this.task.kind
      s.vx = 0
      if (this.task.timer <= 0) {
        this.pickNextSurfaceTask(engine)
      }
      return
    }

    // 5. 端坐 / 发呆观察
    if (this.task.kind === 'sit' || this.task.kind === 'idle') {
      s.action = this.task.kind
      s.vx = 0
      if (this.task.timer <= 0) {
        this.pickNextSurfaceTask(engine)
      }
      return
    }

    // 其他水下遗留任务平滑切回地面决策
    this.pickNextSurfaceTask(engine)
  }

  private pickNextSurfaceTask(engine: PetPhysicsEngine) {
    const s = engine.state
    const w = window.innerWidth

    // A. 检查附近是否有可追扑的花瓣、竹叶或萤火虫
    if (this.chaseCooldown <= 0) {
      const prey = this.pickNearestEntity(s.x, s.y - 36, ['petal', 'bamboo', 'firefly'], 280)
      if (prey && Math.random() < 0.42) {
        this.task = {
          kind: 'chase_entity',
          timer: 4.0,
          targetX: prey.x,
          targetY: prey.y,
          speed: 145,
          entity: prey,
          disturbed: false,
        }
        return
      }
    }

    // A2. 顶部导航栏铜钱挂坠可见时，若走到其下方附近则偶发停步仰望并跃起引风轻晃它
    if (this.hangingCoinCooldown <= 0) {
      const coinPos = getCoinPosition()
      if (
        coinPos.active &&
        !isCoinSubmerged() &&
        Math.abs(coinPos.x - s.x) < 220 &&
        Math.random() < 0.28
      ) {
        s.facing = coinPos.x >= s.x ? 1 : -1
        engine.spawnParticle('question', s.facing * 12, -74, '?')
        this.task = {
          kind: 'watch_hanging_coin',
          timer: 2.3,
          targetX: coinPos.x,
          targetY: coinPos.y,
          speed: 0,
          disturbed: false,
        }
        return
      }
    }

    // B. 偶发发现附近文章卡片顶边，轻盈跃上去坐一会儿
    if (this.perchCooldown <= 0 && Math.random() < 0.18) {
      const platform = engine.findNearbyPerchPlatform(190, 175)
      if (platform) {
        const landX = Math.max(platform.left + 16, Math.min(platform.right - 16, s.x))
        const dx = landX - s.x
        const dy = s.y - platform.top
        const jumpSpeed = Math.min(680, Math.sqrt(2 * 1550 * (dy + 42)))
        const flightTime = (jumpSpeed / 1550) * 1.45
        const vx = Math.max(-240, Math.min(240, dx / Math.max(0.25, flightTime)))
        s.facing = dx >= 0 ? 1 : -1
        engine.triggerJump(vx, jumpSpeed, 'jump')
        this.task = {
          kind: 'perch',
          timer: 7.5 + Math.random() * 4.5,
          targetX: landX,
          targetY: platform.top,
          speed: 0,
        }
        this.perchCooldown = 16
        return
      }
    }

    // C. 日常生态行为概率分布：漫步 42% / 端坐 18% / 舔爪理毛 14% / 原地闲逛 12% / 蜷睡 14%
    const roll = Math.random()
    if (roll < 0.42) {
      const minX = 76
      const maxX = Math.max(minX + 40, w - 76)
      // 尽量挑选有一定距离的目标点，避免原地踏步
      let targetX = minX + Math.random() * (maxX - minX)
      if (Math.abs(targetX - s.x) < 110) {
        targetX = s.x > w * 0.5 ? minX + Math.random() * (w * 0.35) : w * 0.6 + Math.random() * (w * 0.3)
        targetX = Math.max(minX, Math.min(maxX, targetX))
      }
      const speed = Math.random() < 0.25 ? 115 : 68 + Math.random() * 24
      this.task = {
        kind: 'walk',
        timer: 7.0,
        targetX,
        targetY: s.y,
        speed,
      }
    } else if (roll < 0.60) {
      this.task = {
        kind: 'sit',
        timer: 3.0 + Math.random() * 3.0,
        targetX: s.x,
        targetY: s.y,
        speed: 0,
      }
    } else if (roll < 0.74) {
      this.task = {
        kind: 'lick',
        timer: 2.2 + Math.random() * 1.4,
        targetX: s.x,
        targetY: s.y,
        speed: 0,
      }
    } else if (roll < 0.86) {
      this.task = {
        kind: 'idle',
        timer: 2.2 + Math.random() * 2.2,
        targetX: s.x,
        targetY: s.y,
        speed: 0,
      }
    } else {
      this.task = {
        kind: 'nap',
        timer: 5.5 + Math.random() * 4.0,
        targetX: s.x,
        targetY: s.y,
        speed: 0,
      }
    }
  }

  private emitNapZzz(dt: number, engine: PetPhysicsEngine) {
    this.zzzTimer -= dt
    if (this.zzzTimer <= 0) {
      this.zzzTimer = 1.55
      engine.spawnParticle(
        'zzz',
        engine.state.facing * 12,
        -48,
        Math.random() > 0.45 ? 'Z' : 'z',
      )
    }
  }

  private pickNearestEntity(
    px: number,
    py: number,
    kinds: SceneTargetEntity['kind'][],
    maxDist: number,
  ): SceneTargetEntity | null {
    const targets = getSceneTargetEntities()
    let best: SceneTargetEntity | null = null
    let bestDist = maxDist
    for (const t of targets) {
      if (!kinds.includes(t.kind)) continue
      const d = Math.hypot(t.x - px, t.y - py)
      if (d < bestDist) {
        bestDist = d
        best = t
      }
    }
    return best
  }

  private findMatchingEntity(ref: SceneTargetEntity): SceneTargetEntity | null {
    const targets = getSceneTargetEntities()
    for (const t of targets) {
      if (t.kind === ref.kind && t.index === ref.index) {
        return t
      }
    }
    return null
  }
}
