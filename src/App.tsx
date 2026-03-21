import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

type QuizQuestion = {
  id: number
  keyLabel: string
  category: string
  level: string
  instruction: string
  progression: string
  options: string[]
  correctIndex: number
}

type PlaybackMode = 'block' | 'arpeggio'
type StylePreference = 'pop' | 'balanced' | 'functional'
type OptionDisplayMode = 'chord' | 'degree'

type ProgressionTemplate = {
  keyLabel: string
  category: string
  level: string
  progression: string
  degrees: number[]
}

type MajorKeyProfile = {
  label: string
  scale: [string, string, string, string, string, string, string]
}

type DegreePattern = {
  category: string
  level: string
  degrees: [number, number, number, number, number, number, number]
}

type DifficultyRule = {
  allowedDegrees: number[]
  mutateCount: 1 | 2
}

const DEFAULT_INSTRUCTION = '聆听和弦进行，判断是什么级数'
const ROUND_SIZE = 10
const ALL_FILTER = '全部'
const CORE_KEY_LABELS = ['C 调', 'G 调', 'F 调', 'D 调', 'A 调']
const STYLE_LABELS: Record<StylePreference, string> = {
  pop: '偏流行',
  balanced: '均衡',
  functional: '偏功能',
}

const normalizeLevelLabel = (level: string) => {
  if (level === '六级') {
    return '初级'
  }
  if (level === '七级') {
    return '高级'
  }
  return level
}

