export type WorksheetCell = string | number | boolean | null | undefined

const parseDelimitedRows = (text: string, delimiter: string) => {
    const rows: WorksheetCell[][] = []
    let row: WorksheetCell[] = []
    let cell = ''
    let quoted = false

    for (let index = 0; index < text.length; index += 1) {
        const char = text[index]
        const next = text[index + 1]

        if (char === '"') {
            if (quoted && next === '"') {
                cell += '"'
                index += 1
            } else quoted = !quoted
            continue
        }

        if (!quoted && char === delimiter) {
            row.push(cell.trim())
            cell = ''
            continue
        }

        if (!quoted && (char === '\n' || char === '\r')) {
            if (char === '\r' && next === '\n') index += 1
            row.push(cell.trim())
            rows.push(row)
            row = []
            cell = ''
            continue
        }

        cell += char
    }

    row.push(cell.trim())
    if (row.some(item => String(item || '').trim())) rows.push(row)
    return rows
}
const parseHtmlTableRows = (text: string) => {
    const document = new DOMParser().parseFromString(text, 'text/html')
    const table = document.querySelector('table')
    if (!table) throw new Error('未在文件中找到表格')

    return Array.from(table.querySelectorAll('tr')).map(row =>
        Array.from(row.querySelectorAll('th,td')).map(cell => cell.textContent?.trim() || '')
    )
}
const readUInt16 = (bytes: Uint8Array, offset: number) =>
    bytes[offset] | (bytes[offset + 1] << 8)
const readUInt32 = (bytes: Uint8Array, offset: number) =>
    (bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)) >>>
    0
const inflateRaw = async (bytes: Uint8Array) => {
    const DecompressionStreamCtor = (globalThis as any).DecompressionStream
    if (!DecompressionStreamCtor) {
        throw new Error('当前浏览器暂不支持直接解析 XLSX，请先使用下载模板或 CSV 导入')
    }

    const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new DecompressionStreamCtor('deflate-raw'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
}
const listZipEntries = async (bytes: Uint8Array) => {
    const decoder = new TextDecoder()
    const entries = new Map<string, Uint8Array>()
    let endOffset = -1
    const minOffset = Math.max(0, bytes.length - 66000)

    for (let offset = bytes.length - 22; offset >= minOffset; offset -= 1) {
        if (readUInt32(bytes, offset) === 0x06054b50) {
            endOffset = offset
            break
        }
    }

    if (endOffset < 0) throw new Error('XLSX 文件结构不完整')

    const totalEntries = readUInt16(bytes, endOffset + 10)
    let centralOffset = readUInt32(bytes, endOffset + 16)

    for (let index = 0; index < totalEntries; index += 1) {
        if (readUInt32(bytes, centralOffset) !== 0x02014b50) break

        const method = readUInt16(bytes, centralOffset + 10)
        const compressedSize = readUInt32(bytes, centralOffset + 20)
        const nameLength = readUInt16(bytes, centralOffset + 28)
        const extraLength = readUInt16(bytes, centralOffset + 30)
        const commentLength = readUInt16(bytes, centralOffset + 32)
        const localOffset = readUInt32(bytes, centralOffset + 42)
        const name = decoder.decode(bytes.slice(centralOffset + 46, centralOffset + 46 + nameLength))
        const localNameLength = readUInt16(bytes, localOffset + 26)
        const localExtraLength = readUInt16(bytes, localOffset + 28)
        const dataStart = localOffset + 30 + localNameLength + localExtraLength
        const compressedData = bytes.slice(dataStart, dataStart + compressedSize)
        const data =
            method === 0 ? compressedData : method === 8 ? await inflateRaw(compressedData) : null

        if (data) entries.set(name, data)
        centralOffset += 46 + nameLength + extraLength + commentLength
    }

    return entries
}
const xmlElements = (root: Document | Element, localName: string) =>
    Array.from(root.getElementsByTagName('*')).filter(element => element.localName === localName)
const parseXmlDocument = (xml: string) => {
    const document = new DOMParser().parseFromString(xml, 'application/xml')
    if (document.getElementsByTagName('parsererror').length) throw new Error('XLSX XML 解析失败')
    return document
}
const normalizeXlsxPath = (target: string) => {
    const parts = (target.startsWith('/') ? target.slice(1) : `xl/${target}`).split('/')
    const stack: string[] = []

    parts.forEach(part => {
        if (!part || part === '.') return
        if (part === '..') stack.pop()
        else stack.push(part)
    })

    return stack.join('/')
}
export const excelSerialToDate = (serial: number) => {
    const date = new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000)
    const year = date.getUTCFullYear()
    const month = String(date.getUTCMonth() + 1).padStart(2, '0')
    const day = String(date.getUTCDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}
const getXlsxDateStyleIndexes = (stylesXml = '') => {
    if (!stylesXml) return new Set<number>()
    const builtInDateNumFmts = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47])
    const customDateNumFmts = new Set<number>()
    const document = parseXmlDocument(stylesXml)

    xmlElements(document, 'numFmt').forEach(element => {
        const formatCode = element.getAttribute('formatCode') || ''
        const id = Number(element.getAttribute('numFmtId'))
        if (/[ymdhs]/i.test(formatCode) && Number.isFinite(id)) customDateNumFmts.add(id)
    })

    const cellXfs = xmlElements(document, 'cellXfs')[0]
    const dateStyleIndexes = new Set<number>()
    if (!cellXfs) return dateStyleIndexes

    Array.from(cellXfs.children).forEach((element, index) => {
        if (element.localName !== 'xf') return
        const id = Number(element.getAttribute('numFmtId'))
        if (builtInDateNumFmts.has(id) || customDateNumFmts.has(id)) dateStyleIndexes.add(index)
    })

    return dateStyleIndexes
}
const columnRefToIndex = (cellRef: string) =>
    cellRef
        .replace(/\d/g, '')
        .split('')
        .reduce((total, char) => total * 26 + char.toUpperCase().charCodeAt(0) - 64, 0) - 1
