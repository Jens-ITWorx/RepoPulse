// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { RepositoryVisual } from './RepositoryVisual'
import { testRepository } from '../test-fixtures'

afterEach(() => cleanup())

describe('RepositoryVisual', () => {
  it('renders a stable, labelled fallback fingerprint from repository data', () => {
    const repository = testRepository('gitea:23', 'Jens/SignalMap', { last_scan_revision: 'a-repeatable-revision' })
    const { container } = render(<><RepositoryVisual repository={repository} /><RepositoryVisual repository={repository} /></>)
    const visuals = screen.getAllByRole('img', { name: /SignalMap repository fingerprint/ })

    expect(visuals).toHaveLength(2)
    expect(container.querySelectorAll('.repository-visual svg')[0].innerHTML).toBe(container.querySelectorAll('.repository-visual svg')[1].innerHTML)
  })
})
