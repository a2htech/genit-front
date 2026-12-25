import type { InternalAxiosRequestConfig } from 'axios'
import { expect, it } from 'bun:test'
import { BODY, mockApi, mockDownloadLink, testApiCalls } from '@/shared/api/testing'
import {
  deleteScore,
  deliberateScore,
  downloadScoreSheet,
  fetchCurrentYearRetakeScore,
  fetchEligibleStudents,
  fetchScoreProgress,
  fetchVoluntaryStudents,
  storeScoresForSubject,
  updateScore,
} from './score.api'

mockDownloadLink()

testApiCalls([
  ['GET /subjects/3/eligible-students', () => fetchEligibleStudents(3), BODY.data],
  ['GET /subjects/3/regular-eligible-students', () => fetchVoluntaryStudents(3, 'normale', ''), BODY.data],
  [
    'GET /subjects/3/retake-eligible-students?name=Rabe',
    () => fetchVoluntaryStudents(3, 'rattrapage', 'Rabe'),
    BODY.data,
  ],
  [
    'POST /subjects/3/scores {"subject_id":3,"session":"2","class_year":2026,"scores":[{"student_id":7,"score":null}]}',
    () =>
      storeScoresForSubject({
        subjectId: 3,
        session: 'rattrapage',
        classYear: 2026,
        scores: [{ student_id: 7, score: null }],
      }),
    BODY.data,
  ],
  ['PATCH /scores/4 {"score":null}', () => updateScore(4, null), BODY.data],
  ['DELETE /scores/4', () => deleteScore(4)],
  [
    'GET /scores/latest?student_id=7&subject_id=3&session=2&across_all_years=0',
    () => fetchCurrentYearRetakeScore(7, 3),
    BODY.data,
  ],
  ['PUT /scores/4/deliberation {"score":10}', () => deliberateScore(4, 10), BODY.data],
  ['GET /scores/progress', () => fetchScoreProgress(), BODY.data],
  ['GET /scores/sheet?class=M1', () => downloadScoreSheet('M1')],
  ['GET /scores/sheet?class=M1&subject_id=3', () => downloadScoreSheet('M1', 3)],
])

it('reads a 404 as no retake score this year', async () => {
  mockApi(() => ({ status: 404 }))
  expect(await fetchCurrentYearRetakeScore(7, 3)).toBeNull()
})

it('asks the score sheet as an Excel blob', async () => {
  let config: InternalAxiosRequestConfig | undefined
  mockApi((request) => {
    config = request
    return {}
  })
  await downloadScoreSheet('M1')
  expect(config?.headers.Accept).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  expect(config?.responseType).toBe('blob')
})
