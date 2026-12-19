export interface ParsedQuestion {
  type: 'mcq' | 'descriptive'
  text: string
  marks: number
  options: string[]
  correct_option_index: number
}

export interface ParseResult {
  questions: ParsedQuestion[]
  errors: string[]
}

export const QUESTION_IMPORT_TEMPLATE = `Type: MCQ
Marks: 2
Question: What is the powerhouse of the cell?
A) Nucleus
B) Mitochondria
C) Ribosome
D) Golgi body
Correct: B

---

Type: Descriptive
Marks: 5
Question: Explain the process of photosynthesis.

---

Type: MCQ
Marks: 1
Question: Which gas do plants absorb for photosynthesis?
A) Oxygen
B) Nitrogen
C) Carbon dioxide
D) Hydrogen
Correct: C`

const BLOCK_SEP = /^\s*(?:-{3,}|={3,}|\*{3,})\s*$/m
const OPTION_RE = /^\s*([A-Z])[).:\-–]\s*(.+?)\s*$/
const LETTER_INDEX: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, G: 6, H: 7, I: 8, J: 9 }

function parseBlock(block: string, index: number): { q?: ParsedQuestion; error?: string } {
  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length === 0) return {}

  let type: 'mcq' | 'descriptive' | null = null
  let marks = 1
  let questionLines: string[] = []
  const options: { letter: string; text: string }[] = []
  let correctLetter = ''

  let inQuestion = false
  let questionDone = false

  for (const line of lines) {
    const typeMatch = line.match(/^Type\s*:\s*(mcq|descriptive|multiple choice|short answer|long answer|essay)/i)
    if (typeMatch) {
      const t = typeMatch[1].toLowerCase()
      type = t === 'mcq' || t === 'multiple choice' ? 'mcq' : 'descriptive'
      continue
    }
    const marksMatch = line.match(/^Marks\s*:\s*([\d.]+)/i)
    if (marksMatch) {
      marks = Math.max(0.5, parseFloat(marksMatch[1]) || 1)
      continue
    }
    const correctMatch = line.match(/^(?:Correct|Answer|Ans)\s*:\s*([A-Z]|\d+)/i)
    if (correctMatch) {
      correctLetter = correctMatch[1].toUpperCase()
      questionDone = true
      continue
    }
    const optMatch = line.match(OPTION_RE)
    if (optMatch && /^[A-Z]$/.test(optMatch[1]) && LETTER_INDEX[optMatch[1]] !== undefined) {
      options.push({ letter: optMatch[1], text: optMatch[2] })
      questionDone = true
      continue
    }
    const qMatch = line.match(/^Question\s*:\s*(.*)$/i)
    if (qMatch) {
      inQuestion = true
      if (qMatch[1]) questionLines.push(qMatch[1])
      continue
    }
    // Unlabeled content: treat as question text until options/answer appear
    if (options.length === 0 && (!questionDone || inQuestion)) {
      if (!inQuestion && questionLines.length === 0 && !type && !/^(type|marks|correct|answer)\s*:/i.test(line)) {
        // first unlabeled line before any labels — could be a "Q1." header
        const headerMatch = line.match(/^Q\s*\d+\s*[.:)\-–—]?\s*(.*)$/i)
        if (headerMatch) {
          if (headerMatch[1]) questionLines.push(headerMatch[1])
          inQuestion = true
          continue
        }
      }
      questionLines.push(line)
    }
  }

  // If no "Question:" label was used, the collected unlabeled lines are the question text
  const text = questionLines.join(' ').replace(/\s+/g, ' ').trim()
  if (!text) return { error: `Question ${index + 1}: missing question text` }

  // Type fallback: presence of options implies MCQ
  if (!type) type = options.length >= 2 ? 'mcq' : 'descriptive'

  const parsed: ParsedQuestion = {
    type,
    text,
    marks,
    options: [],
    correct_option_index: -1,
  }

  if (type === 'mcq' || options.length >= 2) {
    parsed.type = 'mcq'
    parsed.options = options.map((o) => o.text)
    if (parsed.options.length < 2) {
      return { error: `Question ${index + 1}: MCQ needs at least 2 options` }
    }
    if (correctLetter) {
      const byLetter = options.findIndex((o) => o.letter === correctLetter)
      if (byLetter >= 0) parsed.correct_option_index = byLetter
      else {
        const n = parseInt(correctLetter, 10)
        if (!isNaN(n) && n >= 1 && n <= parsed.options.length) parsed.correct_option_index = n - 1
      }
    }
    if (parsed.correct_option_index < 0) {
      parsed.correct_option_index = 0
    }
  }

  return { q: parsed }
}

export function parseQuestionBlocks(input: string): ParseResult {
  const questions: ParsedQuestion[] = []
  const errors: string[] = []

  // Split on separator lines; if none found, treat the whole text as one block
  const chunks = input.split(BLOCK_SEP).map((c) => c.trim()).filter(Boolean)

  chunks.forEach((chunk) => {
    const { q, error } = parseBlock(chunk, questions.length + errors.length)
    if (q) questions.push(q)
    else if (error) errors.push(error)
  })

  return { questions, errors }
}
