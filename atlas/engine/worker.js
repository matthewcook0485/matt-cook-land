import { fetchAsset, expand } from './contract.js'
import { decode } from './decode.js'
const jobs = new Map()
onmessage = async ({ data: { seq, asset } }) => {
  if (!asset) {
    jobs.get(seq)?.abort()
    return
  }
  const token = new AbortController()
  jobs.set(seq, token)
  try {
    const data = decode(await expand(await fetchAsset(asset, token.signal), 96e6), asset)
    if (!token.signal.aborted)
      postMessage({ seq, data }, [
        data.paint.buffer,
        data.positions.buffer,
        ...data.models.map((v) => v.matrices.buffer),
      ])
  } catch (e) {
    if (!token.signal.aborted) postMessage({ seq, error: String(e) })
  } finally {
    jobs.delete(seq)
  }
}
