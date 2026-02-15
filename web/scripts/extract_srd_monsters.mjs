import fs from 'node:fs/promises'
import path from 'node:path'

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function parseCr(cr) {
  if (cr == null) return null
  if (typeof cr === 'number') return cr
  if (typeof cr !== 'string') return null
  const t = cr.trim()
  if (/^\d+\/\d+$/.test(t)) {
    const [a, b] = t.split('/').map((x) => Number.parseInt(x, 10))
    if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null
    return a / b
  }
  const n = Number.parseFloat(t)
  return Number.isFinite(n) ? n : null
}

function firstNumberDeep(v) {
  if (typeof v === 'number') return v
  if (Array.isArray(v)) {
    for (const x of v) {
      const n = firstNumberDeep(x)
      if (typeof n === 'number') return n
    }
    return null
  }
  if (v && typeof v === 'object') {
    // Common 5etools formats: {ac: 15} or {special: "...", ac: 15}
    for (const k of ['ac', 'value']) {
      if (typeof v[k] === 'number') return v[k]
    }
    // Fallback: scan object values
    for (const x of Object.values(v)) {
      const n = firstNumberDeep(x)
      if (typeof n === 'number') return n
    }
  }
  return null
}

function flattenStrings(entry, out) {
  if (entry == null) return
  if (typeof entry === 'string') {
    out.push(entry)
    return
  }
  if (Array.isArray(entry)) {
    for (const x of entry) flattenStrings(x, out)
    return
  }
  if (typeof entry === 'object') {
    if (Array.isArray(entry.entries)) flattenStrings(entry.entries, out)
  }
}

function parseAttacksFromAction(actionArr) {
  if (!Array.isArray(actionArr)) return []
  const attacks = []
  for (const a of actionArr) {
    if (!a || typeof a !== 'object') continue
    const name = typeof a.name === 'string' ? a.name : 'Attack'
    const parts = []
    flattenStrings(a.entries, parts)
    const text = parts.join(' ')

    // 5etools often includes {@hit +X} and {@damage NdM+K}
    const hitMatch = text.match(/\{@hit\s*([+-]?\d+)\s*\}/i)

    // Damage can be expressed as dice ({@damage 1d6 + 2}) or as a flat number ({@h}1 piercing damage).
    let damage = null
    let dmgIndex = null
    let dmgLen = 0

    // Allow spaces inside the dice expression, e.g. "{@damage 1d6 + 2}".
    const dmgMatch = text.match(/\{@damage\s*([0-9]+d[0-9]+(?:\s*[+-]\s*[0-9]+)?)\s*\}/i)
    if (dmgMatch) {
      damage = String(dmgMatch[1]).replace(/\s+/g, '')
      dmgIndex = dmgMatch.index ?? null
      dmgLen = dmgMatch[0].length
    } else {
      const flat = text.match(/\{@h\}\s*([0-9]+)\b/i)
      if (flat) {
        damage = String(flat[1])
        dmgIndex = flat.index ?? null
        dmgLen = flat[0].length
      }
    }

    if (!hitMatch || !damage) continue

    const toHit = Number.parseInt(hitMatch[1], 10)

    // Try to read a damage type word right after the damage tag.
    // This is heuristic: "({@damage 1d6+2}) slashing damage"
    let damageType = null
    const after = text.slice((dmgIndex ?? 0) + dmgLen)
    const typeMatch = after.match(/\b(bludgeoning|piercing|slashing|acid|cold|fire|force|lightning|necrotic|poison|psychic|radiant|thunder)\b/i)
    if (typeMatch) damageType = typeMatch[1].toLowerCase()

    attacks.push({
      name,
      toHit: Number.isFinite(toHit) ? toHit : 0,
      damage,
      damageType,
    })
  }
  return attacks
}

async function main() {
  // Default assumes repo layout:
  // D:\Code\Solo_Dungeon\web (cwd)
  // D:\Code\5etools-v2.11.1
  const defaultTools = path.resolve(process.cwd(), '..', '..', '5etools-v2.11.1')
  const toolsDir = process.env.FIVETOOLS_DIR ? path.resolve(process.env.FIVETOOLS_DIR) : defaultTools
  const bestiaryDir = path.join(toolsDir, 'data', 'bestiary')
  const maxCr = process.env.SRD_MAX_CR ? Number.parseFloat(process.env.SRD_MAX_CR) : 10

  const files = (await fs.readdir(bestiaryDir)).filter((f) => /^bestiary-.*\.json$/i.test(f))
  const out = []

  for (const f of files) {
    const p = path.join(bestiaryDir, f)
    const raw = await fs.readFile(p, 'utf8')
    const json = JSON.parse(raw)
    const monsters = Array.isArray(json.monster) ? json.monster : []
    for (const m of monsters) {
      if (!m || typeof m !== 'object') continue
      if (m.srd !== true) continue

      const id = `${slugify(m.name)}__${slugify(m.source)}`
      const cr = parseCr(m.cr)
      if (typeof cr === 'number' && Number.isFinite(maxCr) && cr > maxCr) continue
      const ac = firstNumberDeep(m.ac)
      const hpAvg = m.hp && typeof m.hp === 'object' ? m.hp.average : null
      const hpFormula = m.hp && typeof m.hp === 'object' ? m.hp.formula : null

      out.push({
        id,
        name: m.name,
        source: m.source,
        cr,
        ac,
        hpAvg,
        hpFormula,
        speed: m.speed ?? null,
        abilities: {
          str: m.str,
          dex: m.dex,
          con: m.con,
          int: m.int,
          wis: m.wis,
          cha: m.cha,
        },
        attacks: parseAttacksFromAction(m.action),
      })
    }
  }

  out.sort((a, b) => a.name.localeCompare(b.name))

  const destDir = path.resolve(process.cwd(), 'src', 'content', 'srd')
  await fs.mkdir(destDir, { recursive: true })
  const destFile = path.join(destDir, 'monsters.srd.min.json')
  await fs.writeFile(destFile, JSON.stringify(out, null, 2) + '\n', 'utf8')

  // eslint-disable-next-line no-console
  console.log(`Wrote ${out.length} SRD monsters (CR <= ${maxCr}) -> ${destFile}`)
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e)
  process.exit(1)
})
