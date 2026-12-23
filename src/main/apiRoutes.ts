// The requests under `/api/`, whoever they come from: the server that receives them says who is calling.
import type { IncomingMessage, ServerResponse } from 'http'
import { FILE_MAX, KEPT_BODY_MAX, OCR_BATCH, OCR_IMAGE_MAX, VOICE_NOTE_MAX } from '../shared/limits'
import { OPERATION_NAMES, OPERATIONS, type OperationName } from '../shared/operations'
import { chatRequest } from '../shared/requests'
import { busyMessage, replyInProgress, startChat, stopChat } from './chat'
import { latestNumber, publish, readFrom } from './eventStream'
import { bodyJson, json, readBody } from './httpAnswer'
import { computerTexts } from './language'
import type { createService } from './service'
import type { Caller } from './service/common'
import { receiveSent } from './sendToFioca'
import { getSettings } from './store'

/** Importing a backup brings photos and documents with it; a photographed sheet comes as pictures, a voice note as sound. */
const MAX_BODY: Partial<Record<OperationName, number>> = {
  importaArchivio: 32_000_000,
  tieni: KEPT_BODY_MAX,
  salvaTenuta: KEPT_BODY_MAX,
  salvaTesto: KEPT_BODY_MAX,
  aggiungiFotoDocumento: OCR_BATCH * OCR_IMAGE_MAX,
  // Base64 takes four letters for three bytes.
  trascriviVocale: Math.ceil(VOICE_NOTE_MAX / 3) * 4 + 1000
}

/**
 * Routes an `/api/…` request. ! These paths must not be renamed: installed pages use them.
 *
 * @param req - the request
 * @param res - the response
 * @param url - the parsed address
 * @param from - the operations, and who is calling
 */
export async function answerApi(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  { service, caller }: { service: ReturnType<typeof createService>; caller: Caller }
): Promise<void> {
  const pathname = url.pathname
  if (pathname === '/api/health') {
    json(req, res, 200, { ok: true, name: 'lume', codice: getSettings().richiediCodice === true })
    return
  }
  if (req.method === 'GET' && pathname === '/api/chat/poll') {
    const after = Number(url.searchParams.get('after') || 0)
    json(req, res, 200, { ...readFrom(after), inCorso: replyInProgress() })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat/stop') {
    stopChat()
    json(req, res, 200, { ok: true })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat') {
    const request = chatRequest(await bodyJson(req, 4_000_000))
    if (!request) {
      json(req, res, 400, { error: computerTexts().errors.badRequest })
      return
    }
    if (replyInProgress()) {
      json(req, res, 409, { error: busyMessage(), occupato: true })
      return
    }
    const after = latestNumber()
    void startChat(publish, request)
    json(req, res, 200, { ok: true, after })
    return
  }
  // The file as it is, in the body: it is all a shortcut of the iPhone has to add. No operation: the pages do not use it.
  if (req.method === 'POST' && pathname === '/api/send') {
    if (Number(req.headers['content-length']) > FILE_MAX) {
      req.resume()
      json(req, res, 200, { ok: false, errore: computerTexts().sent.tooBig })
      return
    }
    json(req, res, 200, await receiveSent(new Uint8Array(await readBody(req, FILE_MAX))))
    return
  }
  const name = OPERATION_NAMES.find(
    (candidate) => OPERATIONS[candidate].metodo === req.method && OPERATIONS[candidate].percorso === pathname
  )
  if (!name) {
    json(req, res, 404, { error: computerTexts().errors.unknownPath })
    return
  }
  const content = req.method === 'POST' ? await bodyJson(req, MAX_BODY[name]) : {}
  json(req, res, 200, await service[name](content, caller))
}
