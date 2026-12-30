const { spawnSync } = require('child_process')

const ENV_ID = process.env.TCB_ENV_ID || 'xkdn-9g0lbgfyc7310777'
const COLLECTIONS = [
    'managed_strategies',
    'managed_investors',
    'managed_nav_daily',
    'managed_cashflows',
    'managed_audit_logs'
]

function runNosqlCommand(commandObj) {
    const payload = JSON.stringify([commandObj])
    const escapedPayload = payload
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/'/g, "''")

    return spawnSync(
        'powershell.exe',
        [
            '-NoProfile',
            '-Command',
            `$cmd='${escapedPayload}'; tcb db nosql execute -e ${ENV_ID} --json --command $cmd`
        ],
        {
            cwd: process.cwd(),
            encoding: 'utf8',
            shell: false
        }
    )
}

let failed = false

for (const collection of COLLECTIONS) {
    console.log(`Initializing collection: ${collection}`)
    const insertRes = runNosqlCommand({
        TableName: collection,
        CommandType: 'INSERT',
        Command: JSON.stringify({
            insert: collection,
            documents: [
                {
                    _id: '__init__',
                    createdAt: new Date().toISOString(),
                    note: `Temporary init document for ${collection}.`
                }
            ]
        })
    })

    const insertOut = `${insertRes.stdout || ''}\n${insertRes.stderr || ''}`
    const isDupKey = /duplicate|E11000|already exist/i.test(insertOut)
    if (insertRes.status !== 0 && !isDupKey) {
        console.error(`Failed to insert init doc into ${collection}:`, insertOut)
        failed = true
        continue
    }

    const deleteRes = runNosqlCommand({
        TableName: collection,
        CommandType: 'DELETE',
        Command: JSON.stringify({
            delete: collection,
            deletes: [{ q: { _id: '__init__' }, limit: 1 }]
        })
    })
    const deleteOut = `${deleteRes.stdout || ''}\n${deleteRes.stderr || ''}`
    if (deleteRes.status !== 0) {
        console.error(`Failed to delete init doc from ${collection}:`, deleteOut)
        failed = true
        continue
    }

    console.log(`Collection ready: ${collection}`)
}

process.exit(failed ? 1 : 0)
