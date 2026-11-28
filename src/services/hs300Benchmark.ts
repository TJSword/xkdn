import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'

export type Hs300Daily = {
    dateList: string[]
    valueData: number[]
}

let pending: Promise<Hs300Daily> | undefined

export function loadHs300Daily() {
    pending ??= callCloudFunction<{ result?: { success: boolean; data?: Hs300Daily } }>({
        name: 'getHs300Benchmark',
        data: { action: 'get' }
    })
        .then(({ result }) => {
            if (result?.success && result.data) return result.data
            throw new Error('沪深300日线尚未就绪')
        })
        .catch(error => {
            throwIfAuthExpired(error)
            console.warn('沪深300日线读取失败', error)
            return { dateList: [], valueData: [] }
        })
        .finally(() => {
            pending = undefined
        })
    return pending
}

export function alignHs300Closes(dates: string[], daily: Hs300Daily, isClosedDay?: (date: string) => boolean) {
    const closes = new Map(daily.dateList.map((date, index) => [date, daily.valueData[index]]))
    let index = -1

    return dates.map(date => {
        const close = closes.get(date)
        if (close !== undefined) return close
        if (!isClosedDay?.(date)) return NaN

        while (index + 1 < daily.dateList.length && daily.dateList[index + 1] <= date) index++
        return daily.valueData[index] ?? NaN
    })
}
