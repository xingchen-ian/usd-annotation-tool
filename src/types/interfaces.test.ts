import { describe, it, expect } from 'vitest'
import type { Annotation, CreateAnnotationRequest } from './interfaces'

describe('Interface Types', () => {
  it('should create valid annotation object', () => {
    const annotation: Annotation = {
      id: 'test-id',
      label: 'balcony',
      faces: [1, 2, 3],
      author: 'test-user',
      timestamp: '2026-01-11T10:30:00Z',
      visible: true
    }

    expect(annotation.id).toBe('test-id')
    expect(annotation.label).toBe('balcony')
    expect(annotation.faces).toEqual([1, 2, 3])
    expect(annotation.visible).toBe(true)
  })

  it('should create valid annotation request', () => {
    const request: CreateAnnotationRequest = {
      label: 'window',
      faces: [10, 11, 12],
      author: 'researcher',
      modelId: 'sanlin_street'
    }

    expect(request.label).toBe('window')
    expect(request.faces).toEqual([10, 11, 12])
    expect(request.author).toBe('researcher')
    expect(request.modelId).toBe('sanlin_street')
  })
})