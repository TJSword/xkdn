import { callCloudFunction } from '@/services/cloudFunction'
import { getAuthSessionUid } from '@/services/authSession'

const DEFAULT_PUBLIC_GATEWAY_URL = 'https://hyys.pro/public-api'

function resolvePublicGatewayUrl() {
  if (typeof window !== 'undefined' && window.location.hostname === 'hyys.pro') {
    return '/public-api'
  }
  return DEFAULT_PUBLIC_GATEWAY_URL
}

export interface PublicOrAuthedRequest {
  publicAction: string
  cloudFunctionName: string
  cloudFunctionData: Record<string, any>
  publicParams?: Record<string, string | number | boolean | undefined>
  parse?: boolean
}

export async function callPublicOrAuthedFunction(request: PublicOrAuthedRequest): Promise<any> {
  if (getAuthSessionUid()) {
    return callCloudFunction({
      name: request.cloudFunctionName,
      data: request.cloudFunctionData,
      parse: request.parse
    })
  }

  const params = new URLSearchParams({ action: request.publicAction })
  if (request.publicParams) {
    for (const [key, value] of Object.entries(request.publicParams)) {
      if (value !== undefined && value !== null && String(value) !== '') {
        params.set(key, String(value))
      }
    }
  }

  const response = await fetch(`${resolvePublicGatewayUrl()}?${params.toString()}`, {
    method: 'GET',
    cache: 'no-store'
  })

  if (!response.ok) {
    throw new Error(`公共行情服务请求失败 (${response.status})`)
  }

  const payload = await response.json()
  return { result: payload }
}
