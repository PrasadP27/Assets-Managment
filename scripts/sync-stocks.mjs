import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

const NSE_CSV_URL = "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv"
const BSE_BASE_URL = "https://www.bseindia.com/download/BhavCopy/Equity"
const OUTPUT_PATH = path.join(process.cwd(), "public", "data", "stocks.json")

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/csv,text/plain,*/*",
}

const VALID_NSE_SERIES = new Set(["EQ", "BE"])
const ISIN_REGEX = /^[A-Z]{2}[A-Z0-9]{10}$/

/** Parses a CLI flag like `--nse=path` from `process.argv`. */
function getArgValue(flag) {
  const prefix = `${flag}=`
  const match = process.argv.find((arg) => arg.startsWith(prefix))
  return match ? match.slice(prefix.length).trim() : null
}

/** Parses RFC-4180 style CSV text (handles BOM, quoted commas, and CRLF). */
function parseCsv(rawText) {
  const text = rawText.replace(/^\uFEFF/, "")
  const rows = []
  let row = []
  let cell = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      row.push(cell.trim())
      cell = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      row.push(cell.trim())
      if (row.some((value) => value.length > 0)) rows.push(row)
      row = []
      cell = ""
    } else {
      cell += ch
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim())
    if (row.some((value) => value.length > 0)) rows.push(row)
  }

  if (rows.length < 2) return []
  const headers = rows[0].map((header) => header.trim().toUpperCase())
  return rows.slice(1).map((values) => {
    const record = {}
    headers.forEach((header, index) => {
      record[header] = values[index] ?? ""
    })
    return record
  })
}

/** Fetches text from a URL with standard browser headers and timeout. */
async function fetchText(url) {
  const response = await fetch(url, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`)
  }
  return response.text()
}

/** Formats a UTC date into `YYYYMMDD` for BSE UDiFF BhavCopy URLs. */
function formatYyyyMmDd(date) {
  const year = String(date.getUTCFullYear())
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return `${year}${month}${day}`
}

/** Loads the NSE equity list from a local path or the official archive URL. */
async function loadNseCsv(localPath) {
  if (localPath) return readFile(localPath, "utf8")
  return fetchText(NSE_CSV_URL)
}

/** Loads the latest weekday BSE UDiFF BhavCopy CSV, stepping back up to 7 weekdays. */
async function loadBseCsv(localPath) {
  if (localPath) return readFile(localPath, "utf8")

  const istNow = new Date(Date.now() + 330 * 60_000)
  const cursor = new Date(
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate())
  )
  let checkedWeekdays = 0
  let lastError = null

  while (checkedWeekdays < 7) {
    const day = cursor.getUTCDay()
    if (day >= 1 && day <= 5) {
      checkedWeekdays++
      const dateStamp = formatYyyyMmDd(cursor)
      const url = `${BSE_BASE_URL}/BhavCopy_BSE_CM_0_0_0_${dateStamp}_F_0000.CSV`
      try {
        const text = await fetchText(url)
        console.log(`Loaded BSE BhavCopy for ${dateStamp}`)
        return text
      } catch (error) {
        lastError = error
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }

  throw new Error(
    `Could not download BSE BhavCopy (${lastError instanceof Error ? lastError.message : "unknown error"})`
  )
}

/** Merges NSE and BSE equity records by ISIN into `[name, nse, bse]` tuples. */
function buildCatalog(nseText, bseText) {
  const byIsin = new Map()

  for (const row of parseCsv(nseText)) {
    const symbol = (row["SYMBOL"] || "").toUpperCase()
    const name = (row["NAME OF COMPANY"] || "").trim()
    const series = (row["SERIES"] || "").toUpperCase()
    const isin = (row["ISIN NUMBER"] || "").toUpperCase()
    if (!symbol || !name || !VALID_NSE_SERIES.has(series) || !ISIN_REGEX.test(isin)) {
      continue
    }
    byIsin.set(isin, { name, nse: symbol, bse: null })
  }

  if (bseText) {
    for (const row of parseCsv(bseText)) {
      const scripCode = (row["FININSTRMID"] || "").trim()
      const name = (row["FININSTRMNM"] || "").trim()
      const isin = (row["ISIN"] || "").toUpperCase()
      if (!/^\d+$/.test(scripCode) || !ISIN_REGEX.test(isin)) continue
      const existing = byIsin.get(isin)
      if (existing) {
        existing.bse = scripCode
      } else if (name) {
        byIsin.set(isin, { name, nse: null, bse: scripCode })
      }
    }
  }

  return Array.from(byIsin.values())
    .sort((a, b) => a.name.localeCompare(b.name, "en-IN"))
    .map((entry) => [entry.name, entry.nse, entry.bse])
}

/** Downloads and writes the static NSE/BSE scrip lookup JSON to `public/data/stocks.json`. */
async function main() {
  const nsePath = getArgValue("--nse")
  const bsePath = getArgValue("--bse")
  const skipBse = process.argv.includes("--nse-only")

  const nseText = await loadNseCsv(nsePath)
  let bseText = null

  if (!skipBse) {
    try {
      bseText = await loadBseCsv(bsePath)
    } catch (error) {
      console.warn(
        `Warning: BSE merge skipped (${error instanceof Error ? error.message : String(error)}). Pass --bse=<path> to include BSE codes.`
      )
    }
  }

  const catalog = buildCatalog(nseText, bseText)
  if (catalog.length === 0) {
    throw new Error("Parsed 0 equity scrips — aborting to avoid overwriting catalog.")
  }

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
  await writeFile(OUTPUT_PATH, JSON.stringify(catalog), "utf8")
  const nseCount = catalog.filter((entry) => entry[1] !== null).length
  const bseCount = catalog.filter((entry) => entry[2] !== null).length
  console.log(`Wrote ${catalog.length} scrips (NSE: ${nseCount}, BSE: ${bseCount}) to ${OUTPUT_PATH}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
