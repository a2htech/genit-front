import type { InternalAxiosRequestConfig } from 'axios'
import { expect, it } from 'bun:test'
import { BODY, mockApi, mockDownloadLink, testApiCalls } from '@/shared/api/testing'
import {
  calculateAllAnnualResults,
  calculateAnnualResultsForClass,
  downloadDecisionLists,
  downloadTranscript,
  downloadTranscriptForClass,
  downloadTranscriptsArchive,
  fetchAnnualResults,
  fetchAnnualResultsSummary,
  fetchStudentsMissingAnnualResults,
  fetchTranscript,
  fetchTranscriptForClass,
} from './transcript.api'

const link = mockDownloadLink()

testApiCalls([
  ['GET /students/5/transcript', () => fetchTranscript(5), BODY.data],
  ['GET /students/5/transcripts/L1', () => fetchTranscriptForClass(5, 'L1'), BODY.data],
  ['GET /students/5/transcript', () => downloadTranscript(5, 'pdf')],
  ['GET /students/5/transcript', () => downloadTranscript(5, 'docx')],
  ['GET /students/5/transcripts/L1', () => downloadTranscriptForClass(5, 'L1', 'pdf')],
  ['GET /students/5/transcripts/L1', () => downloadTranscriptForClass(5, 'L1', 'docx')],
  ['GET /transcripts?class=L2', () => downloadTranscriptsArchive('L2')],
  ['GET /transcripts?class=L2&class_year=2025', () => downloadTranscriptsArchive('L2', 2025)],
  ['GET /annual-results?class=L2', () => fetchAnnualResults('L2'), BODY.data],
  ['GET /annual-results?class=L2&class_year=2025', () => fetchAnnualResults('L2', 2025), BODY.data],
  ['GET /annual-results?class=L2', () => downloadDecisionLists('L2', 'pdf')],
  ['GET /annual-results?class=L2', () => downloadDecisionLists('L2', 'xlsx')],
  ['GET /annual-results?class=L2&class_year=2025', () => downloadDecisionLists('L2', 'pdf', 2025)],
  ['POST /annual-results/calculations {"class":"L2"}', () => calculateAnnualResultsForClass('L2')],
  ['GET /annual-results/summary', fetchAnnualResultsSummary, BODY],
  ['GET /annual-results/missing', fetchStudentsMissingAnnualResults, BODY.data],
  ['POST /annual-results/calculations {}', calculateAllAnnualResults],
])

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

it.each([
  ['the transcript as pdf', () => downloadTranscript(5, 'pdf'), 'application/pdf'],
  ['the transcript as docx', () => downloadTranscript(5, 'docx'), DOCX],
  ['a past level as pdf', () => downloadTranscriptForClass(5, 'L1', 'pdf'), 'application/pdf'],
  ['a past level as docx', () => downloadTranscriptForClass(5, 'L1', 'docx'), DOCX],
  ['every transcript of a level as zip', () => downloadTranscriptsArchive('L2'), 'application/zip'],
] as const)('asks %s through the Accept header', async (_, download, mime) => {
  let config: InternalAxiosRequestConfig | undefined
  mockApi((request) => {
    config = request
    return {}
  })
  await download()
  expect(config?.headers.Accept).toBe(mime)
  expect(config?.responseType).toBe('blob')
})

it.each([
  ['pdf', 'application/pdf'],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
] as const)('asks the decision lists as %s through the Accept header', async (format, mime) => {
  let config: InternalAxiosRequestConfig | undefined
  mockApi((request) => {
    config = request
    return {}
  })
  await downloadDecisionLists('L2', format)
  expect(config?.headers.Accept).toBe(mime)
  expect(config?.responseType).toBe('blob')
})

it('saves the file under the name the back gives it', async () => {
  mockApi(() => ({
    headers: {
      'content-disposition': `attachment; filename="RAKOTO Hery (L1).pdf"; filename*=utf-8''RAKOTO%20H%C3%A9ry%20%28L1%29.pdf`,
    },
  }))
  await downloadTranscript(5, 'pdf')
  expect(link.download).toBe('RAKOTO Héry (L1).pdf')
})

it('reads a 404 on a past level as not enough scores', async () => {
  mockApi(() => ({ status: 404 }))
  expect(await fetchTranscriptForClass(5, 'L1')).toBeNull()
})