export interface ParsedWorksheet {
    name: string
    rows: WorksheetCell[][]
}

const parseSheetRowsFromXml = (
    sheetXml: string,
    sharedStrings: string[],
    dateStyleIndexes: Set<number>
): WorksheetCell[][] => {
    const sheet = parseXmlDocument(sheetXml)

    return xmlElements(sheet, 'row').map(row => {
        const cells: WorksheetCell[] = []
        Array.from(row.children)
            .filter(cell => cell.localName === 'c')
            .forEach(cell => {
                const columnIndex = cell.getAttribute('r')
                    ? columnRefToIndex(cell.getAttribute('r') || '')
                    : cells.length
                const type = cell.getAttribute('t')
                const style = Number(cell.getAttribute('s') || -1)
                const valueText = xmlElements(cell, 'v')[0]?.textContent || ''
                let value: WorksheetCell = valueText

                if (type === 's') value = sharedStrings[Number(valueText)] || ''
                else if (type === 'inlineStr') {
                    value = xmlElements(cell, 't')
                        .map(text => text.textContent || '')
                        .join('')
                } else if (type === 'str') value = valueText
                else if (type === 'e') value = ''
                else if (type === 'b') value = valueText === '1'
                else if (valueText && dateStyleIndexes.has(style)) value = excelSerialToDate(Number(valueText))
                else if (valueText && !Number.isNaN(Number(valueText))) value = Number(valueText)

                cells[columnIndex] = value
            })
        return cells
    })
}

export const parseXlsxSheets = async (file: File): Promise<ParsedWorksheet[]> => {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('请选择有效的 .xlsx 文件（腾讯文档导出的 Excel 工作簿）')
    }

    const decoder = new TextDecoder()
    const entries = await listZipEntries(bytes)
    const textEntry = (path: string) => {
        const entry = entries.get(path)
        return entry ? decoder.decode(entry) : ''
    }
    const workbook = parseXmlDocument(textEntry('xl/workbook.xml'))
    const rels = parseXmlDocument(textEntry('xl/_rels/workbook.xml.rels'))
    const sharedStringsXml = textEntry('xl/sharedStrings.xml')
    const sharedStrings = sharedStringsXml
        ? xmlElements(parseXmlDocument(sharedStringsXml), 'si').map(item =>
              xmlElements(item, 't')
                  .map(text => text.textContent || '')
                  .join('')
          )
        : []
    const dateStyleIndexes = getXlsxDateStyleIndexes(textEntry('xl/styles.xml'))
    const relById = new Map(
        xmlElements(rels, 'Relationship').map(item => [
            item.getAttribute('Id') || '',
            item.getAttribute('Target') || ''
        ])
    )
    const sheetElements = xmlElements(workbook, 'sheet')
    if (!sheetElements.length) throw new Error('XLSX 中未找到工作表')

    return sheetElements.map((sheetEl, index) => {
        const name = sheetEl.getAttribute('name') || `Sheet${index + 1}`
        const relationId = sheetEl.getAttribute('r:id') || ''
        const target = relById.get(relationId) || ''
        const sheetPath = target
            ? normalizeXlsxPath(target)
            : `xl/worksheets/sheet${index + 1}.xml`
        const sheetXml = textEntry(sheetPath)
        const rows = sheetXml
            ? parseSheetRowsFromXml(sheetXml, sharedStrings, dateStyleIndexes)
            : []
        return { name, rows }
    })
}

