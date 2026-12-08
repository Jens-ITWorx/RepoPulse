// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PortfolioAtlas } from './PortfolioAtlas'
import { testRepository } from '../test-fixtures'

afterEach(() => cleanup())

describe('PortfolioAtlas', () => {
  it('keeps every repository operable while using the bounded compact detail mode at portfolio scale', () => {
    const repositories = Array.from({ length: 500 }, (_, index) => testRepository(`gitea:${index}`, `Jens/Repo-${index}`, {
      last_scan_health: 40 + (index % 60),
      last_scan_readiness: index % 3 === 0 ? 'BLOCKED' : index % 3 === 1 ? 'READY WITH WARNINGS' : 'READY',
    }))
    const onOpenRepository = vi.fn()
    const { container } = render(<PortfolioAtlas repositories={repositories} onOpenRepository={onOpenRepository} />)

    expect(container.querySelector('.portfolio-atlas')?.getAttribute('data-density')).toBe('compact')
    expect(screen.getAllByRole('button', { name: /Open Jens\/Repo-/ })).toHaveLength(500)
    fireEvent.click(screen.getByRole('button', { name: /Open Jens\/Repo-0/ }))
    expect(onOpenRepository).toHaveBeenCalledWith(repositories[0])
  }, 15_000) // renders 500 repositories; jsdom needs headroom on a loaded machine
})
