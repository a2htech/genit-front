import { BODY, testApiCalls } from '@/shared/api/testing'
import { search } from './search.api'

testApiCalls([['GET /search?q=rakoto', () => search('rakoto'), BODY.data]])