const MAJOR_KEYS: MajorKeyProfile[] = [
  { label: 'C 调', scale: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] },
  { label: 'G 调', scale: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'] },
  { label: 'D 调', scale: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'] },
  { label: 'A 调', scale: ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'] },
  { label: 'E 调', scale: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'] },
  { label: 'B 调', scale: ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'] },
  { label: 'F# 调', scale: ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'F'] },
  { label: 'Db 调', scale: ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'] },
  { label: 'Ab 调', scale: ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'] },
  { label: 'Eb 调', scale: ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'] },
  { label: 'Bb 调', scale: ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'] },
  { label: 'F 调', scale: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'] },
]

const DEGREE_PATTERNS: DegreePattern[] = [
  { category: '流行套路', level: '初级', degrees: [1, 5, 6, 4, 1, 5, 1] },
  { category: '流行套路', level: '初级', degrees: [6, 4, 1, 5, 1, 5, 1] },
  { category: '流行套路', level: '初级', degrees: [1, 4, 5, 1, 6, 4, 1] },
  { category: '流行套路', level: '初级', degrees: [6, 5, 4, 1, 5, 4, 1] },
  { category: '流行套路', level: '初级', degrees: [1, 5, 4, 1, 6, 5, 1] },
  { category: '流行套路', level: '初级', degrees: [6, 1, 4, 5, 1, 4, 1] },
  { category: '流行套路', level: '初级', degrees: [1, 4, 6, 5, 1, 5, 1] },
  { category: '流行套路', level: '初级', degrees: [6, 4, 5, 1, 4, 5, 1] },
  { category: '流行套路', level: '初级', degrees: [1, 5, 1, 4, 6, 5, 1] },
  { category: '流行套路', level: '初级', degrees: [6, 5, 1, 4, 1, 5, 1] },

  { category: '流行套路', level: '高级', degrees: [6, 3, 4, 5, 1, 5, 1] },
  { category: '功能和声', level: '高级', degrees: [6, 3, 4, 1, 2, 5, 1] },
  { category: '流行套路', level: '高级', degrees: [1, 3, 4, 5, 1, 6, 4] },
  { category: '功能和声', level: '高级', degrees: [6, 2, 4, 5, 1, 2, 5] },
  { category: '流行套路', level: '高级', degrees: [1, 6, 3, 4, 1, 5, 1] },
  { category: '功能和声', level: '高级', degrees: [3, 6, 2, 5, 1, 4, 5] },
  { category: '流行套路', level: '高级', degrees: [6, 3, 2, 5, 1, 4, 1] },
  { category: '功能和声', level: '高级', degrees: [1, 3, 6, 2, 5, 1, 5] },
  { category: '流行套路', level: '高级', degrees: [6, 2, 4, 1, 5, 4, 1] },
  { category: '功能和声', level: '高级', degrees: [3, 4, 1, 2, 5, 1, 5] },

  { category: '功能和声', level: '进阶', degrees: [6, 1, 2, 5, 1, 2, 5] },
  { category: '流行套路', level: '进阶', degrees: [6, 4, 1, 5, 3, 6, 2] },
  { category: '功能和声', level: '进阶', degrees: [1, 3, 6, 4, 2, 5, 1] },
  { category: '流行套路', level: '进阶', degrees: [6, 2, 5, 1, 3, 4, 5] },
  { category: '功能和声', level: '进阶', degrees: [3, 6, 4, 2, 5, 1, 2] },
  { category: '流行套路', level: '进阶', degrees: [1, 6, 2, 5, 3, 4, 1] },
  { category: '功能和声', level: '进阶', degrees: [6, 3, 2, 5, 1, 3, 4] },
  { category: '流行套路', level: '进阶', degrees: [1, 4, 3, 6, 2, 5, 1] },
  { category: '功能和声', level: '进阶', degrees: [3, 4, 6, 2, 5, 1, 5] },
  { category: '流行套路', level: '进阶', degrees: [6, 1, 3, 4, 2, 5, 1] },

  { category: '功能和声', level: '大师', degrees: [7, 3, 6, 2, 5, 1, 1] },
  { category: '功能和声', level: '大师', degrees: [7, 3, 4, 5, 1, 2, 5] },
  { category: '功能和声', level: '大师', degrees: [1, 7, 3, 6, 2, 5, 1] },
  { category: '功能和声', level: '大师', degrees: [3, 7, 6, 2, 5, 1, 5] },
  { category: '功能和声', level: '大师', degrees: [6, 7, 3, 4, 2, 5, 1] },
  { category: '功能和声', level: '大师', degrees: [1, 3, 7, 6, 2, 5, 1] },
  { category: '功能和声', level: '大师', degrees: [7, 6, 2, 5, 1, 3, 4] },
  { category: '功能和声', level: '大师', degrees: [3, 4, 7, 6, 2, 5, 1] },
  { category: '功能和声', level: '大师', degrees: [1, 7, 6, 2, 5, 1, 5] },
  { category: '功能和声', level: '大师', degrees: [7, 3, 6, 4, 2, 5, 1] },
]

const DIFFICULTY_RULES: Record<string, DifficultyRule> = {
  初级: { allowedDegrees: [1, 4, 5, 6], mutateCount: 1 },
  高级: { allowedDegrees: [1, 2, 3, 4, 5, 6], mutateCount: 1 },
  进阶: { allowedDegrees: [1, 2, 3, 4, 5, 6], mutateCount: 2 },
  大师: { allowedDegrees: [1, 2, 3, 4, 5, 6, 7], mutateCount: 2 },
}

const buildWeakDegreeVariants = (
  base: DegreePattern['degrees'],
  rule: DifficultyRule,
): DegreePattern['degrees'][] => {
  const mutableIndexes = [1, 2, 3, 4, 5]

  const mutateAt = (
    source: DegreePattern['degrees'],
    targetIdx: number,
    seedOffset: number,
  ): DegreePattern['degrees'] => {
    const variant = [...source] as DegreePattern['degrees']
    const pool = rule.allowedDegrees.filter((degree) => degree !== variant[targetIdx])

    if (pool.length === 0) {
      return variant
    }

    variant[targetIdx] = pool[(seedOffset + targetIdx) % pool.length]
    return variant
  }

  const oneStep = mutateAt(base, mutableIndexes[(base[1] + base[3]) % mutableIndexes.length], 1)
  const twoStep = mutateAt(base, mutableIndexes[(base[2] + base[4]) % mutableIndexes.length], 2)

  const variants: DegreePattern['degrees'][] = [oneStep, twoStep]

  if (rule.mutateCount === 2) {
    const twoPoint = mutateAt(
      mutateAt(base, mutableIndexes[(base[0] + 1) % mutableIndexes.length], 3),
      mutableIndexes[(base[5] + 2) % mutableIndexes.length],
      4,
    )
    variants.push(twoPoint)
  }

  const seen = new Set<string>()
  return variants.filter((variant) => {
    const key = variant.join('-')
    if (key === base.join('-') || seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}

const NOTE_INDEX: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
}

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const FLAT_KEY_LABELS = new Set(['F 调', 'Bb 调', 'Eb 调', 'Ab 调', 'Db 调'])

const CHORD_REG = /^([A-G](?:#|b)?)(m|dim)?$/
const keyScaleMap = new Map(MAJOR_KEYS.map((item) => [item.label, item.scale]))

const EXPECTED_QUALITIES: Array<'maj' | 'min' | 'dim'> = [
  'maj',
  'min',
  'min',
  'maj',
  'maj',
  'min',
  'dim',
]

const chordToMidi = (symbol: string) => {
  const normalized = symbol.trim()
  const match = normalized.match(CHORD_REG)

  if (!match) {
    return [57, 60, 64]
  }

  const root = match[1]
  const quality = match[2] ?? ''
  const rootMidi = 48 + NOTE_INDEX[root]

  const intervals =
    quality === 'm' ? [0, 3, 7, 12] : quality === 'dim' ? [0, 3, 6, 12] : [0, 4, 7, 12]

  return intervals.map((interval) => rootMidi + interval)
}

const midiToFreq = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const shuffleIndices = (count: number) => {
  const indices = Array.from({ length: count }, (_, idx) => idx)

  for (let idx = indices.length - 1; idx > 0; idx -= 1) {
    const randomIdx = Math.floor(Math.random() * (idx + 1))
    ;[indices[idx], indices[randomIdx]] = [indices[randomIdx], indices[idx]]
  }

  return indices
}

const pickDeterministic = (pool: string[], seed: number, amount: number) => {
  const picked: string[] = []
  const seen = new Set<number>()
  let offset = 0

  while (picked.length < amount && offset < pool.length * 2) {
    const idx = (seed + offset * 5) % pool.length
    if (!seen.has(idx)) {
      seen.add(idx)
      picked.push(pool[idx])
    }
    offset += 1
  }

  return picked
}

const pickDeterministicFilled = (pool: string[], seed: number, amount: number) => {
  if (pool.length === 0) {
    return []
  }

  const uniquePicked = pickDeterministic(pool, seed, amount)
  if (uniquePicked.length >= amount) {
    return uniquePicked
  }

  const filled = [...uniquePicked]
  let offset = 0
  while (filled.length < amount) {
    const idx = (seed + offset * 3) % pool.length
    filled.push(pool[idx])
    offset += 1
  }

  return filled
}

const degreeDistance = (left: number[], right: number[]) => {
  return left.reduce((score, degree, idx) => {
    return score + (degree === right[idx] ? 0 : 1)
  }, 0)
}

const buildMutatedProgressions = (
  template: ProgressionTemplate,
  keyProfile: MajorKeyProfile,
  rule: DifficultyRule,
) => {
  const base = [...template.degrees]
  const result = new Set<string>()
  const mutableIndexes = [1, 2, 3, 4, 5]

  mutableIndexes.forEach((targetIdx, idxSeed) => {
    for (let variation = 0; variation < rule.mutateCount; variation += 1) {
      const variant = [...base] as [number, number, number, number, number, number, number]
      const pool = rule.allowedDegrees.filter((degree) => degree !== variant[targetIdx])
      if (pool.length === 0) {
        continue
      }

      const pick = pool[(idxSeed + variation * 2) % pool.length]
      variant[targetIdx] = pick

      if (variation === 1) {
        const partnerIdx = mutableIndexes[(idxSeed + 2) % mutableIndexes.length]
        const partnerPool = rule.allowedDegrees.filter((degree) => degree !== variant[partnerIdx])
        if (partnerPool.length > 0) {
          variant[partnerIdx] = partnerPool[(idxSeed + 1) % partnerPool.length]
        }
      }

      const progression = variant.map((degree) => degreeToChord(keyProfile.scale, degree)).join('-')
      if (progression !== template.progression) {
        result.add(progression)
      }
    }
  })

  return [...result]
}

const progressionToDegrees = (progression: string, keyLabel: string) => {
  return progression
    .split('-')
    .map((chord) => {
      const scale = keyScaleMap.get(keyLabel)
      if (!scale) {
        return chord
      }

      const parsed = chord.trim().match(CHORD_REG)
      if (!parsed) {
        return chord
      }

      const root = parsed[1]
      const quality = parsed[2] === 'm' ? 'min' : parsed[2] === 'dim' ? 'dim' : 'maj'

      const degreeIndex = scale.indexOf(root)
      if (degreeIndex >= 0) {
        const degree = degreeIndex + 1
        const expected = EXPECTED_QUALITIES[degreeIndex]

        if (quality === expected) {
          return String(degree)
        }

        if (expected === 'min' && quality === 'maj') {
          const targetRoot = shiftRoot(root, 5, keyLabel)
          const targetIndex = scale.indexOf(targetRoot)
          const targetDegree = targetIndex >= 0 ? targetIndex + 1 : '?'
          return `${degree}(V/${targetDegree})`
        }

        if (expected === 'maj' && quality === 'min') {
          return `${degree}(借用)`
        }

        return `${degree}(变化)`
      }

      const rootSemitone = NOTE_INDEX[root]
      if (rootSemitone !== undefined) {
        for (let idx = 0; idx < scale.length; idx += 1) {
          const scaleSemitone = NOTE_INDEX[scale[idx]]
          if (scaleSemitone === undefined) {
            continue
          }

          if (rootSemitone === (scaleSemitone + 11) % 12) {
            return `b${idx + 1}`
          }

          if (rootSemitone === (scaleSemitone + 1) % 12) {
            return `#${idx + 1}`
          }
        }
      }

      return chord
    })
    .join('-')
}

const shiftRoot = (root: string, semitone: number, keyLabel: string) => {
  const base = NOTE_INDEX[root]
  if (base === undefined) {
    return root
  }

  const shifted = (base + semitone + 120) % 12
  const preferFlats = FLAT_KEY_LABELS.has(keyLabel)
  return preferFlats ? FLAT_NOTES[shifted] : SHARP_NOTES[shifted]
}

const compareProgressions = (selected: string, correct: string, keyLabel: string) => {
  const selectedChords = selected.split('-').map((item) => item.trim())
  const correctChords = correct.split('-').map((item) => item.trim())
  const selectedDegrees = progressionToDegrees(selected, keyLabel).split('-')
  const correctDegrees = progressionToDegrees(correct, keyLabel).split('-')

  const length = Math.min(selectedChords.length, correctChords.length)
  const diffs: string[] = []

  for (let idx = 0; idx < length; idx += 1) {
    if (selectedChords[idx] !== correctChords[idx]) {
      diffs.push(`第${idx + 1}位 ${selectedDegrees[idx]} -> ${correctDegrees[idx]}`)
    }
  }

  return diffs
}

const pickRandom = (pool: number[], amount: number) => {
  if (amount <= 0 || pool.length === 0) {
    return []
  }

  return shuffleIndices(pool.length)
    .slice(0, Math.min(amount, pool.length))
    .map((idx) => pool[idx])
}

const classifyStyle = (category: string) => {
  if (category.includes('流行')) {
    return 'pop'
  }
  if (category.includes('功能') || category.includes('特殊')) {
    return 'functional'
  }
  return 'neutral'
}

const degreeToChord = (scale: MajorKeyProfile['scale'], degree: number) => {
  const root = scale[degree - 1]
  if (degree === 1 || degree === 4 || degree === 5) {
    return root
  }
  if (degree === 7) {
    return `${root}dim`
  }
  return `${root}m`
}

const buildMixedTemplates = () => {
  const diatonicTemplates = MAJOR_KEYS.flatMap((keyProfile) => {
    const seen = new Set<string>()

    return DEGREE_PATTERNS.flatMap((pattern) => {
      const rule = DIFFICULTY_RULES[pattern.level] ?? DIFFICULTY_RULES['进阶']
      const degreeSets = [pattern.degrees, ...buildWeakDegreeVariants(pattern.degrees, rule)]

      const built: ProgressionTemplate[] = []

      degreeSets.forEach((degrees) => {
        const progression = degrees.map((degree) => degreeToChord(keyProfile.scale, degree)).join('-')
        const signature = `${pattern.level}|${progression}`

        if (seen.has(signature)) {
          return
        }

        seen.add(signature)
        built.push({
          keyLabel: keyProfile.label,
          category: pattern.category,
          level: pattern.level,
          progression,
          degrees,
        })
      })

      return built
    })
  })

  const specialTemplates = MAJOR_KEYS.flatMap((keyProfile) => {
    const [i, ii, iii, iv, v, vi] = keyProfile.scale

    const borrowedIv = `${iv}m`
    const secondaryDominantVOfV = ii
    const secondaryDominantVOfIi = vi
    const flatVII = shiftRoot(i, -2, keyProfile.label)
    const sharpIvDim = `${shiftRoot(iv, 1, keyProfile.label)}dim`

    return [
      {
        keyLabel: keyProfile.label,
        category: '特殊和声',
        level: '进阶',
        progression: `${vi}m-${secondaryDominantVOfV}-${v}-${i}-${borrowedIv}-${v}-${i}`,
        degrees: [6, 2, 5, 1, 4, 5, 1],
      },
      {
        keyLabel: keyProfile.label,
        category: '特殊和声',
        level: '进阶',
        progression: `${i}-${secondaryDominantVOfIi}-${ii}m-${v}-${i}-${flatVII}-${iv}`,
        degrees: [1, 6, 2, 5, 1, 0, 4],
      },
      {
        keyLabel: keyProfile.label,
        category: '特殊和声',
        level: '大师',
        progression: `${i}-${sharpIvDim}-${v}-${iii}m-${vi}m-${ii}m-${v}`,
        degrees: [1, 0, 5, 3, 6, 2, 5],
      },
      {
        keyLabel: keyProfile.label,
        category: '特殊和声',
        level: '大师',
        progression: `${vi}m-${borrowedIv}-${i}-${flatVII}-${iv}-${v}-${i}`,
        degrees: [6, 4, 1, 0, 4, 5, 1],
      },
    ]
  })

  return [...diatonicTemplates, ...specialTemplates]
}

const buildQuestionsFromTemplates = (templates: ProgressionTemplate[]) => {
  return templates.map((template, index) => {
    const allOthers = templates.filter((_, idx) => idx !== index)
    const sameKeyLevel = allOthers.filter(
      (item) => item.keyLabel === template.keyLabel && item.level === template.level,
    )
    const nearPool = (sameKeyLevel.length > 0 ? sameKeyLevel : allOthers)
      .map((item) => ({ item, score: degreeDistance(item.degrees, template.degrees) }))
      .sort((left, right) => left.score - right.score)
      .map(({ item }) => item.progression)

    const sameKeyProfile = MAJOR_KEYS.find((item) => item.label === template.keyLabel) ?? MAJOR_KEYS[0]
    const rule = DIFFICULTY_RULES[template.level] ?? DIFFICULTY_RULES['进阶']
    const mutatedPool = buildMutatedProgressions(template, sameKeyProfile, rule)

    const fallbackPool = allOthers
      .filter((item) => item.keyLabel === template.keyLabel)
      .map((item) => item.progression)

    const candidates = Array.from(new Set([...nearPool, ...mutatedPool, ...fallbackPool])).filter(
      (value) => value !== template.progression,
    )
    const distractors = pickDeterministicFilled(candidates, index * 7 + 3, 3)

    const correctIndex = index % 4
    const options = new Array<string>(4)
    let distractorIdx = 0

    for (let optionIdx = 0; optionIdx < 4; optionIdx += 1) {
      if (optionIdx === correctIndex) {
        options[optionIdx] = template.progression
      } else {
        options[optionIdx] = distractors[distractorIdx]
        distractorIdx += 1
      }
    }

      return {
        id: index + 1,
        keyLabel: template.keyLabel,
        category: template.category,
        level: template.level,
      instruction: DEFAULT_INSTRUCTION,
      progression: template.progression,
      options,
      correctIndex,
    }
  })
}

const buildRoundOrder = (
  candidateIndices: number[],
  roundSize: number,
  randomizeOrder: boolean,
  bank: QuizQuestion[],
  preference: StylePreference,
) => {
  if (candidateIndices.length === 0) {
    return []
  }

  const limit = Math.min(candidateIndices.length, roundSize)
  let sampled: number[]

  if (preference === 'balanced') {
    sampled = pickRandom(candidateIndices, limit)
  } else {
    const popPool = candidateIndices.filter((idx) => classifyStyle(bank[idx].category) === 'pop')
    const functionalPool = candidateIndices.filter((idx) => classifyStyle(bank[idx].category) === 'functional')
    const neutralPool = candidateIndices.filter((idx) => classifyStyle(bank[idx].category) === 'neutral')

    const primaryPool = preference === 'pop' ? popPool : functionalPool
    const secondaryPool = preference === 'pop' ? functionalPool : popPool

    const primaryTarget = Math.round(limit * 0.7)
    const primaryPicked = pickRandom(primaryPool, primaryTarget)
    const secondaryPicked = pickRandom(
      secondaryPool.filter((idx) => !primaryPicked.includes(idx)),
      limit - primaryPicked.length,
    )

    sampled = [...primaryPicked, ...secondaryPicked]

    if (sampled.length < limit) {
      const leftovers = [...neutralPool, ...candidateIndices].filter((idx) => !sampled.includes(idx))
      sampled = [...sampled, ...pickRandom(leftovers, limit - sampled.length)]
    }
  }

  return randomizeOrder ? sampled : sampled.sort((left, right) => left - right)
}

const DEFAULT_QUESTIONS = buildQuestionsFromTemplates(buildMixedTemplates())
const DEFAULT_INDICES = DEFAULT_QUESTIONS.map((_, idx) => idx)

const normalizeQuestionBank = (raw: unknown): QuizQuestion[] => {
  if (!Array.isArray(raw)) {
    throw new Error('题库 JSON 必须是数组，或包含 questions 数组字段。')
  }

  if (raw.length === 0) {
    throw new Error('题库不能为空。')
  }

  return raw.map((item, index) => {
    const candidate = item as Partial<QuizQuestion>
    const options = Array.isArray(candidate.options)
      ? candidate.options.map((value) => String(value).trim())
      : []

    if (options.length !== 4) {
      throw new Error(`第 ${index + 1} 题 options 必须恰好 4 个。`)
    }

    const correctIndex = Number(candidate.correctIndex)
    if (Number.isNaN(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      throw new Error(`第 ${index + 1} 题 correctIndex 必须在 0-3 之间。`)
    }

    const progression = String(candidate.progression ?? '').trim()
    if (!progression) {
      throw new Error(`第 ${index + 1} 题 progression 不能为空。`)
    }

    return {
      id: index + 1,
      keyLabel: String(candidate.keyLabel ?? 'C 调'),
      category: String(candidate.category ?? '和弦进行'),
      level: normalizeLevelLabel(String(candidate.level ?? '初级')),
      instruction: String(candidate.instruction ?? DEFAULT_INSTRUCTION),
      progression,
      options,
      correctIndex,
    }
  })
}

function App() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tempo, setTempo] = useState(84)
  const [volume, setVolume] = useState(70)
  const [questionBank, setQuestionBank] = useState<QuizQuestion[]>(DEFAULT_QUESTIONS)
  const [selectedDifficulty, setSelectedDifficulty] = useState(ALL_FILTER)
  const [selectedKey, setSelectedKey] = useState(ALL_FILTER)
  const [extendedKeysEnabled, setExtendedKeysEnabled] = useState(false)
  const [stylePreference, setStylePreference] = useState<StylePreference>('balanced')
  const [shuffleMode, setShuffleMode] = useState(false)
  const [questionOrder, setQuestionOrder] = useState<number[]>(() =>
    buildRoundOrder(DEFAULT_INDICES, ROUND_SIZE, false, DEFAULT_QUESTIONS, 'balanced'),
  )
  const [bankTip, setBankTip] = useState('')
  const [rippleId, setRippleId] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('block')
  const [optionDisplayMode, setOptionDisplayMode] = useState<OptionDisplayMode>('chord')
  const [difficultyPickerOpen, setDifficultyPickerOpen] = useState(false)
  const [keyPickerOpen, setKeyPickerOpen] = useState(false)

  const audioContextRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const compressorRef = useRef<DynamicsCompressorNode | null>(null)
  const activeOscRef = useRef<OscillatorNode[]>([])
  const playEndTimerRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const difficultyOptions = useMemo(() => {
    const levels = Array.from(new Set(questionBank.map((item) => item.level)))
    return [ALL_FILTER, ...levels]
  }, [questionBank])

  const keyOptions = useMemo(() => {
    const allowedByMode = extendedKeysEnabled
      ? MAJOR_KEYS.map((item) => item.label)
      : CORE_KEY_LABELS
    const fromBank = questionBank.map((item) => item.keyLabel)
    const keys = Array.from(new Set([...allowedByMode, ...fromBank])).filter((keyLabel) =>
      extendedKeysEnabled ? true : CORE_KEY_LABELS.includes(keyLabel),
    )
    return [ALL_FILTER, ...keys]
  }, [extendedKeysEnabled, questionBank])

  const eligibleIndices = useMemo(() => {
    const allowedKeySet = new Set(
      extendedKeysEnabled ? MAJOR_KEYS.map((item) => item.label) : CORE_KEY_LABELS,
    )

    const filtered = questionBank
      .map((question, idx) => ({ question, idx }))
      .filter(({ question }) =>
        allowedKeySet.has(question.keyLabel) &&
        (selectedDifficulty === ALL_FILTER || question.level === selectedDifficulty) &&
        (selectedKey === ALL_FILTER || question.keyLabel === selectedKey),
      )
      .map(({ idx }) => idx)

    return filtered.length > 0 ? filtered : questionBank.map((_, idx) => idx)
  }, [extendedKeysEnabled, questionBank, selectedDifficulty, selectedKey])

  const orderedQuestions = useMemo(() => {
    return questionOrder.map((orderIdx) => questionBank[orderIdx]).filter(Boolean)
  }, [questionBank, questionOrder])

  const currentQuestion = orderedQuestions[currentIndex] ?? orderedQuestions[0]
  const selectedIndex = currentQuestion ? answers[currentQuestion.id] : undefined
  const hasAnsweredCurrent = selectedIndex !== undefined
  const correctOptionText = currentQuestion.options[currentQuestion.correctIndex]
  const selectedOptionText =
    selectedIndex !== undefined ? currentQuestion.options[selectedIndex] : null
  const isCurrentCorrect = hasAnsweredCurrent && selectedIndex === currentQuestion.correctIndex
  const diffHints =
    hasAnsweredCurrent && !isCurrentCorrect && selectedOptionText
      ? compareProgressions(selectedOptionText, correctOptionText, currentQuestion.keyLabel)
      : []

  if (!currentQuestion) {
    return null
  }

  const { correctCount, wrongCount, answeredCount } = useMemo(() => {
    return orderedQuestions.reduce(
      (counter, question) => {
        const selected = answers[question.id]

        if (selected === undefined) {
          return counter
        }

        if (selected === question.correctIndex) {
          counter.correctCount += 1
        } else {
          counter.wrongCount += 1
        }

        counter.answeredCount += 1

        return counter
      },
      { correctCount: 0, wrongCount: 0, answeredCount: 0 },
    )
  }, [answers, orderedQuestions])

  const isRoundComplete = answeredCount === orderedQuestions.length
  const isLastQuestion = currentIndex === orderedQuestions.length - 1
  const canRestartRound = isLastQuestion && hasAnsweredCurrent
  const unansweredCount = Math.max(orderedQuestions.length - answeredCount, 0)

  const chordDuration = (60 / tempo) * 1.75
  const chordStep = chordDuration * (playbackMode === 'arpeggio' ? 0.8 : 0.72)

  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = (volume / 100) * 1.35
    }
  }, [volume])

  useEffect(() => {
    setQuestionOrder((prevOrder) => {
      const eligibleSet = new Set(eligibleIndices)
      const roundLimit = Math.min(eligibleIndices.length, ROUND_SIZE)
      const isValidOrder =
        prevOrder.length === roundLimit && prevOrder.every((value) => eligibleSet.has(value))

      if (isValidOrder) {
        return prevOrder
      }

      return buildRoundOrder(eligibleIndices, ROUND_SIZE, shuffleMode, questionBank, stylePreference)
    })

    const maxRoundIndex = Math.max(Math.min(eligibleIndices.length, ROUND_SIZE) - 1, 0)
    setCurrentIndex((prev) => Math.min(prev, maxRoundIndex))
  }, [eligibleIndices, questionBank, shuffleMode, stylePreference])

  useEffect(() => {
    if (!bankTip) {
      return
    }

    const timer = window.setTimeout(() => setBankTip(''), 2400)
    return () => window.clearTimeout(timer)
  }, [bankTip])

  useEffect(() => {
    if (selectedKey === ALL_FILTER) {
      return
    }

    if (!keyOptions.includes(selectedKey)) {
      setSelectedKey(ALL_FILTER)
    }
  }, [keyOptions, selectedKey])

  useEffect(() => {
    return () => {
      activeOscRef.current.forEach((osc) => {
        try {
          osc.stop()
        } catch {
          // ignore stopped oscillator
        }
      })

      if (playEndTimerRef.current !== null) {
        window.clearTimeout(playEndTimerRef.current)
      }

      audioContextRef.current?.close()
    }
  }, [])

  const stopActiveOsc = () => {
    activeOscRef.current.forEach((osc) => {
      try {
        osc.stop()
      } catch {
        // ignore stopped oscillator
      }
    })

    activeOscRef.current = []

    if (playEndTimerRef.current !== null) {
      window.clearTimeout(playEndTimerRef.current)
      playEndTimerRef.current = null
    }

    setIsPlaying(false)
  }

  const ensureAudioContext = async () => {
    if (!audioContextRef.current) {
      const context = new window.AudioContext()
      const gain = context.createGain()
      const compressor = context.createDynamicsCompressor()

      gain.gain.value = (volume / 100) * 1.35

      compressor.threshold.value = -24
      compressor.knee.value = 18
      compressor.ratio.value = 3
      compressor.attack.value = 0.01
      compressor.release.value = 0.2

      gain.connect(compressor)
      compressor.connect(context.destination)

      audioContextRef.current = context
      masterGainRef.current = gain
      compressorRef.current = compressor
    }

    if (audioContextRef.current.state !== 'running') {
      await audioContextRef.current.resume()
    }

    return audioContextRef.current
  }

  const triggerRipple = () => setRippleId((value) => value + 1)

  const playProgression = async (progression: string) => {
    triggerRipple()
    stopActiveOsc()
    setIsPlaying(true)

    try {
      const context = await ensureAudioContext()
      const output = masterGainRef.current

      if (!output) {
        setIsPlaying(false)
        return
      }

      const chords = progression.split('-').map((item) => item.trim())
      const start = context.currentTime + 0.04

      chords.forEach((chord, chordIdx) => {
        const notes = chordToMidi(chord)
        const noteStart = start + chordIdx * chordStep
        const noteEnd = noteStart + chordDuration * 1.4

        notes.forEach((midi, noteIdx) => {
          const freq = midiToFreq(midi)
          const oscMain = context.createOscillator()
          const oscLayer = context.createOscillator()
          const amp = context.createGain()
          const lowPass = context.createBiquadFilter()
          const noteOffset = playbackMode === 'arpeggio' ? noteIdx * 0.1 : noteIdx * 0.018
          const voiceStart = noteStart + noteOffset
          const voiceEnd = noteEnd + (playbackMode === 'arpeggio' ? 0.1 : 0)

          oscMain.type = noteIdx === 0 ? 'triangle' : 'sawtooth'
          oscLayer.type = 'sine'
          oscMain.frequency.setValueAtTime(freq, voiceStart)
          oscLayer.frequency.setValueAtTime(freq * 2, voiceStart)
          oscLayer.detune.setValueAtTime(4.5, voiceStart)

          lowPass.type = 'lowpass'
          lowPass.frequency.setValueAtTime(1700, voiceStart)
          lowPass.frequency.linearRampToValueAtTime(2400, voiceEnd)
          lowPass.Q.value = 0.8

          amp.gain.setValueAtTime(0.0001, voiceStart)
          amp.gain.exponentialRampToValueAtTime(0.14, voiceStart + 0.05)
          amp.gain.exponentialRampToValueAtTime(0.1, voiceStart + 0.2)
          amp.gain.exponentialRampToValueAtTime(0.001, voiceEnd)

          oscMain.connect(amp)
          oscLayer.connect(amp)
          amp.connect(lowPass)
          lowPass.connect(output)

          oscMain.start(voiceStart)
          oscLayer.start(voiceStart)
          oscMain.stop(voiceEnd + 0.03)
          oscLayer.stop(voiceEnd + 0.03)

          activeOscRef.current.push(oscMain)
          activeOscRef.current.push(oscLayer)
        })
      })

      const totalMs = (chords.length - 1) * chordStep * 1000 + chordDuration * 1400 + 120
      playEndTimerRef.current = window.setTimeout(() => {
        activeOscRef.current = []
        setIsPlaying(false)
      }, totalMs)
    } catch {
      setIsPlaying(false)
    }
  }

  const playStandardA4 = async () => {
    try {
      const context = await ensureAudioContext()
      const output = masterGainRef.current

      if (!output) {
        return
      }

      const start = context.currentTime + 0.02
      const end = start + 1.25

      const osc = context.createOscillator()
      const overtone = context.createOscillator()
      const amp = context.createGain()
      const filter = context.createBiquadFilter()

      osc.type = 'triangle'
      overtone.type = 'sine'
      osc.frequency.setValueAtTime(440, start)
      overtone.frequency.setValueAtTime(880, start)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(2200, start)

      amp.gain.setValueAtTime(0.0001, start)
      amp.gain.exponentialRampToValueAtTime(0.24, start + 0.04)
      amp.gain.exponentialRampToValueAtTime(0.001, end)

      osc.connect(amp)
      overtone.connect(amp)
      amp.connect(filter)
      filter.connect(output)

      osc.start(start)
      overtone.start(start)
      osc.stop(end + 0.02)
      overtone.stop(end + 0.02)
    } catch {
      // no-op
    }
  }

  const pausePlayback = () => {
    stopActiveOsc()
  }

  const selectOption = (index: number) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: index }))
  }

  const exportQuestionBank = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      questions: questionBank,
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    })

    const stamp = new Date().toISOString().slice(0, 10)
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `chord-bank-${stamp}.json`
    anchor.click()
    window.URL.revokeObjectURL(url)
    setBankTip('题库已导出。')
  }

  const requestImport = () => {
    fileInputRef.current?.click()
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]

    if (!selected) {
      return
    }

    try {
      const text = await selected.text()
      const parsed = JSON.parse(text) as { questions?: unknown } | unknown[]
      const source = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && 'questions' in parsed
          ? (parsed as { questions?: unknown }).questions
          : null

      const normalized = normalizeQuestionBank(source)
      const importedIndices = normalized.map((_, idx) => idx)

      setQuestionBank(normalized)
      setSelectedDifficulty(ALL_FILTER)
      setSelectedKey(ALL_FILTER)
      setAnswers({})
      setCurrentIndex(0)
      setQuestionOrder(
        buildRoundOrder(importedIndices, ROUND_SIZE, shuffleMode, normalized, stylePreference),
      )
      setBankTip(`导入成功，共 ${normalized.length} 题。`)
    } catch (error) {
      setBankTip(error instanceof Error ? `导入失败：${error.message}` : '导入失败：JSON 格式错误。')
    } finally {
      event.target.value = ''
    }
  }

  const toggleShuffle = () => {
    setShuffleMode((prev) => {
      const next = !prev
      setQuestionOrder(buildRoundOrder(eligibleIndices, ROUND_SIZE, next, questionBank, stylePreference))
      setCurrentIndex(0)
      return next
    })
  }

  const reshuffleNow = () => {
    setQuestionOrder(buildRoundOrder(eligibleIndices, ROUND_SIZE, true, questionBank, stylePreference))
    setCurrentIndex(0)
    setBankTip('已重新随机题目顺序。')
  }

  const restartRound = () => {
    stopActiveOsc()
    setAnswers({})
    setCurrentIndex(0)
    setQuestionOrder(
      buildRoundOrder(eligibleIndices, ROUND_SIZE, shuffleMode, questionBank, stylePreference),
    )
    setBankTip('已开始新一轮。')
  }

  const applyDifficultyFilter = (level: string) => {
    setSelectedDifficulty(level)
    setSelectedKey(ALL_FILTER)
    setAnswers({})
    setCurrentIndex(0)
    setDifficultyPickerOpen(false)
  }

  const applyKeyFilter = (keyLabel: string) => {
    setSelectedKey(keyLabel)
    setAnswers({})
    setCurrentIndex(0)
    setKeyPickerOpen(false)
  }

  const applyStylePreference = (nextPreference: StylePreference) => {
    setStylePreference(nextPreference)
    setAnswers({})
    setCurrentIndex(0)
    setQuestionOrder(buildRoundOrder(eligibleIndices, ROUND_SIZE, shuffleMode, questionBank, nextPreference))
  }

  const goPrev = () => {
    stopActiveOsc()
    setCurrentIndex((prev) => Math.max(prev - 1, 0))
  }
  const goNext = () => {
    stopActiveOsc()
    setCurrentIndex((prev) => Math.min(prev + 1, orderedQuestions.length - 1))
  }
  const handleNext = () => {
    stopActiveOsc()
    if (isLastQuestion && hasAnsweredCurrent) {
      restartRound()
      return
    }

    goNext()
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="score-group">
          <div className="score-pill score-pill--good">
            <span className="score-label">正确</span>
            <span className="score-value">{correctCount}</span>
          </div>
          <div className="score-pill score-pill--bad">
            <span className="score-label">错误</span>
            <span className="score-value">{wrongCount}</span>
          </div>
        </div>

        <div className="action-group">
          <button type="button" className="icon-btn" onClick={() => setSettingsOpen(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19.14 12.94a7.9 7.9 0 0 0 .05-.94c0-.32-.02-.63-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.65l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.2 7.2 0 0 0-1.62-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54a7.2 7.2 0 0 0-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.7 8.48a.5.5 0 0 0 .12.65l2.03 1.58c-.03.31-.05.62-.05.94s.02.63.05.94L2.82 14.17a.5.5 0 0 0-.12.65l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.5.4 1.04.72 1.62.94l.36 2.54c.04.24.25.42.49.42h3.8c.24 0 .45-.18.49-.42l.36-2.54c.58-.22 1.12-.54 1.62-.94l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.65l-2.03-1.58zM12 15.2A3.2 3.2 0 1 1 12 8.8a3.2 3.2 0 0 1 0 6.4z" />
            </svg>
            设置
          </button>

          <button type="button" className="icon-btn" onClick={playStandardA4}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v11.55A3.99 3.99 0 1 0 14 18V8h5V3h-7z" />
            </svg>
            标准音(A4)
          </button>
        </div>
      </header>

      <main className="quiz-area">
        <h1>第 {currentIndex + 1} 题</h1>
        <div className="tag-row">
          <span className="tag-chip">{currentQuestion.keyLabel}</span>
          <span className="tag-chip">{currentQuestion.category}</span>
          <span className="tag-chip">{currentQuestion.level}</span>
        </div>

        <p className="instruction">{currentQuestion.instruction}</p>

        <button
          type="button"
          className="play-orb"
          onClick={() => playProgression(currentQuestion.progression)}
          aria-label="播放和弦进行"
        >
          <span className="play-orb__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12zm0-8v2.05A8 8 0 0 1 22 12a8 8 0 0 1-5.5 5.95V20A10 10 0 0 0 24 12a10 10 0 0 0-7.5-8z" />
            </svg>
          </span>
          <span key={rippleId} className="orb-ripple" />
        </button>

        <p className="hint-text">
          {isPlaying ? '正在播放中...' : '点击播放和弦进行，可多次聆听'}
        </p>

        <div className="playback-controls">
          <div className="mode-switch" role="group" aria-label="播放模式">
            <button
              type="button"
              className={`mode-btn ${playbackMode === 'block' ? 'is-active' : ''}`}
              onClick={() => setPlaybackMode('block')}
            >
              柱式
            </button>
            <button
              type="button"
              className={`mode-btn ${playbackMode === 'arpeggio' ? 'is-active' : ''}`}
              onClick={() => setPlaybackMode('arpeggio')}
            >
              分解
            </button>
          </div>

          <button
            type="button"
            className="pause-btn"
            onClick={pausePlayback}
            disabled={!isPlaying}
          >
            暂停播放
          </button>
        </div>

        <section className="options-area" aria-label="答案选项">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedIndex === index
            const isCorrect = index === currentQuestion.correctIndex
            const selectedWrong = isSelected && !isCorrect

            return (
              <button
                key={`${option}-${index}`}
                type="button"
                className={`option-item ${isSelected ? 'is-selected' : ''} ${
                  selectedWrong ? 'is-wrong' : ''
                } ${isSelected && isCorrect ? 'is-correct' : ''}`}
                onClick={() => selectOption(index)}
                aria-pressed={isSelected}
              >
                {optionDisplayMode === 'chord'
                  ? option
                  : progressionToDegrees(option, currentQuestion.keyLabel)}
              </button>
            )
          })}
        </section>

        {hasAnsweredCurrent && !isCurrentCorrect ? (
          <section className="answer-review is-wrong" aria-live="polite">
            <h3>关键差异</h3>
            <p>{diffHints.length > 0 ? diffHints.join('，') : '整体走向不同，请重听主终止位。'}</p>
          </section>
        ) : null}

        {isRoundComplete || canRestartRound ? (
          <div className="round-complete" role="status" aria-live="polite">
            <strong>本轮结束</strong>
            <span>
              {unansweredCount > 0
                ? `你已作答 ${answeredCount}/${orderedQuestions.length} 题，答对 ${correctCount} 题（未作答 ${unansweredCount} 题）。`
                : `你已完成 ${answeredCount}/${orderedQuestions.length} 题，答对 ${correctCount} 题。`}
            </span>
            <button type="button" className="round-complete__btn" onClick={restartRound}>
              再来一轮
            </button>
          </div>
        ) : null}
      </main>

      <footer className="bottom-nav">
        <button
          type="button"
          className="nav-btn nav-btn--prev"
          onClick={goPrev}
          disabled={currentIndex === 0}
        >
          ← 上一题
        </button>
        <button
          type="button"
          className="nav-btn nav-btn--next"
          onClick={handleNext}
          disabled={isLastQuestion && !hasAnsweredCurrent}
        >
          {isLastQuestion && hasAnsweredCurrent ? '开始下一轮 →' : '下一题 →'}
        </button>
      </footer>

      {settingsOpen ? (
        <div className="settings-mask" role="dialog" aria-modal="true" aria-label="设置">
          <div className="settings-card">
            <h2>设置</h2>
            <p className="settings-subtitle">
              题库：{questionBank.length} 题（每个难度每轮 10 题，默认 5 个常用调）
            </p>

            <label className="settings-inline" htmlFor="extendedKeys">
              <span>扩展调式（12调）</span>
              <input
                id="extendedKeys"
                type="checkbox"
                checked={extendedKeysEnabled}
                onChange={(event) => setExtendedKeysEnabled(event.target.checked)}
              />
            </label>

            <div className="settings-row">
              难度选择
              <button
                type="button"
                className="picker-trigger"
                onClick={() => setDifficultyPickerOpen(true)}
              >
                {selectedDifficulty}
              </button>
            </div>

            <div className="settings-row">
              调式选择
              <button type="button" className="picker-trigger" onClick={() => setKeyPickerOpen(true)}>
                {selectedKey}
              </button>
            </div>

            <label className="settings-row" htmlFor="stylePreference">
              套路偏好
              <select
                id="stylePreference"
                value={stylePreference}
                onChange={(event) => applyStylePreference(event.target.value as StylePreference)}
              >
                <option value="pop">{STYLE_LABELS.pop}</option>
                <option value="balanced">{STYLE_LABELS.balanced}</option>
                <option value="functional">{STYLE_LABELS.functional}</option>
              </select>
            </label>

            <label className="settings-row" htmlFor="optionDisplayMode">
              选项显示
              <select
                id="optionDisplayMode"
                value={optionDisplayMode}
                onChange={(event) => setOptionDisplayMode(event.target.value as OptionDisplayMode)}
              >
                <option value="chord">和弦名称</option>
                <option value="degree">阿拉伯数字级数</option>
              </select>
            </label>

            <label className="settings-row" htmlFor="tempo">
              播放速度
              <input
                id="tempo"
                type="range"
                min={60}
                max={124}
                value={tempo}
                onChange={(event) => setTempo(Number(event.target.value))}
              />
              <span>{tempo} BPM</span>
            </label>

            <label className="settings-row" htmlFor="volume">
              音量
              <input
                id="volume"
                type="range"
                min={20}
                max={100}
                value={volume}
                onChange={(event) => setVolume(Number(event.target.value))}
              />
              <span>{volume}%</span>
            </label>

            <label className="settings-row" htmlFor="playbackMode">
              播放模式
              <select
                id="playbackMode"
                value={playbackMode}
                onChange={(event) => setPlaybackMode(event.target.value as PlaybackMode)}
              >
                <option value="block">柱式和弦</option>
                <option value="arpeggio">分解和弦</option>
              </select>
            </label>

            <div className="settings-actions">
              <button type="button" className="close-btn" onClick={exportQuestionBank}>
                导出题库 JSON
              </button>
              <button type="button" className="close-btn" onClick={requestImport}>
                导入题库 JSON
              </button>
              <input
                ref={fileInputRef}
                className="file-input-hidden"
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
              />
            </div>

            <label className="settings-inline" htmlFor="shuffle">
              <span>随机出题</span>
              <input
                id="shuffle"
                type="checkbox"
                checked={shuffleMode}
                onChange={toggleShuffle}
              />
            </label>

            {shuffleMode ? (
              <button type="button" className="close-btn" onClick={reshuffleNow}>
                重新随机
              </button>
            ) : null}

            {bankTip ? <p className="settings-tip">{bankTip}</p> : null}

            <button type="button" className="close-btn" onClick={() => setSettingsOpen(false)}>
              完成
            </button>

            {difficultyPickerOpen ? (
              <div className="inline-picker" role="dialog" aria-modal="true" aria-label="难度选择">
                <div className="inline-picker__panel">
                  <h3>选择难度</h3>
                  <div className="inline-picker__options">
                    {difficultyOptions.map((level) => (
                      <button
                        key={level}
                        type="button"
                        className={`inline-picker__btn ${selectedDifficulty === level ? 'is-active' : ''}`}
                        onClick={() => applyDifficultyFilter(level)}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="inline-picker__close"
                    onClick={() => setDifficultyPickerOpen(false)}
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : null}

            {keyPickerOpen ? (
              <div className="inline-picker" role="dialog" aria-modal="true" aria-label="调式选择">
                <div className="inline-picker__panel">
                  <h3>选择调式（12个调）</h3>
                  <div className="inline-picker__options">
                    {keyOptions.map((keyLabel) => (
                      <button
                        key={keyLabel}
                        type="button"
                        className={`inline-picker__btn ${selectedKey === keyLabel ? 'is-active' : ''}`}
                        onClick={() => applyKeyFilter(keyLabel)}
                      >
                        {keyLabel}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="inline-picker__close"
                    onClick={() => setKeyPickerOpen(false)}
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default App