const parseXlsxRows = async (file: File) => {
    const sheets = await parseXlsxSheets(file)
    if (!sheets[0]) throw new Error('XLSX 中未找到首个工作表')
    return sheets[0].rows
}

export const parseWorkbookRows = async (file: File) => {
    const lowerName = file.name.toLowerCase()
    if (lowerName.endsWith('.csv')) return parseDelimitedRows(await file.text(), ',')
    if (lowerName.endsWith('.tsv')) return parseDelimitedRows(await file.text(), '\t')

    const bytes = new Uint8Array(await file.arrayBuffer())
    const headText = new TextDecoder('utf-8').decode(bytes.slice(0, 512)).replace(/^\uFEFF/, '')

    if (headText.trimStart().startsWith('<')) return parseHtmlTableRows(await file.text())
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) return parseXlsxRows(file)

    throw new Error('暂不支持二进制 .xls，请使用下载的标准模板、.xlsx、CSV 或 TSV')
}

const escapeXmlText = (value: string | number | boolean) =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
const columnName = (index: number) => {
    let name = ''
    let current = index + 1
    while (current > 0) {
        const remainder = (current - 1) % 26
        name = String.fromCharCode(65 + remainder) + name
        current = Math.floor((current - 1) / 26)
    }
    return name
}
const xlsxCrcTable = (() => {
    const table: number[] = []
    for (let index = 0; index < 256; index += 1) {
        let value = index
        for (let bit = 0; bit < 8; bit += 1) {
            value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
        }
        table[index] = value >>> 0
    }
    return table
})()
const crc32 = (bytes: Uint8Array) => {
    let crc = 0xffffffff
    bytes.forEach(byte => {
        crc = xlsxCrcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
    })
    return (crc ^ 0xffffffff) >>> 0
}
const writeUInt16 = (bytes: Uint8Array, offset: number, value: number) => {
    bytes[offset] = value & 0xff
    bytes[offset + 1] = (value >>> 8) & 0xff
}
const writeUInt32 = (bytes: Uint8Array, offset: number, value: number) => {
    bytes[offset] = value & 0xff
    bytes[offset + 1] = (value >>> 8) & 0xff
    bytes[offset + 2] = (value >>> 16) & 0xff
    bytes[offset + 3] = (value >>> 24) & 0xff
}
const concatBytes = (parts: Uint8Array[]) => {
    const totalLength = parts.reduce((total, part) => total + part.length, 0)
    const result = new Uint8Array(totalLength)
    let offset = 0
    parts.forEach(part => {
        result.set(part, offset)
        offset += part.length
    })
    return result
}
const encodeText = (text: string) => new TextEncoder().encode(text)
const buildXlsxCell = (cell: WorksheetCell, rowIndex: number, columnIndex: number) => {
    const ref = `${columnName(columnIndex)}${rowIndex + 1}`
    if (typeof cell === 'number') {
        return Number.isFinite(cell) ? `<c r="${ref}"><v>${cell}</v></c>` : `<c r="${ref}"/>`
    }
    if (typeof cell === 'boolean') return `<c r="${ref}" t="b"><v>${cell ? 1 : 0}</v></c>`
    const text = escapeXmlText(cell ?? '')
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`
}
const buildXlsxSheetXml = (rows: WorksheetCell[][]) => {
    const maxColumns = Math.max(...rows.map(row => row.length), 1)
    const columnDefinitions = Array.from({ length: maxColumns }, (_, index) => {
        const column = index + 1
        return `<col min="${column}" max="${column}" width="${index === 4 ? 24 : 16}" customWidth="1"/>`
    }).join('')
    const rowXml = rows
        .map((row, rowIndex) => {
            const cells = row.map((cell, columnIndex) => buildXlsxCell(cell, rowIndex, columnIndex)).join('')
            return `<row r="${rowIndex + 1}">${cells}</row>`
        })
        .join('')

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"/></sheetViews>
<sheetFormatPr defaultRowHeight="18"/>
<cols>${columnDefinitions}</cols>
<sheetData>${rowXml}</sheetData>
</worksheet>`
}
const createZipBlob = (files: { name: string; content: string | Uint8Array }[], type: string) => {
    const fileEntries = files.map(file => {
        const nameBytes = encodeText(file.name)
        const data = typeof file.content === 'string' ? encodeText(file.content) : file.content
        return {
            ...file,
            nameBytes,
            data,
            crc: crc32(data),
            offset: 0
        }
    })
    const localParts: Uint8Array[] = []
    let offset = 0

    fileEntries.forEach(entry => {
        entry.offset = offset
        const header = new Uint8Array(30)
        writeUInt32(header, 0, 0x04034b50)
        writeUInt16(header, 4, 20)
        writeUInt16(header, 6, 0)
        writeUInt16(header, 8, 0)
        writeUInt16(header, 10, 0)
        writeUInt16(header, 12, 0)
        writeUInt32(header, 14, entry.crc)
        writeUInt32(header, 18, entry.data.length)
        writeUInt32(header, 22, entry.data.length)
        writeUInt16(header, 26, entry.nameBytes.length)
        writeUInt16(header, 28, 0)
        localParts.push(header, entry.nameBytes, entry.data)
        offset += header.length + entry.nameBytes.length + entry.data.length
    })

    const centralDirectoryOffset = offset
    const centralParts: Uint8Array[] = []
    fileEntries.forEach(entry => {
        const header = new Uint8Array(46)
        writeUInt32(header, 0, 0x02014b50)
        writeUInt16(header, 4, 20)
        writeUInt16(header, 6, 20)
        writeUInt16(header, 8, 0)
        writeUInt16(header, 10, 0)
        writeUInt16(header, 12, 0)
        writeUInt16(header, 14, 0)
        writeUInt32(header, 16, entry.crc)
        writeUInt32(header, 20, entry.data.length)
        writeUInt32(header, 24, entry.data.length)
        writeUInt16(header, 28, entry.nameBytes.length)
        writeUInt16(header, 30, 0)
        writeUInt16(header, 32, 0)
        writeUInt16(header, 34, 0)
        writeUInt16(header, 36, 0)
        writeUInt32(header, 38, 0)
        writeUInt32(header, 42, entry.offset)
        centralParts.push(header, entry.nameBytes)
        offset += header.length + entry.nameBytes.length
    })

    const centralDirectorySize = offset - centralDirectoryOffset
    const end = new Uint8Array(22)
    writeUInt32(end, 0, 0x06054b50)
    writeUInt16(end, 4, 0)
    writeUInt16(end, 6, 0)
    writeUInt16(end, 8, fileEntries.length)
    writeUInt16(end, 10, fileEntries.length)
    writeUInt32(end, 12, centralDirectorySize)
    writeUInt32(end, 16, centralDirectoryOffset)
    writeUInt16(end, 20, 0)

    return new Blob([concatBytes([...localParts, ...centralParts, end])], { type })
}
export const createXlsxBlob = (rows: WorksheetCell[][]) =>
    createZipBlob(
        [
            {
                name: '[Content_Types].xml',
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`
            },
            {
                name: '_rels/.rels',
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
            },
            {
                name: 'xl/workbook.xml',
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="投资账本" sheetId="1" r:id="rId1"/></sheets>
</workbook>`
            },
            {
                name: 'xl/_rels/workbook.xml.rels',
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
            },
            {
                name: 'xl/styles.xml',
                content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="1"><fill><patternFill patternType="none"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`
            },
            {
                name: 'xl/worksheets/sheet1.xml',
                content: buildXlsxSheetXml(rows)
            }
        ],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )

